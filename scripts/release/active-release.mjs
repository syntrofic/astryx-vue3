import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdtempSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {join, posix} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {generateMergeBackPatch, validateMergeBackProjection, validateReleaseDiff} from './release-diff.mjs';
import {compareReleaseVersions, declaredReleaseVersion, fixedReleaseGroup, isCanaryPackage, nextPlannedVersion, stableVersionPattern as versionPattern, workspaceManifests} from './release-versions.mjs';
import {canaryPackageStatus, requirePublicationEffect} from './publication-readiness.mjs';
import {generateVersionPatch} from './version-packages.mjs';
import entryFormat from './changeset-entry-format.cjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const shaPattern = /^[a-f0-9]{40}$/;
const digestPattern = /^[a-f0-9]{64}$/;
const releaseBranchPattern = /^release\/v\d+\.\d+\.\d+$/;
const originPrefix = 'refs/remotes/origin/';
const markerPath = '.release/active.json';
const planPath = '.release/plan.json';
const {normalizeCategory} = entryFormat;

function git(...args) {
  return execFileSync('git', args, {cwd: root, maxBuffer: 16 * 1024 * 1024});
}

function gitText(...args) {
  return git(...args).toString('utf8').trim();
}

function requireCondition(condition, message) {
  if (!condition) throw new Error(message);
}

function requireAncestor(ancestor, head, description) {
  requireCondition(gitText('merge-base', ancestor, head) === ancestor, description);
}

function sha256(contents) {
  return createHash('sha256').update(contents).digest('hex');
}

function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  const entries = Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonicalJson(value[key])}`);
  return `{${entries.join(',')}}`;
}

function readJsonAt(commit, file) {
  return JSON.parse(git('show', `${commit}:${file}`).toString('utf8'));
}

function changesetPaths(commit) {
  const paths = git('ls-tree', '-r', '-z', '--name-only', commit, '--', '.changeset/').toString('utf8').split('\0');
  return paths.filter(path => /^\.changeset\/[^/]+\.md$/.test(path) && path !== '.changeset/README.md').sort();
}

function readChangeset(commit, path) {
  requireCondition(/^\.changeset\/[\w.-]+\.md$/.test(path), `Invalid Changeset path ${path}.`);
  const content = git('show', `${commit}:${path}`);
  const source = content.toString('utf8').replace(/\r\n/g, '\n');
  const frontMatter = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(source);
  requireCondition(frontMatter, `${path} needs Changeset front matter.`);
  const packages = frontMatter[1].split('\n').flatMap(line => {
    const entry = /^\s*['"]?([^'"]+)['"]?\s*:\s*(major|minor|patch|none)\s*$/.exec(line);
    return entry ? [{name: entry[1], bump: entry[2]}] : [];
  });
  requireCondition(packages.length > 0, `${path} needs at least one package and bump.`);
  const [title, ...lines] = frontMatter[2].trimStart().split('\n');
  const heading = /^\[([^\]]+)\]\s*(\S.*)$/.exec(title?.trim() ?? '');
  const category = normalizeCategory(heading?.[1]);
  requireCondition(category, `${path} needs a recognized category and headline.`);

  const contributors = new Set();
  const paragraphs = lines.filter(line => {
    if (!/^\s*@[-\w]+(?:\s+@[-\w]+)*\s*$/.test(line)) return true;
    for (const [mention] of line.matchAll(/@[-\w]+/g)) contributors.add(mention.slice(1));
    return false;
  });
  while (paragraphs.length && !paragraphs[0].trim()) paragraphs.shift();
  while (paragraphs.length && !paragraphs.at(-1).trim()) paragraphs.pop();
  return {path, sha256: sha256(content), packages, category, headline: heading[2].trim(), contributors: [...contributors], body: paragraphs.join('\n')};
}

function buildAuthority(version, branch, cutSha) {
  requireCondition(versionPattern.test(version) && branch === `release/v${version}` && shaPattern.test(cutSha),
    'Release version, branch and cut commit must match.');
  const declaration = declaredReleaseVersion(git, cutSha);
  requireCondition(declaration.version === version, `The cut commit declares Syntrofic ${declaration.version}, expected ${version}.`);
  const identity = {version, branch, cutSha};
  const plan = {schemaVersion: 2, ...identity, changesets: changesetPaths(cutSha).map(path => readChangeset(cutSha, path))};
  const marker = {schemaVersion: 1, state: 'active', ...identity, planDigest: sha256(canonicalJson(plan))};
  return {marker, plan, declaration};
}

function requireReleaseDeclaration(commit, declaration) {
  const current = declaredReleaseVersion(git, commit);
  requireCondition(current.version === declaration.version && canonicalJson(current.packages) === canonicalJson(declaration.packages),
    'The release must keep the cut version and stable package group.');
}

function activeBranches() {
  const refs = gitText('for-each-ref', '--format=%(refname) %(objectname)', `${originPrefix}release/`);
  return refs.split('\n').filter(Boolean).flatMap(line => {
    const [ref, commit] = line.split(' ');
    const branch = ref.slice(originPrefix.length);
    if (!releaseBranchPattern.test(branch) || !git('ls-tree', commit, '--', markerPath).length) return [];
    const marker = readJsonAt(commit, markerPath);
    if (marker?.state !== 'active') return [];
    requireCondition(marker.branch === branch, `Active release marker does not match ${branch}.`);
    return [branch];
  });
}

function requireSoleActiveBranch(branch) {
  const active = activeBranches();
  requireCondition(active.length === 1 && active[0] === branch, `Expected exactly one active release branch. Found ${active.join(', ') || 'none'}.`);
}

function latestStableVersion(workspaceName) {
  return gitText('tag', '--list', '--sort=-version:refname', 'v*').split('\n')
    .find(tag => /^v\d+\.\d+\.\d+$/.test(tag) && git('ls-tree', tag, '--', 'package.json').length &&
      readJsonAt(tag, 'package.json').name === workspaceName)?.slice(1);
}

function admitVersion(version, changesets, cutSha) {
  requireCondition(changesets.length > 0, 'The frozen plan contains no Changesets to release.');
  const workspaceName = readJsonAt(cutSha, 'package.json').name;
  const latestStable = latestStableVersion(workspaceName);
  requireCondition(latestStable, `A stable vX.Y.Z tag for ${workspaceName} is needed to establish the release tier.`);
  nextPlannedVersion(latestStable, version);
  const tier = nextPlannedVersion(latestStable) === version ? 'patch' : 'minor';
  if (tier === 'patch') {
    const incompatible = changesets.filter(({category, packages}) =>
      category === 'breaking' || packages.some(({bump}) => bump === 'minor' || bump === 'major'));
    requireCondition(incompatible.length === 0,
      `Incompatible Changesets need a minor release: ${incompatible.map(({path}) => path).join(', ')}.`);
  }
  return {tier, latestStable};
}

function createRelease({branch, version, 'cut-sha': cutSha}) {
  const {marker, plan} = buildAuthority(version, branch, cutSha);
  requireCondition(gitText('symbolic-ref', '--short', 'HEAD') === branch, `Check out ${branch} to create its release plan.`);
  requireCondition(gitText('rev-parse', 'HEAD') === cutSha, 'Create the release plan on the exact cut commit.');
  requireCondition(!gitText('tag', '--list', `v${version}`), `Version v${version} already has an immutable tag.`);
  admitVersion(version, plan.changesets, cutSha);
  const destination = join(root, '.release');
  requireCondition(!existsSync(destination), 'A .release directory already exists.');
  const staging = mkdtempSync(join(root, '.release-plan-'));
  try {
    writeFileSync(join(staging, 'plan.json'), JSON.stringify(plan, null, 2) + '\n');
    writeFileSync(join(staging, 'active.json'), JSON.stringify(marker, null, 2) + '\n');
    renameSync(staging, destination);
  } finally {
    rmSync(staging, {recursive: true, force: true});
  }
  return {branch, version, cutSha, planDigest: marker.planDigest};
}

async function versionPackages({branch, 'default-branch': defaultBranch = 'main', patch: printPatch}) {
  const checkedBranch = gitText('symbolic-ref', '--short', 'HEAD');
  branch ??= checkedBranch;
  requireCondition(branch === checkedBranch && releaseBranchPattern.test(branch), 'Check out the marked release branch to version packages.');
  const head = gitText('rev-parse', 'HEAD');
  const remoteHead = gitText('show-ref', '--verify', '--hash', `${originPrefix}${branch}`);
  requireCondition(remoteHead === head, 'The checked out release branch must match its current origin reference.');
  requireSoleActiveBranch(branch);
  const marker = readJsonAt(head, markerPath);
  const {version, cutSha} = marker;
  const {plan, marker: expectedMarker, declaration} = buildAuthority(version, branch, cutSha);
  requireCondition(canonicalJson(marker) === canonicalJson(expectedMarker) &&
    canonicalJson(readJsonAt(head, planPath)) === canonicalJson(plan), 'Versioning requires the frozen plan from the release cut.');
  const main = gitText('show-ref', '--verify', '--hash', `${originPrefix}${defaultBranch}`);
  requireAncestor(cutSha, main, 'The cut commit is no longer on the default branch.');
  requireAncestor(cutSha, head, 'The release head must descend from the cut commit.');
  requireReleaseDeclaration(head, declaration);
  requireCondition(canonicalJson(changesetPaths(head)) === canonicalJson(plan.changesets.map(({path}) => path)),
    'The release head must contain exactly the frozen Changesets.');
  for (const {path, sha256: digest} of plan.changesets) {
    requireCondition(sha256(git('show', `${head}:${path}`)) === digest, `Frozen Changeset differs from the cut: ${path}.`);
  }
  const admission = admitVersion(version, plan.changesets, cutSha);
  const checkCheckout = () => {
    requireCondition(gitText('symbolic-ref', '--short', 'HEAD') === branch && gitText('rev-parse', 'HEAD') === head &&
      gitText('show-ref', '--verify', '--hash', `${originPrefix}${branch}`) === head &&
      !gitText('status', '--porcelain=v1', '--untracked-files=normal'),
    'Applying the version patch requires the original clean release checkout.');
  };
  if (!printPatch) checkCheckout();
  const fixedNames = declaration.packages.length ? fixedReleaseGroup(git, head, declaration.packages) : new Set();
  const result = await generateVersionPatch(root, {head, plan, workspace: workspaceManifests(git, head), fixedNames});
  if (printPatch) return result.patch;
  checkCheckout();
  execFileSync('git', ['apply', '-p2', '--whitespace=nowarn', '-'], {cwd: root, input: result.patch});
  return {type: 'version-packages', branch, head, version, planDigest: marker.planDigest, ...admission,
    consumedChangesets: plan.changesets.length, files: result.files, releases: result.releases};
}

function validateRelease({branch, 'default-branch': defaultBranch, version, 'expected-head': head, 'plan-digest': planDigest, 'release-tag': tag}) {
  requireCondition(branch && defaultBranch && shaPattern.test(head), 'Release validation requires both branch names and a full expected head.');
  const checkedHead = gitText('rev-parse', 'HEAD');
  requireCondition(checkedHead === head, 'The checked-out commit differs from the expected head.');
  const defaultHead = gitText('show-ref', '--verify', '--hash', `${originPrefix}${defaultBranch}`);
  if (branch === defaultBranch) {
    requireCondition(!version && !planDigest && !tag, 'Pre-cut validation takes the branch and head only.');
    requireAncestor(head, defaultHead, 'The expected head is no longer on the default branch.');
    return {branch, head};
  }

  requireCondition(versionPattern.test(version) && branch === `release/v${version}` && digestPattern.test(planDigest),
    'Post-bump validation requires release/vX.Y.Z, the exact version and the full plan digest.');
  const releaseHead = gitText('show-ref', '--verify', '--hash', `${originPrefix}${branch}`);
  requireCondition(releaseHead === head, 'The release branch moved after recording its expected head.');
  if (tag !== undefined) {
    requireCondition(tag === `v${version}`, 'The stable tag must match the marked version.');
    const taggedHead = gitText('rev-parse', '--verify', `refs/tags/${tag}^{commit}`);
    requireCondition(taggedHead === head, 'The stable tag and release branch must identify the same commit.');
  }
  const marker = readJsonAt(head, markerPath);
  const plan = readJsonAt(head, planPath);
  const {cutSha} = marker;
  requireCondition(shaPattern.test(cutSha), 'The release marker needs a full cut commit.');
  requireAncestor(cutSha, defaultHead, 'The cut commit is no longer on the default branch.');
  requireAncestor(cutSha, head, 'The release head must descend from the cut commit.');
  const expected = buildAuthority(version, branch, cutSha);
  requireCondition(canonicalJson(marker) === canonicalJson(expected.marker), 'The active release marker differs from the cut identity.');
  requireCondition(canonicalJson(plan) === canonicalJson(expected.plan), 'The release plan differs from the Changesets at the cut commit.');
  requireCondition(planDigest === expected.marker.planDigest, 'The supplied plan digest differs from the active release plan.');
  requireCondition(changesetPaths(head).length === 0, 'Post-bump validation requires every frozen Changeset to be consumed.');
  requireReleaseDeclaration(head, expected.declaration);
  requireSoleActiveBranch(branch);
  return {branch, head, version, cutSha, planDigest, ...(tag ? {tag} : {})};
}

function taggedReleaseAuthority(tag) {
  requireCondition(/^v\d+\.\d+\.\d+$/.test(tag ?? ''), 'An exact release tag vX.Y.Z is required.');
  const version = tag.slice(1);
  const branch = `release/${tag}`;
  const releaseHead = gitText('rev-parse', '--verify', `refs/tags/${tag}^{commit}`);
  const marker = readJsonAt(releaseHead, markerPath);
  const plan = readJsonAt(releaseHead, planPath);
  const {cutSha} = marker;
  requireCondition(shaPattern.test(cutSha), 'The tagged marker needs the complete cut commit.');
  requireAncestor(cutSha, releaseHead, 'The tagged release must descend from its cut.');
  const authority = buildAuthority(version, branch, cutSha);
  requireCondition(canonicalJson(marker) === canonicalJson(authority.marker) &&
    canonicalJson(plan) === canonicalJson(authority.plan), 'The tagged release does not reproduce its frozen cut authority.');
  requireReleaseDeclaration(releaseHead, authority.declaration);
  requireCondition(changesetPaths(releaseHead).length === 0, 'The tagged release has unconsumed Changesets.');
  return {branch, cutSha, marker, releaseHead, tag, version, authority, plan};
}

function mergeBackAuthority({base, 'default-branch': defaultBranch, 'release-tag': tag, historical}) {
  requireCondition(shaPattern.test(base) && defaultBranch,
    'Merge-back requires a full base SHA and the default branch.');
  const main = gitText('show-ref', '--verify', '--hash', `${originPrefix}${defaultBranch}`);
  requireAncestor(base, main, 'The merge-back base must be on the default branch.');
  const tagged = taggedReleaseAuthority(tag);
  const {branch, cutSha, releaseHead, plan} = tagged;
  requireAncestor(cutSha, base, 'The merge-back base must descend from the cut.');
  if (!historical) {
    requireSoleActiveBranch(branch);
    const branchHead = gitText('show-ref', '--verify', '--hash', `${originPrefix}${branch}`);
    requireCondition(branchHead === releaseHead, 'The stable tag differs from the active release head.');
  }

  const baseChangesets = new Set(changesetPaths(base));
  const consumedPaths = plan.changesets
    .filter(({path, sha256: digest}) => baseChangesets.has(path) && sha256(git('show', `${base}:${path}`)) === digest)
    .map(({path}) => path);
  return {...tagged, base, main, consumedPaths};
}

function mergeBackProjectionOptions({base, cutSha, releaseHead, version, authority}) {
  const declaration = declaredReleaseVersion(git, base);
  requireCondition(Boolean(authority.declaration.packages.length) === Boolean(declaration.packages.length),
    'The tagged release and default branch must use the same publication strategy.');
  const fixedNames = declaration.packages.length ? fixedReleaseGroup(git, base, declaration.packages) : undefined;
  requireCondition(compareReleaseVersions(declaration.version, version) >= 0,
    'The default branch declaration must be at or above the tagged release.');
  return {base, cut: cutSha, releaseHead, version, mainVersion: declaration.version, fixedNames, declaration};
}

function validateMergeBackInputs(options) {
  const context = mergeBackAuthority(options);
  const {base, branch, cutSha, main, marker, releaseHead, tag, version, consumedPaths} = context;
  const {'expected-head': candidate, historical, projection} = options;
  requireCondition(shaPattern.test(candidate), 'Merge-back validation requires a full candidate SHA.');
  const lineage = gitText('rev-list', '--parents', '-n', '1', candidate).split(/\s+/);
  requireCondition(lineage[0] === candidate && lineage[1] === base,
    'The merge-back base must be its first parent.');
  requireCondition(!historical || lineage.length === 2, 'A historical merge-back must be a one-parent squash commit.');
  if (historical) requireAncestor(candidate, main, 'The historical merge-back must be on the default branch.');

  const frozenAtBase = new Set(consumedPaths);
  const entries = git('diff', '--no-renames', '--no-ext-diff', '--name-status', '-z', base, candidate, '--', '.changeset/')
    .toString('utf8').split('\0');
  entries.pop();
  for (let index = 0; index < entries.length; index += 2) {
    const [status, path] = entries.slice(index, index + 2);
    requireCondition(status === 'D' && frozenAtBase.delete(path),
      `The merge-back may only delete unchanged frozen Changesets: ${path}.`);
  }
  requireCondition(frozenAtBase.size === 0,
    `The merge-back did not delete frozen Changesets: ${[...frozenAtBase].join(', ')}.`);
  if (projection) {
    const projectionOptions = mergeBackProjectionOptions(context);
    const candidateDeclaration = declaredReleaseVersion(git, candidate);
    requireCondition(canonicalJson(candidateDeclaration) === canonicalJson(projectionOptions.declaration),
      'The merge-back must preserve the default branch declaration and stable package membership.');
    validateMergeBackProjection(root, {...projectionOptions, candidate});
  }
  return {
    kind: 'merge-back-inputs', base, candidate, branch, head: releaseHead, version, cutSha, tag,
    planDigest: marker.planDigest, consumedChangesets: entries.length / 2,
  };
}

function planMergeBack(options) {
  requireCondition(!options.historical, 'Patch generation requires the active release branch.');
  const context = mergeBackAuthority(options);
  requireCondition(context.base === context.main, 'Generate the patch against the current local default-branch tip.');
  return context;
}

function mergeBackPatch(context) {
  return generateMergeBackPatch(root, {...mergeBackProjectionOptions(context), consumedPaths: context.consumedPaths});
}

function writeMergeBackPatch(options) {
  return mergeBackPatch(planMergeBack(options));
}

function applyMergeBack(options) {
  const context = planMergeBack(options);
  const {tag, base, releaseHead, version, cutSha, marker, consumedPaths} = context;
  const defaultBranch = options['default-branch'];
  const mergeBranch = `chore/merge-${tag}-to-${defaultBranch}`;

  function checkCheckout() {
    requireCondition(gitText('symbolic-ref', '--short', 'HEAD') === mergeBranch && gitText('rev-parse', 'HEAD') === base,
      `Check out ${mergeBranch} at the exact default-branch base before applying the merge-back.`);
    requireCondition(!gitText('status', '--porcelain=v1', '--untracked-files=normal'),
      'Applying the merge-back requires a clean checkout and index.');
  }
  checkCheckout();
  const patch = mergeBackPatch(context);
  const refreshed = planMergeBack(options);
  requireCondition(refreshed.releaseHead === releaseHead, 'The release tag changed while preparing the merge-back.');
  checkCheckout();

  if (patch.length) {
    execFileSync('git', ['apply', '-p2', '--whitespace=nowarn', '-'], {cwd: root, input: patch});
  }

  return {kind: 'merge-back-apply', branch: mergeBranch, base, head: releaseHead, version, cutSha, tag,
    planDigest: marker.planDigest, patchSha256: sha256(patch), applied: patch.length > 0,
    consumedChangesets: consumedPaths.length};
}

function validateCandidate({branch, 'default-branch': defaultBranch, base, 'expected-head': head}) {
  requireCondition(releaseBranchPattern.test(branch) && defaultBranch && shaPattern.test(base) && shaPattern.test(head),
    'Release candidate validation needs a release branch, default branch and full base/head SHAs.');
  const baseHead = gitText('show-ref', '--verify', '--hash', `${originPrefix}${branch}`);
  requireCondition(baseHead === base && gitText('rev-parse', 'HEAD') === base,
    'The release base moved. Recheck the pull request against its current base.');
  const mainHead = gitText('show-ref', '--verify', '--hash', `${originPrefix}${defaultBranch}`);
  const marker = readJsonAt(base, markerPath);
  const {version, cutSha} = marker;
  const expected = buildAuthority(version, branch, cutSha);
  requireAncestor(cutSha, mainHead, 'The cut commit is no longer on the default branch.');
  requireAncestor(cutSha, head, 'The candidate must descend from the cut commit.');
  for (const commit of [base, head]) {
    requireCondition(canonicalJson(readJsonAt(commit, markerPath)) === canonicalJson(expected.marker),
      'The candidate and release base must use the active marker from the cut.');
    requireCondition(canonicalJson(readJsonAt(commit, planPath)) === canonicalJson(expected.plan),
      'The candidate and release base must use the frozen plan from the cut.');
    requireReleaseDeclaration(commit, expected.declaration);
  }
  requireSoleActiveBranch(branch);
  const baseChangesets = new Map(changesetPaths(base).map(path => [path, sha256(git('show', `${base}:${path}`))]));
  const result = validateReleaseDiff(root, {base, head, mainHead, plan: expected.plan, baseChangesets});
  requireCondition(changesetPaths(head).length === 0, 'The candidate must leave no Changesets on the release branch.');
  return {...result, branch, version, cutSha, planDigest: expected.marker.planDigest};
}

async function nextReleasePlan({'released-version': released, 'release-ref': ref, 'owner-version': requested}) {
  const next = nextPlannedVersion(released, requested);
  const tag = `v${released}`;
  requireCondition(ref === tag || ref === `refs/tags/${tag}`, `Next-plan validation requires --release-ref ${tag}.`);
  const {releaseHead, authority} = taggedReleaseAuthority(tag);
  await requirePublicationEffect(authority.declaration.packages, released);
  requireCondition(gitText('rev-parse', '--verify', `refs/tags/${tag}^{commit}`) === releaseHead,
    'The release tag moved during registry verification.');
  return next;
}

function canaryEligibility({'default-branch': defaultBranch = 'main', 'expected-head': expectedHead}) {
  const head = gitText('rev-parse', 'HEAD');
  requireCondition(expectedHead === undefined || head === expectedHead, 'The canary checkout differs from the expected head.');
  const main = gitText('show-ref', '--verify', '--hash', `${originPrefix}${defaultBranch}`);
  requireAncestor(head, main, 'Canary candidates must be on the default branch history.');

  const declaration = declaredReleaseVersion(git, head);
  const packages = workspaceManifests(git, head).filter(isCanaryPackage).map(({path, manifest}) => ({
    path: posix.dirname(path), name: manifest.name, privateCanary: manifest.private === true,
  })).sort((a, b) => a.name.localeCompare(b.name));
  const workspaceName = readJsonAt(head, 'package.json').name;
  const releasedVersion = latestStableVersion(workspaceName) ?? null;
  const plan = {branch: defaultBranch, head, declaredVersion: declaration.version, releasedVersion, packages};
  if (!packages.length) return {...plan, status: 'private-workspace', publish: false};
  requireCondition(declaration.packages.length > 0, 'Canary builds need a declared stable fixed group.');
  requireCondition(releasedVersion, `Canary builds for ${workspaceName} need a stable release tag.`);
  const order = compareReleaseVersions(declaration.version, releasedVersion);
  requireCondition(order >= 0, `Canary declaration ${declaration.version} is below newest stable v${releasedVersion}.`);
  if (order === 0) return {...plan, status: 'stable-version', publish: false};
  return {...plan, status: 'eligible', publish: true, version: `${declaration.version}-canary.g${head.slice(0, 7)}`};
}

async function canaryPending(options) {
  const plan = canaryEligibility(options);
  if (!plan.publish) return {...plan, pending: 0};
  const packages = await canaryPackageStatus(plan);
  const pending = packages.filter(pkg => pkg.status === 'pending').length;
  return {...plan, packages, pending, status: pending ? 'pending' : 'complete', publish: pending > 0};
}

const [command, ...args] = process.argv.slice(2);
try {
  const {values} = parseArgs({args, options: {
    branch: {type: 'string'}, 'default-branch': {type: 'string'}, base: {type: 'string'}, version: {type: 'string'},
    'cut-sha': {type: 'string'}, 'expected-head': {type: 'string'}, 'plan-digest': {type: 'string'}, 'release-tag': {type: 'string'},
    'released-version': {type: 'string'}, 'release-ref': {type: 'string'}, 'owner-version': {type: 'string'},
    historical: {type: 'boolean'}, projection: {type: 'boolean'}, patch: {type: 'boolean'},
  }});
  const commands = new Map([
    ['create', createRelease], ['version-packages', versionPackages], ['validate', validateRelease], ['validate-diff', validateCandidate],
    ['validate-merge-back-inputs', validateMergeBackInputs],
    ['generate-merge-back-patch', writeMergeBackPatch],
    ['apply-merge-back', applyMergeBack],
    ['next-plan-version', nextReleasePlan], ['canary-eligibility', canaryEligibility], ['canary-pending', canaryPending],
  ]);
  requireCondition(commands.has(command), `Usage: node scripts/release/active-release.mjs <${[...commands.keys()].join('|')}> [flags]`);
  const result = await commands.get(command)(values);
  if (Buffer.isBuffer(result)) process.stdout.write(result);
  else console.log(typeof result === 'string' ? result : JSON.stringify(result));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

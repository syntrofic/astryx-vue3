import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {protectedTestStatements} from './test-repair-statements.mjs';
import {workspaceManifests} from './release-versions.mjs';

const releaseOutputs = [
  /^packages\/(?:[^/]+|themes\/[^/]+)\/(?:package\.json|CHANGELOG\.md)$/,
  /^apps\/[^/]+\/package\.json$/,
  /^packages\/cli\/assets\/codemods\/(?:registry\.mjs|__tests__\/registry\.test\.mjs)$/,
  /^packages\/cli\/assets\/codemods\/transforms\/(?:next|v\d+\.\d+\.\d+)\//,
  /^pnpm-lock\.yaml$/,
];
const applicability = 'docs/specs/AST-057-row-actions/spec.md';
const promotionPaths = [
  'packages/cli/assets/codemods/transforms/next/migrate-item-swipe-actions-to-swipe.mjs',
  'packages/cli/assets/codemods/transforms/next/__tests__/migrate-item-swipe-actions-to-swipe.test.mjs',
];
const gitOptions = {maxBuffer: 32 * 1024 * 1024, encoding: 'utf8'};

function git(root, args, overrides) {
  return execFileSync('git', args, {cwd: root, ...gitOptions, ...overrides});
}

function changes(root, from, to) {
  const parts = git(root, ['diff', '--find-renames', '--name-status', '-z', from, to, '--']).split('\0');
  parts.pop();
  const items = [];
  for (let index = 0; index < parts.length;) {
    const status = parts[index++];
    const file = parts[index++];
    const files = /^[RC]/.test(status) ? [file, parts[index++]] : [file];
    if (!/^[ACDMRTUXB]\d*$/.test(status) || !files.every(Boolean)) throw new Error('Invalid Git release diff.');
    items.push({status, files});
  }
  return items;
}

function isReleaseOutput(file) {
  return releaseOutputs.some(pattern => pattern.test(file));
}

function isRepair(file) {
  return !file.startsWith('apps/playground/') && !isReleaseOutput(file) && !file.endsWith('.snap') &&
    !file.split('/').includes('__snapshots__') &&
    /(?:^|\/)__tests__\/|\.(?:spec|test)\.[cm]?[jt]sx?$|^internal\/interaction-harness\//.test(file);
}

function codemodPointers(content, entries, version) {
  let expected = content;
  for (const source of promotionPaths) {
    const target = source.replace('/transforms/next/', `/transforms/v${version}/`);
    if (expected.split(source).length !== 2 || !entries.some(({status, files}) => status.startsWith('R') && files[0] === source && files[1] === target)) {
      throw new Error(`Codemod applicability does not match the generated promotion of ${source}.`);
    }
    expected = expected.replace(source, target);
  }
  return expected;
}

function requireCodemodPointers(root, from, head, entries, version) {
  const edits = entries.filter(({files}) => files.includes(applicability));
  if (!edits.length) return;
  if (edits.length !== 1 || edits[0].status !== 'M') throw new Error('Codemod applicability must remain in the same specification file.');
  const expected = codemodPointers(git(root, ['show', `${from}:${applicability}`]), entries, version);
  if (git(root, ['show', `${head}:${applicability}`]) !== expected) throw new Error('Codemod applicability may only replace the two promoted paths.');
}

function verifyBump(root, {from, head, entries, plan, baseChangesets}) {
  const planned = new Map(plan.changesets.map(({path, sha256}) => [path, sha256]));
  const removed = new Set();
  for (const {status, files} of entries) {
    for (const file of files) {
      if (!file.startsWith('.changeset/')) continue;
      if (status !== 'D' || !planned.has(file)) throw new Error(`Version bump may only delete frozen Changesets: ${file}.`);
      removed.add(file);
    }
  }
  for (const [file, hash] of planned) {
    if (baseChangesets.get(file) !== hash) throw new Error(`Frozen Changeset differs from the release base: ${file}.`);
    if (!removed.has(file)) throw new Error(`Version bump did not consume ${file}.`);
  }
  for (const file of baseChangesets.keys()) {
    if (!planned.has(file)) throw new Error(`Release base contains an unplanned Changeset: ${file}.`);
  }
  requireCodemodPointers(root, from, head, entries, plan.version);
}

function displayPatch(root, from, head, lines) {
  return git(root, ['diff', '--binary', '--no-ext-diff', '--no-textconv', `--unified=${lines}`, from, head, '--']);
}

function patchIdentity(root, patch) {
  const patchId = git(root, ['patch-id', '--stable'], {input: patch}).trim().split(/\s+/u)[0];
  if (!patchId) return null;
  const content = patch.split('\n').filter(line =>
    /^(?:diff --git |(?:new file|deleted file|old|new) mode |rename (?:from|to) |copy (?:from|to) )/.test(line) ||
    (/^[+-]/.test(line) && !/^(?:\+\+\+|---)/.test(line)),
  ).join('\n');
  const digest = createHash('sha256').update(content).digest('hex');
  return {patchId, digest};
}

function patchIsPresent(root, commit, patch) {
  const folder = mkdtempSync(join(tmpdir(), 'syntrofic-release-index-'));
  const env = {...process.env, GIT_INDEX_FILE: join(folder, 'index')};
  try {
    git(root, ['read-tree', commit], {env});
    try {
      git(root, ['apply', '--cached', '--reverse', '--check', '--whitespace=nowarn'], {env, input: patch, stdio: ['pipe', 'ignore', 'ignore']});
      return true;
    } catch (error) {
      if (error.status !== 1) throw error;
      return false;
    }
  } finally {
    rmSync(folder, {force: true, recursive: true});
  }
}

function verifyRepair(root, {from, head, mainHead, entries, baseChangesets}) {
  if (baseChangesets.size) throw new Error('The version bump must consume every Changeset before a test repair.');
  if (git(root, ['rev-list', '--count', `${from}..${head}`]).trim() !== '1' ||
      git(root, ['rev-list', '--count', '--merges', `${from}..${head}`]).trim() !== '0') {
    throw new Error('A release test repair needs one non-merge commit.');
  }
  if (entries.some(({status}) => status !== 'M')) throw new Error('A release test repair may only modify existing tests.');
  const statementDiff = displayPatch(root, from, head, 20);
  if (statementDiff.includes('\nGIT binary patch\n')) throw new Error('A release test repair must be a text change.');
  const protectedChanges = protectedTestStatements(statementDiff);
  if (protectedChanges.length) throw new Error(`Release test repair changes protected statements:\n${protectedChanges.join('\n')}`);

  const identity = patchIdentity(root, displayPatch(root, from, head, 3));
  if (!identity) throw new Error('Release test repair has no patch identity.');
  const files = entries.flatMap(({files: paths}) => paths);
  const candidates = git(root, ['log', '--no-merges', '--format=%H', mainHead, '--', ...files]).trim().split('\n').filter(Boolean);
  for (const candidate of candidates) {
    const parent = git(root, ['rev-list', '--parents', '-n', '1', candidate]).trim().split(' ')[1];
    if (!parent) continue;
    const sourcePatch = displayPatch(root, parent, candidate, 3);
    const sourceIdentity = patchIdentity(root, sourcePatch);
    if (sourceIdentity?.patchId !== identity.patchId || sourceIdentity.digest !== identity.digest ||
      !patchIsPresent(root, mainHead, sourcePatch)) continue;
    return {sourceCommit: candidate, patchId: identity.patchId};
  }
  throw new Error('Release test repair must match an exact non-merge patch still present on the default branch.');
}

export function validateReleaseDiff(root, {base, head, mainHead, plan, baseChangesets}) {
  const from = git(root, ['merge-base', base, head]).trim();
  const entries = changes(root, from, head);
  if (!entries.length) throw new Error('Release candidate does not change any files.');
  const paths = entries.flatMap(({files}) => files);
  const info = {base, head, files: entries.length};
  const options = {from, head, mainHead, entries, plan, baseChangesets};
  if (paths.every(isRepair)) return {...info, kind: 'test-repair', ...verifyRepair(root, options)};
  if (paths.every(file => file.startsWith('.changeset/') || isReleaseOutput(file) || file === applicability)) {
    verifyBump(root, options);
    return {...info, kind: 'version-bump'};
  }
  throw new Error('Release candidate contains changes outside the generated version bump or test repair.');
}

const manifestPattern = /^(?:(?:packages|apps)\/(?:[^/]+|themes\/[^/]+)\/)?package\.json$/;
const dependencyFields = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];
const exactVersion = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

function treeEntry(root, commit, file) {
  return git(root, ['--literal-pathspecs', 'ls-tree', '-z', commit, '--', file]);
}

function readManifest(root, commit, file) {
  const entry = treeEntry(root, commit, file);
  if (!entry.startsWith('100644 blob ') && !entry.startsWith('100755 blob ')) {
    throw new Error(`Missing regular manifest at ${commit}: ${file}.`);
  }
  return JSON.parse(git(root, ['show', `${commit}:${file}`]));
}

function projectManifest(root, {base, cut, releaseHead, file, mainVersion, fixedNames, protectPostCut}) {
  const original = readManifest(root, cut, file);
  const release = readManifest(root, releaseHead, file);
  const onMain = readManifest(root, base, file);
  const generated = structuredClone(original);
  const expected = structuredClone(onMain);
  if (original.version !== release.version) {
    generated.version = release.version;
    // The private workspace declares its version in the root manifest.
    if (file !== 'package.json') {
      if (protectPostCut && !fixedNames?.has(release.name) &&
          onMain.version !== original.version && onMain.version !== release.version) {
        throw new Error(`Post-cut version conflicts with the tagged release: ${file}.`);
      }
      expected.version = release.version;
    }
  }
  for (const field of dependencyFields) {
    const before = original[field] ?? {};
    const after = release[field] ?? {};
    for (const name of new Set([...Object.keys(before), ...Object.keys(after)])) {
      if (isDeepStrictEqual(before[name], after[name])) continue;
      if (!name.startsWith('@syntrofic/')) {
        throw new Error(`Tagged release contains a non-version manifest change: ${file} ${field}.${name}.`);
      }
      const mainPin = onMain[field]?.[name];
      if (protectPostCut && !fixedNames?.has(name) &&
          !isDeepStrictEqual(mainPin, before[name]) && !isDeepStrictEqual(mainPin, after[name])) {
        throw new Error(`Post-cut dependency conflicts with the tagged release: ${file} ${field}.${name}.`);
      }
      for (const target of [generated, expected]) {
        target[field] ??= {};
        if (!Object.hasOwn(after, name)) delete target[field][name];
        else target[field][name] = after[name];
      }
    }
  }
  if (!isDeepStrictEqual(generated, release)) {
    throw new Error(`Tagged release contains a non-version manifest change: ${file}.`);
  }
  if (fixedNames) {
    if (fixedNames.has(expected.name)) expected.version = mainVersion;
    for (const field of dependencyFields) {
      for (const [name, spec] of Object.entries(expected[field] ?? {})) {
        if (fixedNames.has(name) && exactVersion.test(spec)) expected[field][name] = mainVersion;
      }
    }
  }
  return expected;
}

function taggedOutputPaths(tagged, fixedNames) {
  return new Set(tagged.flatMap(({files}) => files).filter(file =>
    isReleaseOutput(file) || file === 'package.json' || (fixedNames && manifestPattern.test(file))));
}

function requireFixedPins(manifest, path, fixedNames, mainVersion) {
  for (const field of dependencyFields) {
    for (const [name, spec] of Object.entries(manifest[field] ?? {})) {
      if (fixedNames.has(name) && exactVersion.test(spec) && spec !== mainVersion) {
        throw new Error(`Merge-back exact fixed-group pin differs from ${mainVersion}: ${path} ${field}.${name}.`);
      }
    }
  }
}

/** Verify the tag-to-main projection using committed objects. */
export function validateMergeBackProjection(root, {base, candidate, cut, releaseHead, version, mainVersion, fixedNames}) {
  const tagged = changes(root, cut, releaseHead);
  const projected = changes(root, base, candidate);
  const taggedPaths = new Set(tagged.flatMap(({files}) => files));
  const generated = taggedOutputPaths(tagged, fixedNames);
  const taggedRenames = new Set(tagged.filter(({status}) => status.startsWith('R'))
    .map(({files}) => files.join('\0')));
  requireCodemodPointers(root, cut, releaseHead, tagged, version);
  requireCodemodPointers(root, base, candidate, projected, version);
  for (const {status, files} of projected) {
    if (status.startsWith('R') && !taggedRenames.has(files.join('\0'))) {
      throw new Error(`Merge-back rename differs from the tagged release: ${files.join(' -> ')}.`);
    }
    for (const file of files) {
      if (file.startsWith('.changeset/')) continue; // Already validated by the authority step.
      if (file === applicability && taggedPaths.has(file)) continue;
      if (!generated.has(file)) throw new Error(`Merge-back changed a path outside the tagged release outputs: ${file}.`);
    }
  }
  if (taggedPaths.has(applicability) && !projected.some(({files}) => files.includes(applicability)) &&
      treeEntry(root, candidate, applicability) !== treeEntry(root, releaseHead, applicability)) {
    throw new Error(`Merge-back omitted the tagged codemod applicability change: ${applicability}.`);
  }
  for (const file of generated) {
    if (manifestPattern.test(file)) {
      if (treeEntry(root, base, file).slice(0, 6) !== treeEntry(root, candidate, file).slice(0, 6)) {
        throw new Error(`Merge-back changed manifest file mode: ${file}.`);
      }
      const expected = projectManifest(root, {base, cut, releaseHead, file, mainVersion, fixedNames});
      if (!isDeepStrictEqual(expected, readManifest(root, candidate, file))) {
        throw new Error(`Merge-back manifest differs from the tagged release delta: ${file}.`);
      }
    } else if (treeEntry(root, releaseHead, file) !== treeEntry(root, candidate, file)) {
      throw new Error(`Merge-back output differs from the tagged release bytes: ${file}.`);
    }
  }
  if (fixedNames) {
    const read = (...args) => git(root, args);
    for (const commit of [base, candidate]) {
      for (const {path, manifest} of workspaceManifests(read, commit)) {
        if (fixedNames.has(manifest.name) && manifest.version !== mainVersion) {
          throw new Error(`Fixed-group manifest must preserve ${mainVersion}: ${path}.`);
        }
        if (commit === candidate) requireFixedPins(manifest, path, fixedNames, mainVersion);
      }
    }
  }
}

export function committedFile(root, commit, file) {
  const entry = treeEntry(root, commit, file);
  if (!entry) return null;
  const mode = /^100(644|755) blob /.exec(entry);
  if (!mode) throw new Error(`Expected a regular file at ${commit}: ${file}.`);
  return {
    mode: Number.parseInt(mode[1], 8),
    contents: git(root, ['show', `${commit}:${file}`], {encoding: null}),
  };
}

function materializeFile(directory, file, value) {
  if (!value) return;
  if (file.split('/').some(part => !part || part === '..' || part === '.' || part.includes('\\'))) {
    throw new Error(`Cannot materialize an unsafe patch path: ${file}.`);
  }
  const target = join(directory, file);
  mkdirSync(dirname(target), {recursive: true});
  writeFileSync(target, value.contents);
  chmodSync(target, value.mode);
}

/** Produce a binary-capable Git patch without creating indexes or Git objects. */
export function generateMergeBackPatch(root, {base, cut, releaseHead, version, mainVersion, fixedNames, consumedPaths}) {
  const tagged = changes(root, cut, releaseHead);
  const generated = taggedOutputPaths(tagged, fixedNames);
  requireCodemodPointers(root, cut, releaseHead, tagged, version);
  const replacements = new Map(consumedPaths.map(file => [file, null]));
  for (const file of generated) {
    if (manifestPattern.test(file)) {
      const expected = projectManifest(root, {base, cut, releaseHead, file, mainVersion, fixedNames, protectPostCut: true});
      const current = readManifest(root, base, file);
      if (!isDeepStrictEqual(expected, current)) {
        replacements.set(file, {
          ...committedFile(root, base, file),
          contents: Buffer.from(JSON.stringify(expected, null, 2) + '\n'),
        });
      }
      continue;
    }
    const onMain = treeEntry(root, base, file);
    const onRelease = treeEntry(root, releaseHead, file);
    if (onMain === onRelease) continue;
    if (onMain !== treeEntry(root, cut, file)) {
      throw new Error(`Post-cut output conflicts with the tagged release: ${file}.`);
    }
    replacements.set(file, committedFile(root, releaseHead, file));
  }
  if (tagged.some(({files}) => files.includes(applicability)) &&
      treeEntry(root, base, applicability) !== treeEntry(root, releaseHead, applicability)) {
    const current = committedFile(root, base, applicability);
    if (!current) throw new Error(`Missing codemod applicability record: ${applicability}.`);
    replacements.set(applicability, {
      ...current,
      contents: Buffer.from(codemodPointers(current.contents.toString('utf8'), tagged, version)),
    });
  }

  // Verify the generated version and pin invariants before yielding a patch.
  if (fixedNames) {
    const read = (...args) => git(root, args);
    for (const {path, manifest} of workspaceManifests(read, base)) {
      const after = replacements.has(path) ? JSON.parse(replacements.get(path).contents.toString('utf8')) : manifest;
      if (fixedNames.has(manifest.name) && (manifest.version !== mainVersion || after.version !== mainVersion)) {
        throw new Error(`Fixed-group manifest must preserve ${mainVersion}: ${path}.`);
      }
      requireFixedPins(after, path, fixedNames, mainVersion);
    }
  }

  return renderReleasePatch(root, base, replacements);
}

/** Render regular-file changes as a binary-capable patch against a commit. */
export function renderReleasePatch(root, base, replacements) {
  const scratch = mkdtempSync(join(tmpdir(), 'syntrofic-release-patch-'));
  try {
    mkdirSync(join(scratch, 'before'));
    mkdirSync(join(scratch, 'after'));
    for (const [file, after] of replacements) {
      materializeFile(join(scratch, 'before'), file, committedFile(root, base, file));
      materializeFile(join(scratch, 'after'), file, after);
    }
    try {
      return git(scratch, ['diff', '--no-index', '--binary', '--no-renames', '--no-ext-diff',
        '--no-textconv', '--no-color', '--src-prefix=a/', '--dst-prefix=b/', '--', 'before', 'after'], {encoding: null});
    } catch (error) {
      // Git diff uses status 1 for a successful comparison with differences.
      if (error.status === 1 && Buffer.isBuffer(error.stdout)) return error.stdout;
      throw error;
    }
  } finally {
    rmSync(scratch, {recursive: true, force: true});
  }
}

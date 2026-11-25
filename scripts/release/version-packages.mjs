// Copyright (c) Meta Platforms, Inc. and affiliates.

import {createRequire} from 'node:module';
import {chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, posix} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {formatChangelog} from './format-changelog.mjs';
import {committedFile, renderReleasePatch} from './release-diff.mjs';

const dependencyFields = ['dependencies', 'devDependencies', 'peerDependencies'];
const exactVersion = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

function changesetsLibraries() {
  const cliManifest = createRequire(import.meta.url).resolve('@changesets/cli/package.json');
  const fromCli = createRequire(cliManifest);
  function load(name) {
    const module = fromCli(name);
    return module.default ?? module;
  }
  return {
    cliDist: join(dirname(cliManifest), 'dist'),
    readChangesets: load('@changesets/read'),
    assembleReleasePlan: load('@changesets/assemble-release-plan'),
    applyReleasePlan: load('@changesets/apply-release-plan'),
    readConfig: fromCli('@changesets/config').read,
    getPackages: fromCli('@manypkg/get-packages').getPackages,
  };
}

function pinVersions(assembled, version, fixedNames, workspace) {
  const byName = new Map(workspace.map(({manifest}) => [manifest.name, manifest]));
  for (const name of fixedNames) {
    if (byName.get(name)?.version !== version) {
      throw new Error(`${name} must declare ${version} before the release cut.`);
    }
  }
  const releases = assembled.releases.map(release => {
    if (fixedNames.has(release.name)) return {...release, newVersion: version};
    const pkg = byName.get(release.name);
    if (!pkg || (pkg.private !== true && pkg.syntrofic?.canaryOnly !== true)) {
      throw new Error(`${release.name} would release outside the fixed group.`);
    }
    return release;
  });
  return {...assembled, releases};
}

function synchronizePins(manifests) {
  const versions = new Map([...manifests.values()].map(pkg => [pkg.name, pkg.version]));
  for (const manifest of manifests.values()) {
    for (const field of dependencyFields) {
      for (const [name, value] of Object.entries(manifest[field] ?? {})) {
        const version = versions.get(name);
        if (version && exactVersion.test(value)) manifest[field][name] = version;
      }
    }
  }
}

function stageFile(project, file, snapshot) {
  const destination = join(project, file);
  mkdirSync(dirname(destination), {recursive: true});
  writeFileSync(destination, snapshot.contents);
  chmodSync(destination, snapshot.mode);
}

/** Run the pinned Changesets libraries against the frozen files in isolation. */
export async function generateVersionPatch(root, {head, plan, workspace, fixedNames}) {
  const project = mkdtempSync(join(tmpdir(), 'syntrofic-version-packages-'));
  const originals = new Map();
  function stage(file, required) {
    const snapshot = committedFile(root, head, file);
    if (!snapshot && required) throw new Error(`Missing versioning input ${file} at ${head}.`);
    if (snapshot) stageFile(project, file, snapshot);
    originals.set(file, snapshot);
  }

  try {
    for (const file of ['package.json', 'pnpm-workspace.yaml', '.changeset/config.json',
      '.changeset/changelog.cjs', 'scripts/release/changeset-entry-format.cjs']) stage(file, true);
    for (const {path} of plan.changesets) stage(path, true);
    const changelogs = workspace.map(({path}) => posix.join(posix.dirname(path), 'CHANGELOG.md'));
    for (const {path} of workspace) stage(path, true);
    for (const file of changelogs) stage(file, false);

    const lib = changesetsLibraries();
    const packages = await lib.getPackages(project);
    const config = await lib.readConfig(project, packages);
    const changesets = await lib.readChangesets(project);
    const expectedIds = new Set(plan.changesets.map(({path}) => path.slice('.changeset/'.length, -'.md'.length)));
    if (changesets.length !== expectedIds.size || !changesets.every(({id}) => expectedIds.has(id))) {
      throw new Error('Changesets did not read the frozen input set.');
    }

    const assembled = lib.assembleReleasePlan(changesets, packages, config, undefined);
    const release = pinVersions(assembled, plan.version, fixedNames, workspace);
    await lib.applyReleasePlan(release, packages, config, undefined, lib.cliDist);

    const updated = new Map(workspace.map(({path}) => [path, JSON.parse(readFileSync(join(project, path), 'utf8'))]));
    synchronizePins(updated);
    const replacements = new Map();
    for (const {path, manifest} of workspace) {
      const after = updated.get(path);
      if (!isDeepStrictEqual(manifest, after)) {
        replacements.set(path, {...originals.get(path), contents: Buffer.from(JSON.stringify(after, null, 2) + '\n')});
      }
    }
    for (const file of changelogs) {
      const absolute = join(project, file);
      if (!existsSync(absolute)) continue;
      const previous = originals.get(file);
      const raw = readFileSync(absolute);
      if (previous?.contents.equals(raw)) continue;
      const {contents} = formatChangelog(raw.toString('utf8'));
      replacements.set(file, {mode: previous?.mode ?? 0o644, contents: Buffer.from(contents)});
    }
    for (const {path} of plan.changesets) {
      if (existsSync(join(project, path))) throw new Error(`Versioning did not consume ${path}.`);
      replacements.set(path, null);
    }
    return {patch: renderReleasePatch(root, head, replacements), files: [...replacements.keys()],
      releases: release.releases.map(({name, newVersion}) => ({name, version: newVersion}))};
  } finally {
    rmSync(project, {recursive: true, force: true});
  }
}

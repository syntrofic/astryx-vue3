// Copyright (c) Meta Platforms, Inc. and affiliates.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {relative, resolve, sep} from 'node:path';
import {normalizePath} from 'vite';
import identityTools from './a11y-story-identity.cjs';
import shardTools from './a11y-shards.cjs';
import {isStoryCanvasSource, storyDirectory} from './a11y-story-paths.mjs';
import {storyExportLabel, storyId} from '../../apps/playground/src/website/pages/storybook/storyIdentity.mjs';

const auditInputs = [
  'apps/playground', 'packages', 'docs/specs', 'scripts/parity',
  'package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'tsconfig.base.json',
];
export async function pinnedStoryIdentities(workspace) {
  const manifest = resolve(workspace, storyDirectory, 'officialStories.generated.json');
  const {entries} = JSON.parse(await readFile(manifest, 'utf8'));
  return Object.fromEntries(entries.flatMap(group => {
    const file = group.path.slice('apps/storybook/stories/'.length, -'.stories.tsx'.length);
    return group.stories.map(name => {
      const id = storyId(group.path, group.title, name);
      return [`${file}/${name}`, {
        id,
        owner: identityTools.ownerForA11yStory(id),
        legacyStoryKey: `${group.title?.split('/').at(-1) || id}::${storyExportLabel(name)}`,
        legacyAliases: identityTools.legacyBaselineStoryKeys(id),
      }];
    });
  }));
}

export async function readChangedStoryFiles(file) {
  try {
    const source = await readFile(file, 'utf8');
    const paths = source.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    return [...new Set(paths.map(normalizePath))].sort();
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

function ownerMatches(filters, owner) {
  const canonical = owner.toLowerCase();
  const name = canonical.slice(canonical.indexOf('/') + 1);
  return filters.includes(canonical) || filters.includes(name);
}

export function selectChangedStoryRoutes(routes, scope, server, workspace) {
  const changed = new Set(scope.changedFiles);
  const canvasChanged = scope.changedFiles.some(isStoryCanvasSource);
  const graph = server.environments.client.moduleGraph;
  const directory = resolve(workspace, storyDirectory);
  const changedModules = new Map();

  function changedStoryModule(name) {
    if (changedModules.has(name)) return changedModules.get(name);
    const entry = normalizePath(resolve(directory, name));
    const roots = graph.getModulesByFile(entry) ?? [];
    const pending = [...roots];
    const seen = new Set();
    let result = changed.has(normalizePath(relative(workspace, entry)));

    while (!result && pending.length) {
      const module = pending.pop();
      if (seen.has(module) || !module.file) continue;
      seen.add(module);
      const path = relative(directory, module.file);
      if (path === '..' || path.startsWith('..' + sep)) continue;
      result = changed.has(normalizePath(relative(workspace, module.file)));
      // The catalog imports all fixture entries through a lazy glob.
      if (path !== 'storyCatalog.ts') pending.push(...module.importedModules);
    }
    changedModules.set(name, result);
    return result;
  }

  return routes.filter(route => (
    !route.owners.some(owner => ownerMatches(scope.coveredComponents, owner)) &&
    (canvasChanged || changed.has(route.upstreamPath) || route.sourceModules.some(changedStoryModule))
  ));
}

// Using the checkout's file contents also works for uncommitted migrations.
// Stamp all inputs, including untracked product source, and ignore build output.
export async function workspaceDigest(workspace) {
  const paths = new Set(execFileSync('git', [
    'ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...auditInputs,
  ], {cwd: workspace, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024}).split('\0').filter(Boolean));
  const hash = createHash('sha256');
  for (const path of [...paths].sort()) {
    try {
      const content = await readFile(resolve(workspace, path));
      hash.update(JSON.stringify([path, content.byteLength])).update(content);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return hash.digest('hex');
}

export function mergeStoryShards(directory, scope) {
  const files = shardTools.readShardFiles(directory);
  if (!files.length) throw new Error('No accessibility shard files to merge.');
  const {routes} = files[0].content;
  if (!Array.isArray(routes)) throw new Error('Accessibility shards must include the Vue story routes.');
  const scopeJson = JSON.stringify(scope);
  const routeJson = JSON.stringify(routes);
  for (const {file, content} of files) {
    shardTools.parseShard(`${content.shard?.index}/${content.shard?.count}`);
    if (JSON.stringify(content.scope) !== scopeJson || JSON.stringify(content.routes) !== routeJson) {
      throw new Error(`${file}: accessibility shards use different story routes or selection settings.`);
    }
  }
  const storyIds = routes.map(route => route.storyId);
  if (new Set(storyIds).size !== storyIds.length || storyIds.some(id => typeof id !== 'string')) {
    throw new Error('Accessibility shard routes contain invalid or duplicate story IDs.');
  }
  // The audited-artifact pin is validated across the shards themselves: every
  // shard must have scanned the same snapshot identity. Comparing against a
  // fresh digest of this checkout would be wrong — a static scan's artifact
  // is the immutable build it pinned, not whatever the tree holds at merge
  // time (the merge job may not even run where the scan ran).
  const results = shardTools.mergeA11yShards(files, {storyIds});
  const merged = {routes, results: storyIds.map(id => results.get(id))};
  const shardProvenance = files.map(({content}) => content.provenance ?? {});
  const pins = [...new Set(files.map(({content}) => content.provenance?.artifactSha ?? content.storybookSha ?? null))];
  if (pins.length === 1 && pins[0]) {
    // Preserve the identity fields that agree across every shard. In
    // particular, a merged prebuilt-artifact report must still say it was a
    // static scan of that dist, not merely carry an opaque pin.
    const provenance = {artifactSha: pins[0]};
    for (const key of ['scanMode', 'buildMode', 'treeDigestAtBuild', 'treeDigestAtResolution', 'distSha']) {
      const values = [...new Set(shardProvenance.map(item => item[key]).filter(value => value != null))];
      if (values.length === 1 && values[0] != null) provenance[key] = values[0];
    }
    if (shardProvenance.some(item => item.treeChangedAfterBuild)) provenance.treeChangedAfterBuild = true;
    merged.provenance = provenance;
  }
  return merged;
}

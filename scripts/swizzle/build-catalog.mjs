// Copyright (c) Meta Platforms, Inc. and affiliates.

import {createHash} from 'node:crypto';
import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {planVueSwizzle} from './module-graph.mjs';
import {listVueSwizzleTargets} from './registry.mjs';

// Only the import edits and generated barrel are needed in addition to the
// original sources shipped beside the CLI. Deduplicate shared dependencies.
export function buildSwizzleCatalog(root, entries = listVueSwizzleTargets(root)) {
  const cache = new Map();
  const ids = new Map();
  const sources = [];
  const targets = entries.map(target => {
    const {component, packageName, exportPath} = target;
    const plan = planVueSwizzle(root, target, cache);
    const files = {};
    for (const [name, source] of plan.sources) {
      const hash = createHash('sha256').update(plan.files.get(name)).digest('hex');
      const key = source.path + ':' + hash;
      if (!ids.has(key)) {
        ids.set(key, sources.length);
        sources.push({...source, hash});
      }
      files[name] = ids.get(key);
    }
    return {component, packageName, exportPath, version: plan.version, dependencies: plan.dependencies,
      files, barrel: plan.files.get('index.ts').toString('utf8')};
  });
  return {sources, targets};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const catalog = buildSwizzleCatalog(root);
  const file = join(root, 'packages/cli/dist/swizzle.json');
  mkdirSync(dirname(file), {recursive: true});
  writeFileSync(file, JSON.stringify(catalog) + '\n');
  console.log(`Swizzle catalog: ${catalog.targets.length} targets from ${catalog.sources.length} source entries`);
}

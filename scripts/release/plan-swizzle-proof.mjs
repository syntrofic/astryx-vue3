// Copyright (c) Meta Platforms, Inc. and affiliates.
// Target enumeration and round-robin slicing from Astryx 0.7.17 Swizzle proof.

import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {listVueSwizzleTargets} from '../swizzle/registry.mjs';

const corePackage = '@astryxdesign/core';
export const swizzleSliceCount = 8;
const commitPattern = /^[a-f0-9]{40}$/;

function target(name, pkg) {
  if (typeof name !== 'string' || !name || typeof pkg !== 'string' || !pkg) {
    throw new Error('Every Swizzle target needs its offered name and owner package.');
  }
  return {name, pkg, key: `${pkg.replace(/^@(?:astryxdesign|syntrofic)\//u, '')}__${name}`};
}

function sliceTargets(targets) {
  if (targets.length === 0) throw new Error('The input offers no Swizzle targets.');
  if (new Set(targets.map(item => item.key)).size !== targets.length) {
    throw new Error('The input contains duplicate Swizzle target keys.');
  }
  const slices = Array.from({length: swizzleSliceCount}, (_, index) => ({
    slice: `${index + 1}/${swizzleSliceCount}`, targets: [],
  }));
  targets.forEach((item, index) => slices[index % swizzleSliceCount].targets.push(item));
  return {mode: 'all', offered: targets.length, slices};
}

/** Plan the full pinned proof from the two lists its CLI actually offers. */
export function planSwizzleProof({swizzleList, componentList}) {
  if (swizzleList?.type !== 'swizzle.list' || swizzleList.package !== corePackage ||
      !Array.isArray(swizzleList.data)) {
    throw new Error('Expected the Core swizzle.list JSON response.');
  }
  const groups = componentList?.data?.components;
  if (componentList?.type !== 'component.list' || groups == null ||
      typeof groups !== 'object' || Array.isArray(groups) || !Object.values(groups).every(Array.isArray)) {
    throw new Error('Expected the grouped component.list JSON response.');
  }

  // Ordering matters: the pinned runner selects the targets at i % count.
  const targets = swizzleList.data.map(name => target(name, corePackage));
  for (const entries of Object.values(groups)) {
    for (const entry of entries) {
      if (!entry || typeof entry !== 'object') throw new Error('Invalid component list entry.');
      if (entry.package && entry.package !== corePackage) {
        targets.push(target(entry.name, entry.package));
      }
    }
  }
  return sliceTargets(targets);
}

export function planVueSwizzleProof(root) {
  const targets = listVueSwizzleTargets(root).map(item => ({
    ...target(item.component, item.packageName), sourceImport: item.exportPath,
  }));
  return {renderer: 'vue', ...sliceTargets(targets), registrySha256: createHash('sha256').update(JSON.stringify(targets)).digest('hex')};
}

function readReceipt(file) {
  const bytes = readFileSync(file);
  return {receipt: JSON.parse(bytes.toString('utf8')), sha256: createHash('sha256').update(bytes).digest('hex')};
}

async function main() {
  const {values} = parseArgs({options: {
    'swizzle-list': {type: 'string'}, 'component-list': {type: 'string'}, sha: {type: 'string'}, vue: {type: 'boolean'}, changed: {type: 'string'},
  }});
  const {'swizzle-list': swizzleFile, 'component-list': componentFile, sha, vue, changed} = values;
  if (vue) {
    if (swizzleFile || componentFile || !commitPattern.test(sha)) {
      throw new Error('Usage: plan-swizzle-proof.mjs --vue --sha COMMIT [--changed FILE]');
    }
    const root = fileURLToPath(new URL('../../', import.meta.url));
    let plan = planVueSwizzleProof(root);
    if (changed) {
      const {selectVueSwizzleScope} = await import('../swizzle/proof-scope.mjs');
      const {receipt, sha256} = readReceipt(changed);
      const {mode, reason, targets, conservative} = selectVueSwizzleScope(root, receipt);
      const selected = new Set(targets);
      const slices = mode === 'all' ? plan.slices : plan.slices.map(slice => ({
        ...slice, targets: slice.targets.filter(item => selected.has(item.key)),
      }));
      plan = {...plan, slices, mode, reason, changedSha256: sha256,
        affected: slices.reduce((total, slice) => total + slice.targets.length, 0), conservative};
    }
    console.log(JSON.stringify({...plan, sha}, null, 2));
    return;
  }
  if (changed || !swizzleFile || !componentFile || !commitPattern.test(sha)) {
    throw new Error('Usage: plan-swizzle-proof.mjs --swizzle-list FILE --component-list FILE --sha COMMIT');
  }
  const swizzle = readReceipt(swizzleFile);
  const components = readReceipt(componentFile);
  const plan = planSwizzleProof({swizzleList: swizzle.receipt, componentList: components.receipt});
  console.log(JSON.stringify({
    ...plan, sha, swizzleListSha256: swizzle.sha256, componentListSha256: components.sha256,
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

// Copyright (c) Meta Platforms, Inc. and affiliates.

import {lstatSync, realpathSync} from 'node:fs';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {swizzle, swizzleOptions} from '../../packages/cli/src/swizzle.mjs';
import {planVueSwizzle} from './module-graph.mjs';
import {listVueSwizzleTargets} from './registry.mjs';

const workspace = fileURLToPath(new URL('../../', import.meta.url));
export function workspaceSwizzleSource() {
  return {targets: listVueSwizzleTargets(workspace), plan: target => planVueSwizzle(workspace, target)};
}

if (process.argv[1] && lstatSync(process.argv[1], {throwIfNoEntry: false}) &&
    import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    const input = parseArgs({allowPositionals: true, options: swizzleOptions});
    console.log(JSON.stringify(swizzle(input, process.cwd(), workspaceSwizzleSource()), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

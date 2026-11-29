// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * SHA-256 chain hash over every shipped source file of the five Vue packages.
 * Proof evidence gathered while parallel work edits the tree is only coherent
 * when this fingerprint is identical at the start and end of a run.
 *
 * Usage: node scripts/swizzle/fingerprint-sources.mjs
 */
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const exclude = /(?:\.test\.|\.spec\.|\.stories\.|\.doc\.|__tests__|__fixtures__|__snapshots__)/u;

function* walk(directory) {
  for (const entry of readdirSync(directory, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (entry.isFile() && !exclude.test(entry.name)) yield path;
  }
}

export function fingerprintSources(workspace = root) {
  const digest = createHash('sha256');
  let files = 0;
  for (const pkg of ['core', 'lab', 'charts', 'richtext', 'vega']) {
    const src = join(workspace, 'packages', pkg, 'src');
    if (!statSync(src, {throwIfNoEntry: false})?.isDirectory()) continue;
    for (const file of walk(src)) {
      digest.update(relative(workspace, file).split('\\').join('/'));
      digest.update('\0');
      digest.update(readFileSync(file));
      digest.update('\0');
      files += 1;
    }
  }
  return {sha256: digest.digest('hex'), files};
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const {sha256, files} = fingerprintSources();
  console.log(`${sha256}  (${files} files)`);
}

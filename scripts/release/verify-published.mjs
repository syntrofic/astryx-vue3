// Copyright (c) Meta Platforms, Inc. and affiliates.
// Local package-tree comparison from Astryx 0.7.17 scripts/release/verify-published.mjs.

import {createHash} from 'node:crypto';
import {lstatSync, readdirSync, readFileSync, realpathSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';

function canonicalJson(value) {
  if (Array.isArray(value)) return value.map(canonicalJson);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonicalJson(value[key])]));
}

function fileDigests(root) {
  if (!lstatSync(root).isDirectory()) throw new Error(`Expected a package directory: ${root}`);
  const digests = new Map();
  function readDirectory(directory, prefix) {
    const entries = readdirSync(directory, {withFileTypes: true})
      .sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
    for (const entry of entries) {
      const file = prefix + entry.name;
      const absolute = join(directory, entry.name);
      if (entry.isDirectory()) {
        readDirectory(absolute, file + '/');
      } else if (entry.isFile()) {
        const bytes = readFileSync(absolute);
        // Package packers can resolve workspace dependencies in different key
        // orders. Compare manifest values and preserve array ordering.
        const content = file === 'package.json' ? JSON.stringify(canonicalJson(JSON.parse(bytes))) : bytes;
        digests.set(file, createHash('sha256').update(content).digest('hex'));
      } else {
        throw new Error(`Package tree contains a non-regular entry: ${absolute}`);
      }
    }
  }
  readDirectory(root, '');
  return digests;
}

export function comparePackageTrees(localRoot, publishedRoot) {
  const local = fileDigests(localRoot);
  const published = fileDigests(publishedRoot);
  const differences = [];
  for (const [file, digest] of local) {
    if (!published.has(file)) differences.push(`Published package is missing ${file}.`);
    else if (published.get(file) !== digest) differences.push(`Published package differs at ${file}.`);
  }
  for (const file of published.keys()) {
    if (!local.has(file)) differences.push(`Published package has unexpected ${file}.`);
  }
  return differences;
}

export function requireIdentity(root, name, version) {
  const file = join(root, 'package.json');
  if (!lstatSync(file).isFile()) throw new Error(`Expected a regular package manifest: ${file}`);
  const manifest = JSON.parse(readFileSync(file, 'utf8'));
  if (manifest.name !== name || manifest.version !== version) {
    throw new Error(`${file} describes ${manifest.name}@${manifest.version}, expected ${name}@${version}.`);
  }
}

function main() {
  const {values} = parseArgs({options: {
    local: {type: 'string'},
    published: {type: 'string'},
    name: {type: 'string'},
    version: {type: 'string'},
  }});
  const {local, published, name, version} = values;
  if (!local || !published || !name || !/^\d+\.\d+\.\d+$/.test(version ?? '')) {
    throw new Error('Usage: verify-published.mjs --local DIRECTORY --published DIRECTORY --name PACKAGE --version X.Y.Z');
  }
  if (realpathSync(local) === realpathSync(published)) {
    throw new Error('Provide the separately retained local and published package directories.');
  }
  const differences = comparePackageTrees(local, published);
  requireIdentity(local, name, version);
  requireIdentity(published, name, version);
  if (differences.length) throw new Error(differences.join('\n'));
  console.log(`Package trees match for ${name}@${version}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

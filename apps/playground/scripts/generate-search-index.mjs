#!/usr/bin/env node
/**
 * Regenerates the docsite search snapshot from the pinned upstream Astryx tree.
 *
 * The upstream docsite ranks `exportSearchIndex({cwd: docsite})` with the CLI's
 * own ranker. Keep the candidates and link tables as plain JSON so the Vue
 * client can reproduce that contract without loading docs or package code.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const upstreamRoot = process.env.ASTRYX_UPSTREAM_ROOT ?? '/tmp/astryx-pinned-0b48882';
const docsiteRoot = path.join(upstreamRoot, 'apps/docsite');
const cliApiPath = path.join(upstreamRoot, 'packages/cli/api/index.mjs');
const outDir = path.join(repoRoot, 'apps/playground/src/website/data');

for (const required of [docsiteRoot, cliApiPath]) {
  if (!fs.existsSync(required)) {
    throw new Error(`Pinned upstream tree not found at ${upstreamRoot}; set ASTRYX_UPSTREAM_ROOT.`);
  }
}

const {exportSearchIndex} = await import(pathToFileURL(cliApiPath).href);
const index = await exportSearchIndex({cwd: docsiteRoot});
if (!index || typeof index.version !== 'string' || !Array.isArray(index.candidates)) {
  throw new Error('Upstream exportSearchIndex returned an unexpected shape.');
}

const linksPath = path.join(docsiteRoot, 'src/generated/searchLinks.json');
if (!fs.existsSync(linksPath)) {
  throw new Error(`Upstream search links are missing: ${linksPath}`);
}
const links = JSON.parse(fs.readFileSync(linksPath, 'utf8'));

fs.mkdirSync(outDir, {recursive: true});
fs.writeFileSync(path.join(outDir, 'searchIndex.generated.json'), `${JSON.stringify(index)}\n`);
fs.writeFileSync(path.join(outDir, 'searchLinks.generated.json'), `${JSON.stringify(links)}\n`);
console.log(`wrote searchIndex.generated.json (${index.candidates.length} candidates, CLI ${index.version})`);
console.log('wrote searchLinks.generated.json');

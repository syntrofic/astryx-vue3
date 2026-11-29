#!/usr/bin/env node
/**
 * @file Oracle-vs-Vue theme census parity.
 * @input `--snapshot`: builds the fixed Astryx 0.7.17 PartData (api/theme-edit/_parts.mjs
 *   partData) in a throwaway project linked to `.reference/node_modules` and records it in
 *   scripts/theme-editor-preview/oracle-census.generated.json. Default: renders the Vue
 *   census (scripts/theme-editor-census-render.mjs) and compares text pairs and part
 *   records with the recorded oracle.
 * @output a JSON report on stdout (and `--out <file>`); exit 0 always (the test owns the gate).
 * @position theme editor census fidelity — the oracle the Vue census is held to.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const repo = fileURLToPath(new URL('..', import.meta.url));
const ORACLE_FILE = path.join(repo, 'scripts/theme-editor-preview/oracle-census.generated.json');
const CLI = path.join(repo, '.reference/node_modules/@astryxdesign/cli');

export const pairKey = p =>
  `${p.text}|${p.fg.target}:${p.fg.tokens.join('+') || p.fg.raw}|${p.bg.target}:${p.bg.tokens.join('+') || p.bg.raw}`;

/** Builds the fixed oracle PartData in a throwaway project linked to the reference install. */
export async function buildOracleCensus() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'astryx-oracle-census-'));
  const nm = path.join(dir, 'node_modules');
  fs.mkdirSync(path.join(nm, '@astryxdesign'), {recursive: true});
  const ref = path.join(repo, '.reference/node_modules');
  fs.symlinkSync(path.join(ref, '@astryxdesign/core'), path.join(nm, '@astryxdesign/core'));
  for (const name of ['react', 'react-dom', '@stylexjs']) fs.symlinkSync(path.join(ref, name), path.join(nm, name));
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({
    name: 'oracle-census', private: true, type: 'module',
    dependencies: {'@astryxdesign/core': '0.7.17', react: '19.3.1', 'react-dom': '19.3.1', '@stylexjs/stylex': '0.19.2'},
  }));
  fs.mkdirSync(path.join(dir, 'src'));
  const imp = rel => import(pathToFileURL(path.join(CLI, rel)).href);
  // Typed-reading registrations live in _check.mjs module scope.
  await imp('api/theme-edit/_check.mjs');
  const {context} = await imp('api/theme-edit/_context.mjs');
  const {partData} = await imp('api/theme-edit/_parts.mjs');
  const ctx = await context(dir);
  const data = await partData(ctx.project);
  return JSON.parse(JSON.stringify(data));
}

function writeSnapshot(data) {
  const parts = Object.keys(data.map).sort();
  const lines = [
    '{',
    ` "version": "0.7.17",`,
    ` "provenance": "Fixed @astryxdesign/cli 0.7.17 api/theme-edit/_parts.mjs partData over @astryxdesign/core 0.7.17 (.reference), by scripts/theme-editor-census-oracle.mjs --snapshot",`,
    ` "censusKey": ${JSON.stringify(data.censusKey)},`,
    ` "coreKey": ${JSON.stringify(data.coreKey)},`,
    ` "rendered": ${data.rendered},`,
    ` "items": ${data.items},`,
    ` "pairs": [`,
    data.pairs.map(p => `  ${JSON.stringify(p)}`).join(',\n'),
    ' ],',
    ' "map": {',
    parts.map(k => `  ${JSON.stringify(k)}: ${JSON.stringify(data.map[k])}`).join(',\n'),
    ' }',
    '}',
  ];
  fs.writeFileSync(ORACLE_FILE, `${lines.join('\n')}\n`);
}

export function loadOracleCensus() {
  return JSON.parse(fs.readFileSync(ORACLE_FILE, 'utf8'));
}

const sorted = xs => [...new Set(xs)].sort();

/** Compares a Vue census with the recorded oracle: text pairs and per-part records. */
export function compareCensus(oracle, census) {
  const oraclePairs = new Map(oracle.pairs.map(p => [pairKey(p), p]));
  const vuePairs = new Map(census.pairs.map(p => [pairKey(p), p]));
  const missingPairs = [...oraclePairs.keys()].filter(k => !vuePairs.has(k)).sort();
  const extraPairs = [...vuePairs.keys()].filter(k => !oraclePairs.has(k)).sort();
  const oracleParts = Object.keys(oracle.map);
  const vueParts = Object.keys(census.map ?? {});
  const missingParts = oracleParts.filter(k => !(k in census.map)).sort();
  const extraParts = vueParts.filter(k => !(k in oracle.map)).sort();
  const partDiffs = {};
  for (const key of oracleParts.filter(k => k in census.map).sort()) {
    const o = oracle.map[key];
    const v = census.map[key];
    const diff = {};
    const ownO = sorted(Object.keys(o.own ?? {}));
    const ownV = sorted(Object.keys(v.own ?? {}));
    const ownMissing = ownO.filter(x => !ownV.includes(x));
    const ownExtra = ownV.filter(x => !ownO.includes(x));
    if (ownMissing.length) diff.ownMissing = ownMissing;
    if (ownExtra.length) diff.ownExtra = ownExtra;
    const tokenDiff = [];
    for (const prop of ownO.filter(x => ownV.includes(x))) {
      const to = sorted(Object.keys(o.own[prop]?.tokens ?? {}));
      const tv = sorted(Object.keys(v.own[prop]?.tokens ?? {}));
      if (to.join() !== tv.join()) tokenDiff.push({prop, oracle: to, vue: tv});
    }
    if (tokenDiff.length) diff.ownTokens = tokenDiff;
    for (const field of ['contains', 'repeats', 'tags', 'innerCorners', 'line', 'mediaSides']) {
      const a = sorted(o[field] ?? []);
      const b = sorted(v[field] ?? []);
      if (a.join() !== b.join()) diff[field] = {missing: a.filter(x => !b.includes(x)), extra: b.filter(x => !a.includes(x))};
    }
    for (const field of ['media', 'underInput']) {
      if ((o[field] ?? null) !== (v[field] ?? null)) diff[field] = {oracle: o[field] ?? null, vue: v[field] ?? null};
    }
    const attrsO = sorted(Object.keys(o.attrs ?? {}));
    const attrsV = sorted(Object.keys(v.attrs ?? {}));
    if (attrsO.join() !== attrsV.join()) diff.attrs = {missing: attrsO.filter(x => !attrsV.includes(x)), extra: attrsV.filter(x => !attrsO.includes(x))};
    if (Object.keys(diff).length) partDiffs[key] = diff;
  }
  return {
    counts: {
      oraclePairs: oraclePairs.size, vuePairs: vuePairs.size,
      missingPairs: missingPairs.length, extraPairs: extraPairs.length,
      oracleParts: oracleParts.length, vueParts: vueParts.length,
      missingParts: missingParts.length, extraParts: extraParts.length,
      partsWithDiffs: Object.keys(partDiffs).length,
    },
    missingPairs, extraPairs, missingParts, extraParts, partDiffs,
  };
}

/**
 * One line per difference of a comparison: `pair-missing <key>`, `pair-extra
 * <key>`, and `<part> <field> <item>` for part records (`own-missing prop`,
 * `own-extra prop`, `tokens prop ±token`, `contains ±part`, `repeats ±part`,
 * `tags ±tag`, `attrs ±name`, `underInput oracle->vue`, …). The parity gate
 * holds this list to its allowlist line for line.
 */
export function flattenCensusDiff(report) {
  const out = [];
  for (const key of report.missingPairs ?? []) out.push(`pair-missing ${key}`);
  for (const key of report.extraPairs ?? []) out.push(`pair-extra ${key}`);
  for (const key of report.missingParts ?? []) out.push(`part-missing ${key}`);
  for (const key of report.extraParts ?? []) out.push(`part-extra ${key}`);
  for (const [part, diff] of Object.entries(report.partDiffs ?? {})) {
    for (const prop of diff.ownMissing ?? []) out.push(`${part} own-missing ${prop}`);
    for (const prop of diff.ownExtra ?? []) out.push(`${part} own-extra ${prop}`);
    for (const row of diff.ownTokens ?? []) {
      for (const token of row.oracle.filter(x => !row.vue.includes(x))) out.push(`${part} tokens ${row.prop} -${token}`);
      for (const token of row.vue.filter(x => !row.oracle.includes(x))) out.push(`${part} tokens ${row.prop} +${token}`);
    }
    for (const field of ['contains', 'repeats', 'tags', 'innerCorners', 'line', 'mediaSides', 'attrs']) {
      if (!diff[field]) continue;
      for (const item of diff[field].missing) out.push(`${part} ${field} -${item}`);
      for (const item of diff[field].extra) out.push(`${part} ${field} +${item}`);
    }
    for (const field of ['media', 'underInput']) {
      if (diff[field]) out.push(`${part} ${field} ${diff[field].oracle}->${diff[field].vue}`);
    }
  }
  return out.sort();
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  if (args.includes('--snapshot')) {
    const data = await buildOracleCensus();
    writeSnapshot(data);
    console.log(JSON.stringify({pairs: data.pairs.length, parts: Object.keys(data.map).length, rendered: data.rendered, items: data.items}));
  } else {
    const {renderVueThemeCensus} = await import('./theme-editor-census-render.mjs');
    const {census, provenance} = await renderVueThemeCensus({cache: true});
    const report = {provenance: {
      cache: provenance.cache, documents: provenance.documents, layerDocuments: provenance.layerDocuments,
      rendered: provenance.rendered, failures: provenance.failures?.length ?? 0,
      layerFailures: provenance.layerFailures?.length ?? 0, mediaStripped: provenance.mediaStripped ?? false,
    }, ...compareCensus(loadOracleCensus(), census)};
    const out = args.includes('--out') ? args[args.indexOf('--out') + 1] : null;
    if (out) fs.writeFileSync(out, `${JSON.stringify(report, null, 1)}\n`);
    if (args.includes('--flat')) console.log(flattenCensusDiff(report).join('\n'));
    else console.log(JSON.stringify(args.includes('--full') ? report : {provenance: report.provenance, counts: report.counts}, null, 1));
  }
}

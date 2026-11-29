#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Snapshots the fixed tables `theme editor how` reads from the pinned
// Astryx 0.7.17 CLI (api/theme-edit/_tables.mjs, _check.mjs, _compiler.mjs,
// _palette.mjs, _settings.mjs, _css.mjs) and the component-doc facts its
// part answers name (descriptions, keywords and each theming target's
// visual-prop values, as openProject reads them), into
// scripts/theme-editor-how.generated.json. The logic that reads them is the
// local port in scripts/theme-editor-how*.mjs; only data is copied here.
//
//   node scripts/snapshot-theme-editor-how.mjs           write
//   node scripts/snapshot-theme-editor-how.mjs --check   compare, exit 1 on drift
import fs from 'node:fs';
import path from 'node:path';
import {loadOracleModules, makeOracleProject, oracleCommit, repositoryRoot} from './theme-editor-oracle-harness.mjs';

const OUT = path.join(repositoryRoot, 'scripts/theme-editor-how.generated.json');
const TARGETS = path.join(repositoryRoot, 'scripts/theme-editor-targets.generated.json');

/** A word table (null prototype at any depth) as plain JSON. */
const plain = value => JSON.parse(JSON.stringify(value));

export async function buildHowSnapshot() {
  const m = await loadOracleModules();
  const imp = rel => import(path.join(m.api, rel));
  const [tables, compiler, palette, css, settings] = await Promise.all([
    imp('_tables.mjs'), imp('_compiler.mjs'), imp('_palette.mjs'), imp('_css.mjs'), imp('_settings.mjs'),
  ]);
  const {ERROR_CODES} = await import(path.join(m.cli, 'foundation/response/error-codes.mjs'));
  const cwd = makeOracleProject({bases: ['neutral']});
  const project = await m.project.openProject(cwd);

  // The targets the local census and checks share must be the ones the
  // fixed project reads; how lists them in this order.
  const local = JSON.parse(fs.readFileSync(TARGETS, 'utf8')).targets;
  const strip = t => ({key: t.key, className: t.className, component: t.component, props: t.props, states: t.states, stateValues: t.stateValues});
  const same = JSON.stringify(local.map(strip)) === JSON.stringify(project.targets.map(strip));
  if (!same) throw new Error('scripts/theme-editor-targets.generated.json differs from the fixed project targets; regenerate it first.');

  const components = {};
  for (const name of Object.keys(project.components).sort()) {
    const c = project.components[name];
    components[name] = {
      description: c.description ?? '',
      keywords: c.keywords ?? [],
      targets: (c.targets ?? []).map(t => ({className: t.className, values: t.values ?? {}})),
    };
  }
  const dials = {};
  for (const [name, d] of Object.entries(tables.DIALS)) {
    dials[name] = {help: d.help, values: d.values, examples: [...d.examples], words: d.words, ...(d.unit ? {unit: d.unit} : {})};
  }
  const errorCodes = Object.fromEntries(Object.entries(ERROR_CODES).filter(([k]) => /^ERR_/.test(k)));
  return {
    version: '0.7.17',
    provenance: `Fixed @astryxdesign/cli 0.7.17 (${oracleCommit}) api/theme-edit tables and the component docs openProject reads, by scripts/snapshot-theme-editor-how.mjs`,
    tables: {
      P: tables.P,
      HOW: tables.HOW,
      LIKE: [...tables.LIKE],
      FAMILIES: plain(tables.FAMILIES),
      AUTO_SPREAD: [...tables.AUTO_SPREAD],
      GROUPS: plain(tables.GROUPS),
      DIALS: dials,
      COMMON_PROPERTIES: [...tables.COMMON_PROPERTIES],
      COMMON_STATES: [...tables.COMMON_STATES],
      COLOR_PROPS: tables.COLOR_PROPS.source,
      ASPECTS: [...m.check.ASPECTS],
      MODAL: [...compiler.MODAL],
      PALETTE_DIALS: [...palette.PALETTE_DIALS],
      MAPPING_ROWS: Object.fromEntries(palette.PALETTE_DIALS.map(d => [d, palette.mappingRows(d)])),
      ARIA_STATES: plain(settings.ARIA_STATES),
      CSS_PROPERTIES: [...css.cssProperties()],
    },
    errorCodes,
    components,
  };
}

const stable = data => `${JSON.stringify(data, null, 1)}\n`;

if (import.meta.url === `file://${process.argv[1]}`) {
  const data = await buildHowSnapshot();
  const text = stable(data);
  if (process.argv.includes('--check')) {
    const now = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
    if (now !== text) {
      console.error(`${path.relative(repositoryRoot, OUT)} is out of date; run node scripts/snapshot-theme-editor-how.mjs`);
      process.exit(1);
    }
    console.log('theme-editor-how.generated.json is current');
  } else {
    fs.writeFileSync(OUT, text);
    console.log(`wrote ${path.relative(repositoryRoot, OUT)} (${text.length} bytes)`);
  }
}

#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Ledger of the Vue compile's remaining differences from the committed
// pinned-oracle matrices (no oracle needed: it replays the artifacts):
//   stateWhenMode  — oracle-state-when-mode.generated.json
//   propertyCensus — oracle-property-census.generated.json
// Each difference is listed by case id under its kind (verdict:oracle-accepts,
// verdict:oracle-refuses, message, fan-out, shape). The replay tests fail on
// any difference not listed here and on any listed one that no longer
// occurs, so a fix or a regression is always seen; run this again after a
// fix to record it.
//
// Usage: node scripts/theme-editor-oracle-ledger.mjs
// Output: scripts/theme-editor-preview/oracle-ledger.generated.json
import fs from 'node:fs';
import path from 'node:path';
import {comparePropertyCensus, compareStateWhenMode, ledgerOf, oracleCommit, oracleVersion, repositoryRoot} from './theme-editor-oracle-harness.mjs';

const preview = path.join(repositoryRoot, 'scripts/theme-editor-preview');
const read = name => JSON.parse(fs.readFileSync(path.join(preview, name), 'utf8'));
const whenMode = read('oracle-state-when-mode.generated.json');
const census = read('oracle-property-census.generated.json');

const stateWhenMode = compareStateWhenMode(whenMode);
const propertyCensus = comparePropertyCensus(census, property => census.meta.values[property]);
const counts = ledger => Object.fromEntries(Object.entries(ledger).map(([kind, ids]) => [kind, ids.length]));
const ledger = {
  meta: {
    schema: 'oracle-ledger-v1',
    oracle: oracleVersion,
    commit: oracleCommit,
    generator: 'scripts/theme-editor-oracle-ledger.mjs',
    stateWhenMode: {cases: whenMode.meta.cases, matching: stateWhenMode.matching, differing: stateWhenMode.mismatches.length},
    propertyCensus: {cases: census.meta.cases, matching: propertyCensus.matching, differing: propertyCensus.mismatches.length},
  },
  stateWhenMode: ledgerOf(stateWhenMode.mismatches),
  propertyCensus: ledgerOf(propertyCensus.mismatches),
};
ledger.meta.stateWhenMode.kinds = counts(ledger.stateWhenMode);
ledger.meta.propertyCensus.kinds = counts(ledger.propertyCensus);
fs.writeFileSync(path.join(preview, 'oracle-ledger.generated.json'), `${JSON.stringify(ledger, null, 1)}\n`);
console.log(JSON.stringify(ledger.meta, null, 1));

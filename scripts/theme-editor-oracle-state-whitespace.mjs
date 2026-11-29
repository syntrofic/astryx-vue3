#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Extend oracle-state-axes.generated.json with the whitespace-separated
// state spellings that were once excluded. The oracle surface probed here is
// typed checkSetting: upstream stateSpelling canonicalizes whitespace for the
// saved row, but its multi-state verdict still reads the raw flags.state
// text. A saved settings row is different: readAsMeant canonicalizes the same
// whitespace before the stored-row check, so its verdict names the dashed
// spelling. This artifact intentionally pins the typed surface.
import fs from 'node:fs';
import path from 'node:path';
import {loadOracle, oracleCheck, oracleCommit, oracleVersion, repositoryRoot} from './theme-editor-oracle-harness.mjs';

const file = path.join(repositoryRoot, 'scripts/theme-editor-preview/oracle-state-axes.generated.json');
const artifact = JSON.parse(fs.readFileSync(file, 'utf8'));
const oracle = await loadOracle({base: 'none'});
const data = {name: 'probe', like: 'neutral', mode: 'both', settings: []};

const notes = new Set(['sep-whitespace', 'sep-whitespace-run', 'sep-whitespace-tab', 'whitespace-one-state', 'whitespace-camel-piece', 'whitespace-colon-piece']);
artifact.spelling = artifact.spelling.filter(entry => !notes.has(entry.note));

function probe(part, state, note) {
  const record = artifact.parts[part];
  const [thing, value] = record.probe;
  const result = oracleCheck(oracle, {thing, value, on: part, state}, data);
  const entry = {part, state, note};
  if (result.accepted) {
    entry.a = 1;
    entry.c = result.setting.state;
  } else {
    entry.a = 0;
    entry.m = result.message;
  }
  artifact.spelling.push(entry);
}

for (const part of Object.keys(artifact.parts)) probe(part, 'hover focus-visible', 'sep-whitespace');
// Representative byte-level evidence that the typed verdict keeps the exact
// whitespace run, and that only pieces which read as states in their own
// lowercase spelling fan out into the one-at-a-time verdict.
probe('button', 'hover  focus-visible', 'sep-whitespace-run');
probe('button', 'hover\tfocus-visible', 'sep-whitespace-tab');
probe('button', 'focus visible', 'whitespace-one-state');
probe('button', 'hover focusVisible', 'whitespace-camel-piece');
probe('button', ':hover focus-visible', 'whitespace-colon-piece');

artifact.meta.oracle = oracleVersion;
artifact.meta.commit = oracleCommit;
artifact.meta.spellingCases = artifact.spelling.length;
artifact.meta.whitespaceSeparatorCases = Object.keys(artifact.parts).length;
delete artifact.meta.excludedWhitespaceSeparatorCases;
artifact.meta.semantics.whitespace = 'Typed checkSetting preserves raw whitespace in the one-at-a-time verdict and its suggestions; an accepted whitespace spelling of one state is saved in canonical dashed form. The saved-settings loader canonicalizes whitespace before the stored-row check, so these cases intentionally probe the typed surface only.';
artifact.meta.semantics.exclusions = 'None: whitespace-separated multi-state spellings are included as typed-input cases.';

fs.writeFileSync(file, `${JSON.stringify(artifact)}\n`);
console.log(`wrote ${path.relative(repositoryRoot, file)}: ${artifact.meta.spellingCases} spelling cases (${artifact.meta.whitespaceSeparatorCases} whitespace separator cases)`);

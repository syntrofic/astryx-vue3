#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Generator: end-to-end oracle for raw state spellings saved in a settings
// file, probed through the pinned Astryx 0.7.17 CLI.
//
// For each of the 292 oracle targets and a fixed set of whitespace / mixed
// separator spellings of its own states, the generator records what the fixed
// editor does end to end:
//   saved  — the row written to themes/probe/probe.settings.json, read by the
//            real loader (loadTheme → readEntryWords), then readSavedStates,
//            then storedProblems; a refusal is the real `show` refusal
//            (message first line, code, suggestions); an accepted row is
//            built in memory by compileTheme (components write shape).
//   check  — checkSetting on the loader-read state (what the Vue compile
//            mirrors for a saved row: the set-time check of that state).
//   typed  — checkSetting on the raw typed text (the CLI --state path, which
//            keeps the raw flag text for its several-states reading).
//
// Usage: node scripts/theme-editor-oracle-e2e-states.mjs
// Output: scripts/theme-editor-preview/oracle-e2e-states.generated.json
import fs from 'node:fs';
import path from 'node:path';
import {loadOracle, normalizeShape, oracleCheck, oracleCommit, oracleFirstLine, oracleVersion, repositoryRoot, shapeDigest} from './theme-editor-oracle-harness.mjs';

const out = path.join(repositoryRoot, 'scripts/theme-editor-preview/oracle-e2e-states.generated.json');
const stateArtifact = JSON.parse(fs.readFileSync(
  path.join(repositoryRoot, 'scripts/theme-editor-preview/oracle-state-axes.generated.json'), 'utf8'));

const oracle = await loadOracle();
const {ctx, settings: S, check, cwd} = oracle;
const {themeEditNew} = await import(path.join(oracle.api, 'new/new.mjs'));
const {themeEditShow} = await import(path.join(oracle.api, 'show/show.mjs'));
await themeEditNew('probe', {cwd, like: 'neutral'});
const settingsFile = path.join(cwd, 'themes/probe/probe.settings.json');
const pristine = fs.readFileSync(settingsFile, 'utf8');

const words = state => state.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/-/g, ' ').toLowerCase();
const title = text => text.replace(/(^|\s)([a-z])/g, (_, space, letter) => space + letter.toUpperCase());

/** The raw spellings probed for one part, each with a short note. */
function spellings(states) {
  const out = [];
  const push = (state, note) => {
    if (!out.some(entry => entry.state === state)) out.push({state, note});
  };
  const [a, b, c] = states;
  if (a && b) {
    push(`${a} ${b}`, 'space-pair');
    push(`${a}  ${b}`, 'double-space-pair');
    push(`${a}\t${b}`, 'tab-pair');
    push(`${a}_${b}`, 'underscore-pair');
    push(`:${a} :${b}`, 'colon-space-pair');
    push(`${b} ${a}`, 'space-pair-reversed');
    push(`${a},${b}`, 'comma-pair');
    push(`${a}/${b}`, 'slash-pair');
    push(`${a} & ${b}`, 'amp-pair');
    push(`${a} and ${b}`, 'and-pair');
  }
  if (a && b && c) push(`${a} ${b} ${c}`, 'space-triple');
  if (states.includes('hover') && states.includes('focus-visible')) {
    push('hover focus-visible', 'space-hover-focus-visible');
    push('hover + focus visible', 'plus-and-spaced-word');
  }
  for (const state of states) {
    if (/[A-Z]/.test(state)) push(state, 'own-camel-as-saved');
    if (!/[A-Z-]/.test(state)) continue;
    push(words(state), 'spaced-words');
    push(title(words(state)), 'title-spaced-words');
  }
  if (a) push(` ${a} `, 'padded-single');
  return out;
}

const part = key => ctx.project.target.get(key);
const targets = [...ctx.project.target.keys()].sort();
const probes = Object.fromEntries(Object.entries(stateArtifact.parts).map(([key, record]) => [key, record.probe]));

// Every repeated text (a first line, a note, a suggested line, a reason) is
// an index into one table, and a write shape is its digest and the parts it
// writes (normalizeShape/shapeDigest in the harness).
const strings = new Map();
const text = value => {
  if (!strings.has(value)) strings.set(value, strings.size);
  return strings.get(value);
};
const parts = [];
const partId = part => {
  if (!parts.includes(part)) parts.push(part);
  return parts.indexOf(part);
};
const pack = suggestions => (suggestions ?? []).map(({name, reason}) => [text(name), text(reason)]);
const shapeOf = components => ({h: shapeDigest(components), t: Object.keys(normalizeShape(components)).map(partId)});

async function savedPath(row) {
  // The loader's reading in memory too, for a row the loader itself refuses.
  const read = {...JSON.parse(pristine), settings: [structuredClone(row)]};
  S.readAsMeant(read, cwd);
  const loaderState = read.settings[0]?.state ?? null;
  fs.writeFileSync(settingsFile, JSON.stringify({...JSON.parse(pristine), settings: [row]}, null, 2));
  let data;
  try {
    data = S.loadTheme(cwd, 'probe');
  } catch (error) {
    return {loaded: false, loaderState, refused: true, message: text(oracleFirstLine(error.message)), code: error.code,
      suggestions: pack(error.suggestions)};
  }
  if ((data.settings[0]?.state ?? null) !== loaderState) throw new Error(`loader reading differs for ${JSON.stringify(row)}`);
  S.readSavedStates(ctx, data);
  const readState = data.settings[0]?.state ?? null;
  const notes = [...S.entryNotes(data)].map(text);
  const stored = check.storedProblems(ctx, 'probe', data);
  if (stored.length) {
    let show;
    try {
      await themeEditShow('probe', {cwd});
      show = {refused: false};
    } catch (error) {
      show = {refused: true, message: text(oracleFirstLine(error.message)), code: error.code,
        suggestions: pack(error.suggestions)};
    }
    return {loaded: true, loaderState, readState, notes, why: stored.map(problem => text(problem.why)), ...show};
  }
  const theme = S.compileTheme(ctx, structuredClone(data), oracle.base);
  return {loaded: true, loaderState, readState, notes, refused: false, shape: shapeOf(theme.components)};
}

const cases = [];
const started = Date.now();
for (const key of targets) {
  const states = S.partStates(ctx, key);
  const [thing, value] = probes[key] ?? ['opacity', '0.5'];
  for (const {state, note} of spellings(states)) {
    const row = {source: 'property', on: key, state, thing, value};
    const saved = await savedPath(row);
    const checked = saved.loaderState != null
      ? oracleCheck(oracle, {thing, value, on: key, state: saved.loaderState})
      : null;
    const typed = oracleCheck(oracle, {thing, value, on: key, state});
    const entry = {part: key, state, note, probe: [thing, value], saved: {...saved}};
    if (checked) entry.check = checked.accepted ? {a: 1, c: checked.setting.state ?? null}
      : {a: 0, m: text(checked.message), code: checked.code, suggestions: pack(checked.suggestions)};
    entry.typed = typed.accepted ? {a: 1, c: typed.setting.state ?? null}
      : {a: 0, m: text(typed.message), code: typed.code, suggestions: pack(typed.suggestions)};
    cases.push(entry);
  }
}
fs.writeFileSync(settingsFile, pristine);

const refused = cases.filter(entry => entry.saved.refused).length;
const artifact = {
  meta: {
    schema: 'oracle-e2e-states-v1',
    oracle: oracleVersion,
    commit: oracleCommit,
    generator: 'scripts/theme-editor-oracle-e2e-states.mjs',
    parts: targets.length,
    cases: cases.length,
    savedAccepted: cases.length - refused,
    savedRefused: refused,
    semantics: {
      saved: 'The row as saved in a settings file, read and judged by the fixed editor end to end: loaderState after loadTheme/readEntryWords, readState after readSavedStates, notes from entryNotes, why from storedProblems, refusal from the real show command (first line without "Nothing was changed.", code, suggestions); an accepted row carries shape: the compileTheme write (base neutral) as h shapeDigest and t the parts written (indexes into parts).',
      encoding: 'Every m, message, note, why and suggestion [name, reason] text is an index into strings.',
      check: 'checkSetting on the loader-read state: the set-time check of the saved row, which the Vue compile mirrors.',
      typed: 'checkSetting on the raw typed --state text (context: the CLI typed path, which reads separators in the raw flag text).',
    },
  },
  strings: [...strings.keys()],
  parts,
  cases,
};
fs.writeFileSync(out, `${JSON.stringify(artifact)}\n`);
console.log(`wrote ${path.relative(repositoryRoot, out)}: ${cases.length} cases over ${targets.length} parts (${cases.length - refused} accepted, ${refused} refused) in ${Date.now() - started}ms`);

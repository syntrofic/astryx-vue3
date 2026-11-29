// Copyright (c) Meta Platforms, Inc. and affiliates.
// Shared harness for the pinned Astryx 0.7.17 theme-editor oracle generators
// (scripts/theme-editor-oracle-*.mjs) and their replay tests. The local half
// (compile one or more settings rows through the Vue settings compiler) has
// no oracle dependency; the oracle half loads the fixed CLI lazily, so a test
// that replays a committed artifact never needs the reference packages.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {compileEditorSettings, readEditorSettingsAsMeant} from './theme-editor-settings.mjs';

export const repositoryRoot = fileURLToPath(new URL('../', import.meta.url));
export const oracleVersion = '@astryxdesign/cli 0.7.17';
export const oracleCommit = '0b48882df9c0bf8e49c8f7306737b6972c8dcd15';

/** The oracle's first line: one line, without the trailing "Nothing was changed." */
export function oracleFirstLine(message) {
  return String(message ?? '').split('\n')[0].replace(/ Nothing was changed\.?$/, '');
}

/** The local compile's first line, without the settings-file/row prefix. */
export function localFirstLine(message) {
  return String(message ?? '').split('\n')[0]
    .replace(/^themes\/[^/]+\/[^/]+\.settings\.json: settings\[\d+\]:? /, '')
    .replace(/ Nothing was changed\.?$/, '');
}

const localSlug = 'probe';

/** Compile settings rows through the Vue settings compiler (no base theme). */
export function localCompileRows(rows, {mode = 'both', tokenDefaults = {}, fail, typedInput = false} = {}) {
  return compileEditorSettings({
    slug: localSlug,
    binding: `${localSlug}Theme`,
    folder: path.join(os.tmpdir(), localSlug),
    settings: {like: 'none', mode, settings: rows},
    needsSource: false,
    tokenDefaults,
    baseTokens: {light: {}, dark: {}, components: {}},
    baseRawTokens: {},
    paletteInput: {},
    analyzeDeclarationValue: () => ({}),
    fail: fail ?? (message => new Error(message)),
    // Rows are stored settings unless the caller explicitly says they are
    // typed oracle probes. That keeps the harness default on the production
    // loader boundary; typed artifacts opt in to raw --state preservation.
    typedInput,
  });
}

/** The components object a local compile writes, in this realm. */
export function localComponents(result) {
  const source = [...result.files.values()][0];
  const body = source.slice(
    source.indexOf('defineTheme(') + 'defineTheme('.length,
    source.indexOf(');\nexport const colorModes'),
  );
  const theme = vm.runInNewContext(`(${body})`);
  return JSON.parse(JSON.stringify(theme.components ?? {}));
}

/** One local outcome: accepted with components/notes, or refused with its first line and error. */
export function localOutcome(rows, options = {}) {
  try {
    const result = localCompileRows(Array.isArray(rows) ? rows : [rows], options);
    return {accepted: true, components: localComponents(result), notes: result.compileNotes, canonical: result.canonicalSettings ?? null};
  } catch (error) {
    return {accepted: false, message: localFirstLine(error.message), error};
  }
}

export {readEditorSettingsAsMeant};

function referencePackage(name) {
  return fs.realpathSync(path.join(repositoryRoot, '.reference/node_modules', ...name.split('/')));
}

/**
 * A throwaway project the fixed CLI can read: Core, the built-in bases and
 * the peers linked from the pinned reference install.
 */
export function makeOracleProject({bases = ['neutral']} = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'astryx-oracle-'));
  fs.mkdirSync(path.join(dir, 'node_modules/@astryxdesign'), {recursive: true});
  for (const name of ['core', ...bases.map(base => `theme-${base}`)]) {
    fs.symlinkSync(referencePackage(`@astryxdesign/${name}`), path.join(dir, 'node_modules/@astryxdesign', name), 'junction');
  }
  for (const name of ['react', 'react-dom', '@stylexjs']) {
    fs.symlinkSync(path.join(repositoryRoot, '.reference/node_modules', name), path.join(dir, 'node_modules', name), 'junction');
  }
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({
    name: 'astryx-oracle-probe', private: true, type: 'module', dependencies: {'@astryxdesign/core': '0.7.17'},
  }, null, 2));
  fs.mkdirSync(path.join(dir, 'themes'), {recursive: true});
  return dir;
}

/**
 * The fixed CLI's theme-edit modules. _check.mjs is imported first: the
 * typed-reading registrations it makes at module scope are what every other
 * reader relies on.
 */
export async function loadOracleModules() {
  const cli = referencePackage('@astryxdesign/cli');
  const api = path.join(cli, 'api/theme-edit');
  const version = JSON.parse(fs.readFileSync(path.join(cli, 'package.json'), 'utf8')).version;
  if (version !== '0.7.17') throw new Error(`Expected @astryxdesign/cli 0.7.17, found ${version}`);
  const check = await import(path.join(api, '_check.mjs'));
  const [context, settings, project, tables, vet, edit] = await Promise.all([
    import(path.join(api, '_context.mjs')),
    import(path.join(api, '_settings.mjs')),
    import(path.join(api, '_project.mjs')),
    import(path.join(api, '_tables.mjs')),
    import(path.join(api, '_vet.mjs')),
    import(path.join(api, '_edit.mjs')),
  ]);
  return {cli, api, check, context, settings, project, tables, vet, edit};
}

/** An oracle context (and resolved neutral base) over a fresh probe project. */
export async function loadOracle({base = 'neutral'} = {}) {
  const modules = await loadOracleModules();
  const cwd = makeOracleProject({bases: base && base !== 'none' ? [base] : []});
  const ctx = await modules.context.context(cwd);
  // base 'none' is the fixed editor's build on no theme: Core's defaults.
  const resolved = base ? await modules.project.baseResolved(ctx.project, base === 'none' ? undefined : base) : null;
  if (resolved) ctx.base = resolved;
  return {...modules, cwd, ctx, base: resolved};
}

/** Run checkSetting; the setting it saves, or the refusal with its metadata. */
export function oracleCheck(oracle, {thing, value, on, when, state, mode, only}, data = {name: 'probe', like: 'neutral', mode: 'both', settings: []}) {
  try {
    const flags = {};
    for (const [key, flag] of Object.entries({on, when, state, mode, only})) if (flag != null) flags[key] = flag;
    const saved = oracle.check.checkSetting(oracle.ctx, 'probe', structuredClone(data), thing, value, flags);
    return {accepted: true, setting: saved};
  } catch (error) {
    if (!error || error.name !== 'AstryxError') throw error;
    return {
      accepted: false,
      message: oracleFirstLine(error.message),
      code: error.code,
      suggestions: (error.suggestions ?? []).map(({name, reason}) => ({name, reason})),
      error,
    };
  }
}

// ---------------------------------------------------------------------------
// Compact suggestion encoding for committed refusal artifacts. A suggestion
// is [reason, payload]: reason 0 is "do this instead", 1 "did you mean",
// otherwise the reason text. A payload object is a `set` line that is the
// probed row with those flags changed (null removes a flag); a string payload
// is the line itself, "~" abbreviating the editor command prefix.
export const editorCommandPrefix = 'astryx experimental theme editor ';
const reasonCodes = ['do this instead', 'did you mean'];

function quoteEditorArgument(value) {
  const text = String(value);
  if (/^[A-Za-z0-9@/._-]+$/u.test(text)) return text;
  return `'${text.replace(/'/gu, `'\\''`)}'`;
}

/** The fixed setLine() for a probed row with flags changed. */
export function probeSetLine(slug, row, flags = {}) {
  const s = {on: row.on, when: row.when, state: row.state, mode: row.mode, only: row.only};
  for (const [key, value] of Object.entries(flags)) s[key] = value ?? undefined;
  return `${editorCommandPrefix}set ${slug} ${quoteEditorArgument(row.thing)}${row.value ? ` ${quoteEditorArgument(row.value)}` : ''}` +
    `${s.on ? ` --on ${s.on}` : ''}${s.when ? ` --when ${s.when}` : ''}${s.state ? ` --state ${s.state}` : ''}` +
    `${s.mode ? ` --mode ${s.mode}` : ''}${s.only ? ' --only' : ''}`;
}

/** Decode one committed suggestion for a slug and the probed row. */
export function decodeSuggestion([reason, payload], slug, row) {
  const name = typeof payload === 'string'
    ? (payload.startsWith('~') ? editorCommandPrefix + payload.slice(1) : payload)
    : probeSetLine(slug, row, payload);
  return {name, reason: typeof reason === 'number' ? reasonCodes[reason] : reason};
}

/** Encode one oracle suggestion; `parse` reads a set line ({thing, value, flags}) or null. */
export function encodeSuggestion({name, reason}, slug, row, parse) {
  const code = reasonCodes.indexOf(reason);
  const encodedReason = code >= 0 ? code : reason;
  const line = parse(name);
  if (line && line.thing === row.thing && line.value === (row.value ?? '')) {
    const diff = {};
    for (const key of ['on', 'when', 'state', 'mode', 'only']) {
      const typed = key === 'only' ? (line.flags.only ? true : undefined) : line.flags[key];
      if ((typed ?? null) !== (row[key] ?? null)) diff[key] = typed ?? null;
    }
    if (probeSetLine(slug, row, diff) === name) return [encodedReason, diff];
  }
  return [encodedReason, name.startsWith(editorCommandPrefix) ? `~${name.slice(editorCommandPrefix.length)}` : name];
}

// A committed refusal first line: 0 is the painted-together refusal of the
// probed state on the probed part; a string is the line with "§" for the
// part's name.
export function encodeRefusalLine(message, on, state) {
  if (message === `Core never paints ${on} ${String(state).split('+').join(' and ')} at once, so a change there would match nothing. Name one state at a time.`) return 0;
  return message.split(on).join('§');
}

export function decodeRefusalLine(line, on, state) {
  if (line === 0) return `Core never paints ${on} ${String(state).split('+').join(' and ')} at once, so a change there would match nothing. Name one state at a time.`;
  return line.split('§').join(on);
}

/**
 * A components write shape as compared with the fixed build: empty blocks
 * (the fixed build leaves `{':hover': {}}` beside a mode write) are pruned,
 * parts are in name order (each part is its own rule set), and every block
 * keeps its own key order (rules of one weight win by order).
 */
export function normalizeShape(components) {
  const prune = value => {
    if (!value || typeof value !== 'object') return value;
    const kept = {};
    for (const [key, inner] of Object.entries(value)) {
      const pruned = prune(inner);
      if (pruned && typeof pruned === 'object' && !Object.keys(pruned).length) continue;
      kept[key] = pruned;
    }
    return kept;
  };
  const pruned = prune(components ?? {});
  return Object.fromEntries(Object.keys(pruned).sort().map(part => [part, pruned[part]]));
}

/** A short digest of a normalized write shape. */
export function shapeDigest(components) {
  return createHash('sha1').update(JSON.stringify(normalizeShape(components))).digest('hex').slice(0, 16);
}

/**
 * Replay the state × when × mode artifact through the Vue compile: every
 * case that differs, by id and kind (verdict, message, fan-out targets or
 * write shape), and the count of matching cases.
 */
export function compareStateWhenMode(artifact) {
  const mismatches = [];
  let matching = 0;
  for (const record of artifact.records) {
    const [thing, value] = record.probe;
    for (const [when, state, mode, only, expected] of record.cases) {
      const id = [record.f, record.on, thing, when ?? '', state ?? '', mode ?? '', only ? 'only' : ''].join('|');
      const row = {source: 'property', on: record.on, thing, value,
        ...(when != null ? {when} : {}), ...(state != null ? {state} : {}), ...(mode != null ? {mode} : {}), ...(only ? {only: true} : {})};
      const local = localOutcome(row, {typedInput: true});
      if (local.accepted !== Boolean(expected.a)) {
        mismatches.push({id, kind: expected.a ? 'verdict:oracle-accepts' : 'verdict:oracle-refuses'});
      } else if (!expected.a) {
        const line = artifact.messages[expected.m].split('§').join(record.on);
        if (local.message !== line) mismatches.push({id, kind: 'message'});
        else matching++;
      } else if (shapeDigest(local.components) !== expected.h) {
        const targets = Object.keys(normalizeShape(local.components)).join(',');
        mismatches.push({id, kind: targets === expected.t.map(index => artifact.parts[index]).join(',') ? 'shape' : 'fan-out'});
      } else {
        matching++;
      }
    }
  }
  return {matching, mismatches};
}

/** Mismatches grouped by kind, each list sorted: the committed ledger form. */
export function ledgerOf(mismatches) {
  const out = {};
  for (const {id, kind} of mismatches) (out[kind] ??= []).push(id);
  for (const ids of Object.values(out)) ids.sort();
  return Object.fromEntries(Object.keys(out).sort().map(kind => [kind, out[kind]]));
}

/**
 * Replay the property census artifact through the Vue compile (one row per
 * part and property, at rest, with the generator's sample value): every case
 * that differs, by id and kind, and the count of matching cases.
 */
export function comparePropertyCensus(artifact, valueOf) {
  const mismatches = [];
  let matching = 0;
  for (const record of artifact.records) {
    for (const [thing, expected] of Object.entries(record.cases)) {
      const id = `${record.on}|${thing}`;
      const local = localOutcome({source: 'property', on: record.on, thing, value: valueOf(thing)}, {typedInput: true});
      if (local.accepted !== Boolean(expected.a)) {
        mismatches.push({id, kind: expected.a ? 'verdict:oracle-accepts' : 'verdict:oracle-refuses'});
      } else if (!expected.a) {
        if (local.message !== artifact.messages[expected.m].split('§').join(record.on)) mismatches.push({id, kind: 'message'});
        else matching++;
      } else if (shapeDigest(local.components) !== expected.h) {
        const targets = Object.keys(normalizeShape(local.components)).join(',');
        mismatches.push({id, kind: targets === expected.t.map(index => artifact.parts[index]).join(',') ? 'shape' : 'fan-out'});
      } else {
        matching++;
      }
    }
  }
  return {matching, mismatches};
}

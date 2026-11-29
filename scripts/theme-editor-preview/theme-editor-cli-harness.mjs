// Copyright (c) Meta Platforms, Inc. and affiliates.
// Runs `syntrofic theme editor` in a Vue app and the pinned Astryx 0.7.17
// `astryx experimental theme editor` in a React app beside it, and reads
// both outputs the same way: the oracle's through the documented
// substitutions (oracleToSyntrofic), the local one as it is.
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {oracleToSyntrofic} from '../theme-editor-command.mjs';

export const repo = fileURLToPath(new URL('../..', import.meta.url));
const reference = path.join(repo, '.reference/node_modules');
const cliDir = () => fs.realpathSync(path.join(reference, '@astryxdesign/cli'));
export const BASES = ['neutral', 'butter', 'chocolate', 'gothic', 'matcha', 'stone', 'y2k'];

/** Whether the pinned CLI is installed for oracle runs. */
export const oracleAvailable = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(cliDir(), 'package.json'), 'utf8')).version === '0.7.17';
  } catch {
    return false;
  }
})();

/** A React app the fixed CLI reads: Core, every built-in base and the peers linked from the pin. */
export function oracleProject(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'astryx-cli-oracle-'));
  t?.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  fs.mkdirSync(path.join(dir, 'node_modules/@astryxdesign'), {recursive: true});
  for (const name of ['core', ...BASES.map(b => `theme-${b}`)]) {
    fs.symlinkSync(fs.realpathSync(path.join(reference, '@astryxdesign', name)), path.join(dir, 'node_modules/@astryxdesign', name), 'dir');
  }
  for (const name of ['react', 'react-dom', '@stylexjs']) fs.symlinkSync(path.join(reference, name), path.join(dir, 'node_modules', name), 'dir');
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({
    name: 'astryx-cli-oracle', private: true, type: 'module', dependencies: {'@astryxdesign/core': '0.7.17', react: '19.3.1', 'react-dom': '19.3.1'},
  }, null, 2));
  fs.mkdirSync(path.join(dir, 'src'));
  return dir;
}

/** A Vue app the Syntrofic editor reads: Core and Vue linked from the workspace. */
export function vueProject(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'syntrofic-cli-'));
  t?.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  fs.mkdirSync(path.join(dir, 'node_modules/@syntrofic'), {recursive: true});
  fs.symlinkSync(path.join(repo, 'packages/core'), path.join(dir, 'node_modules/@syntrofic/core'), 'dir');
  fs.symlinkSync(fs.realpathSync(path.join(repo, 'node_modules/vue')), path.join(dir, 'node_modules/vue'), 'dir');
  fs.mkdirSync(path.join(dir, 'src'));
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({
    name: 'syntrofic-cli-probe', private: true, type: 'module', dependencies: {'@syntrofic/core': 'link:', vue: 'link:'},
  }, null, 2));
  return dir;
}

function run(command, cwd, env) {
  return new Promise(resolve => {
    const child = spawn(process.execPath, command, {cwd, env: {...process.env, ...env}, stdio: ['ignore', 'pipe', 'pipe']});
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', c => {
      stdout += c;
    });
    child.stderr.on('data', c => {
      stderr += c;
    });
    child.on('close', status => resolve({status, stdout, stderr}));
  });
}

const parsed = text => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

/** Every string in a JSON value read through the substitutions. */
const substituted = value => (typeof value === 'string' ? oracleToSyntrofic(value)
  : Array.isArray(value) ? value.map(substituted)
    : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, substituted(v)])) : value);

/** The fixed CLI's run, read through the substitutions (in JSON, string by string). */
export async function runOracle(cwd, args, env = {}) {
  const r = await run([path.join(cliDir(), 'clients/cli/bin/astryx.mjs'), 'experimental', 'theme', 'editor', ...args], cwd, env);
  const json = parsed(r.stdout);
  return {status: r.status, stdout: oracleToSyntrofic(r.stdout), stderr: oracleToSyntrofic(r.stderr), json: json && substituted(json)};
}

/** The Syntrofic editor's run. */
export async function runLocal(cwd, args, env = {}) {
  const r = await run([path.join(repo, 'scripts/syntrofic.mjs'), 'theme', 'editor', ...args], cwd, env);
  return {...r, json: parsed(r.stdout)};
}

/** Both runs of one case, side by side. */
export async function both(oracleCwd, localCwd, args, env = {}) {
  const [oracle, local] = await Promise.all([runOracle(oracleCwd, args, env), runLocal(localCwd, args, env)]);
  return {oracle, local};
}

/** A refusal envelope as compared: its message, code and suggestions. */
export const refusal = json => json && {error: json.error, code: json.code, suggestions: json.suggestions ?? []};

/** The text of a refusal as compared: every line, as printed on stderr. */
export const errorText = r => r.stderr.trimEnd();

/** A file in a project, or null. */
export const read = (cwd, file) => {
  try {
    return fs.readFileSync(path.join(cwd, file), 'utf8');
  } catch {
    return null;
  }
};

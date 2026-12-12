import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import test from 'node:test';
import {run} from '../src/cli.mjs';
import {buildCatalog} from '../../../scripts/build-cli-catalog.mjs';

const catalog = buildCatalog();
const coreVersion = catalog.packages.core.version;

function fixture(t, {version = coreVersion} = {}) {
  const directory = mkdtempSync(join(tmpdir(), 'syntrofic-cli-'));
  t.after(() => rmSync(directory, {recursive: true, force: true}));
  function write(name, text) {
    const file = join(directory, name);
    mkdirSync(dirname(file), {recursive: true});
    writeFileSync(file, text);
  }
  write('package.json', JSON.stringify({
    name: 'consumer', packageManager: 'pnpm@11.28.5',
    dependencies: {'@syntrofic/core': version, vue: '3.5.0'},
  }));
  write('node_modules/vue/package.json', JSON.stringify({name: 'vue', version: '3.5.0'}));
  write('node_modules/@syntrofic/core/package.json', JSON.stringify({
    name: '@syntrofic/core', version, exports: {'./docs.mjs': './docs.mjs'},
  }));
  write('node_modules/@syntrofic/core/docs.mjs', "throw new Error('project modules must not be executed');");
  async function invoke(...args) {
    const stdout = [];
    const stderr = [];
    const status = await run([...args, '--json'], {
      cwd: directory, loadCatalog: () => catalog, stdout: value => stdout.push(value), stderr: value => stderr.push(value),
    });
    assert.deepEqual(stderr, []);
    return {status, ...JSON.parse(stdout.join('\n'))};
  }
  return {directory, write, read: name => readFileSync(join(directory, name), 'utf8'), invoke};
}

test('init installs project guidance once and preserves existing instructions', async t => {
  const {write, read, invoke} = fixture(t);
  write('AGENTS.md', '# App rules\r\n\r\nKeep project conventions.\r\n');
  write('CLAUDE.md', '# Claude notes\n');
  write('GEMINI.md', '# Gemini notes\n');
  const missing = await invoke('doctor');
  assert.equal(missing.status, 1);
  assert.equal(missing.data.checks.find(check => check.id === 'agent-docs').status, 'fail');

  const init = await invoke('init');
  assert.equal(init.status, 0);
  assert.deepEqual(init.data.files.map(change => change.name), ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md']);
  const text = read('AGENTS.md');
  assert.ok(text.startsWith('# App rules\r\n\r\nKeep project conventions.\r\n'));
  assert.match(text, /pnpm exec syntrofic component <Name>/);
  assert.equal(text.replaceAll('\r\n', '').includes('\n'), false);
  assert.match(read('CLAUDE.md'), /^# Claude notes\n\n<!-- SYNTROFIC:START -->/);
  assert.match(read('GEMINI.md'), /@\.\/AGENTS\.md/);

  const rerun = await invoke('init');
  assert.equal(rerun.data.status, 'current');
  assert.deepEqual(rerun.data.files, []);
  assert.equal(read('AGENTS.md'), text);
  assert.equal((await invoke('doctor')).status, 0);
});

test('skills are remembered and upgrades report then repair stale guidance', async t => {
  const {write, read, invoke} = fixture(t);
  write('AGENTS.md', '# App rules\n\nKeep these instructions.\n');
  await invoke('init');
  assert.equal((await invoke('init', '--to', 'skills')).data.place, 'skills');
  assert.doesNotMatch(read('AGENTS.md'), /SYNTROFIC:START/);
  assert.match(read('AGENTS.md'), /Keep these instructions/);
  const path = '.agents/skills/syntrofic-project/SKILL.md';
  const original = read(path);
  assert.match(original, /^---\nname: syntrofic-project\n/);
  assert.equal(read('.claude/skills/syntrofic-project/SKILL.md'), original);
  assert.equal((await invoke('init')).data.place, 'skills');

  const stale = original.replace('Before editing UI', 'Previous guidance');
  write(path, stale);
  assert.equal((await invoke('doctor')).status, 1);
  const preview = await invoke('upgrade', '--from', '0.7.16');
  assert.equal(preview.data.applied, false);
  assert.equal(preview.data.status, 'stale');
  assert.equal(read(path), stale);
  assert.equal((await invoke('upgrade', '--apply')).status, 0);
  assert.equal(read(path), original);
  assert.equal((await invoke('doctor')).status, 0);

  assert.equal((await invoke('init', '--to', 'agents-md')).data.place, 'agents-md');
  assert.throws(() => read(path), {code: 'ENOENT'});
  assert.throws(() => read('.claude/skills/syntrofic-project/SKILL.md'), {code: 'ENOENT'});
});

test('malformed or unowned guidance is never overwritten', async t => {
  const {write, read, invoke, directory} = fixture(t);
  const invalid = '<!-- SYNTROFIC:START -->\n';
  write('CLAUDE.md', invalid);
  assert.equal((await invoke('init')).status, 1);
  assert.equal(read('CLAUDE.md'), invalid);
  assert.throws(() => read('AGENTS.md'), {code: 'ENOENT'});
  write('CLAUDE.md', '# Notes\n');
  const path = '.agents/skills/syntrofic-project/SKILL.md';
  write(path, '# Hand-written Skill\n');
  assert.equal((await invoke('init', '--to', 'skills')).status, 1);
  assert.equal(read(path), '# Hand-written Skill\n');

  symlinkSync(join(directory, 'CLAUDE.md'), join(directory, 'AGENTS.md'));
  assert.equal((await invoke('init')).status, 1);
  assert.equal(read('CLAUDE.md'), '# Notes\n');
});

test('catalog answers with Vue APIs, recommendations, tokens and source templates', async t => {
  const {invoke} = fixture(t);
  const {data: button} = await invoke('component', 'Button');
  assert.equal(button.imports[0], '@syntrofic/core/Button');
  assert.ok(button.props.some(prop => prop.name === 'label' && prop.required));
  assert.ok(button.slots.some(slot => slot.name === 'icon'));
  assert.match(button.examples[0], /<script setup lang="ts">/);
  const {data: matches} = await invoke('search', 'button');
  assert.equal(matches[0].name, 'Button');
  assert.equal((await invoke('hook', 'useTheme')).status, 0);
  assert.ok((await invoke('docs', 'tokens')).data['--color-text-primary']);
  const {data: template} = await invoke('template', 'login-card');
  assert.equal(template.file, 'login-card/LoginCardTemplate.vue');
  assert.match(template.source, /@syntrofic\/core/);
  assert.match(template.source, /<template>/);
  assert.equal((await invoke('template', 'missing')).status, 1);
});

test('a mismatched installed Core version fails without modifying the project', async t => {
  const {invoke, read} = fixture(t, {version: '99.0.0'});
  assert.equal((await invoke('component', 'Button')).status, 1);
  assert.equal((await invoke('init')).status, 1);
  assert.equal((await invoke('doctor')).data.checks.find(check => check.id === 'version-core').status, 'fail');
  assert.throws(() => read('AGENTS.md'), {code: 'ENOENT'});
});

test('GitHub release guidance uses the vendored CLI and recognizes linked themes', async t => {
  const {write, read, invoke} = fixture(t);
  write('vendor/astryx-vue3/cli/bin/syntrofic.mjs', '');
  write('node_modules/@syntrofic/theme-neutral/package.json', JSON.stringify({name: '@syntrofic/theme-neutral', version: coreVersion}));
  assert.equal((await invoke('init')).status, 0);
  assert.match(read('AGENTS.md'), /node vendor\/astryx-vue3\/cli\/bin\/syntrofic\.mjs doctor/);
  const {data: {checks}} = await invoke('doctor');
  assert.equal(checks.find(check => check.id === 'theme').status, 'ok');
  const {data: {text}} = await invoke('docs', 'getting-started');
  assert.match(text, /github\.com\/syntrofic\/astryx-vue3\/releases/);
  assert.match(text, /node vendor\/astryx-vue3\/link\.mjs/);
  write('node_modules/vue/package.json', JSON.stringify({name: 'vue', version: '3.4.0'}));
  assert.equal((await invoke('doctor')).status, 1);
});

import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {buildSwizzleCatalog} from '../../../scripts/swizzle/build-catalog.mjs';
import {listVueSwizzleTargets} from '../../../scripts/swizzle/registry.mjs';
import {planVueSwizzle} from '../../../scripts/swizzle/module-graph.mjs';
import {run} from '../src/cli.mjs';
import {releaseSwizzleSource} from '../src/swizzle.mjs';

const workspace = fileURLToPath(new URL('../../../', import.meta.url));
const targets = listVueSwizzleTargets(workspace);

test('built JS exports still expose all source families to the CLI and proof runner', () => {
  for (const [name, minimum] of Object.entries({core: 113, lab: 61, charts: 6, richtext: 4, vega: 1})) {
    const names = targets.filter(item => item.packageName === `@syntrofic/${name}`).map(item => item.component);
    assert.ok(names.length >= minimum, `Missing ${name} targets`);
    assert.equal(new Set(names).size, names.length);
  }
  assert.match(targets.find(item => item.component === 'CodeBlock').source, /CodeBlock[/\\]index\.ts$/);
});

test('the old Lab aliases copy the promoted Core implementation', () => {
  const cache = new Map();
  for (const component of ['CommentPin', 'SelectableCardGroup', 'TransferList']) {
    const family = targets.filter(item => item.component === component);
    const core = family.find(item => item.packageName === '@syntrofic/core');
    const legacy = family.find(item => item.packageName === '@syntrofic/lab');
    assert.equal(legacy.sourcePackageName, core.packageName);
    assert.equal(legacy.source, core.source);
    const files = planVueSwizzle(workspace, legacy, cache).files;
    assert.ok(files.has(`src/components/${component}/${component}.vue`));
    assert.deepEqual(files, planVueSwizzle(workspace, core, cache).files);
  }
});

test('offline swizzle reproduces workspace bytes, checks source integrity and protects existing files', async t => {
  const cwd = mkdtempSync(join(tmpdir(), 'syntrofic-cli-swizzle-'));
  t.after(() => rmSync(cwd, {recursive: true, force: true}));
  const target = targets.find(item => item.component === 'CodeBlock');
  const expected = planVueSwizzle(workspace, target);
  const catalog = JSON.parse(JSON.stringify(buildSwizzleCatalog(workspace, [target])));
  const loadSwizzle = () => releaseSwizzleSource(catalog);
  const invoke = async (...args) => {
    let result;
    const status = await run(['swizzle', ...args, '--json'], {cwd, loadSwizzle, stdout: text => { result = JSON.parse(text); }});
    return {status, ...result};
  };
  assert.deepEqual((await invoke('--list')).data, ['CodeBlock']);
  assert.deepEqual((await invoke('--list', '--package', '@astryxdesign/core')).data, ['CodeBlock']);
  const plan = await invoke('CodeBlock', '--output', 'local', '--plan');
  assert.equal(plan.status, 0);
  assert.equal(plan.data.filesCopied, 0);
  assert.equal(existsSync(join(cwd, 'local')), false);
  const copied = await invoke('CodeBlock', '-o', 'local');
  assert.equal(copied.status, 0);
  assert.equal(copied.data.filesCopied, expected.files.size);
  const folder = join(cwd, 'local', 'CodeBlock');
  for (const [name, bytes] of expected.files) assert.deepEqual(readFileSync(join(folder, name)), bytes);
  const entry = join(folder, 'index.ts');
  writeFileSync(entry, 'local edit');
  assert.equal((await invoke('CodeBlock', '-o', 'local')).status, 1);
  assert.equal(readFileSync(entry, 'utf8'), 'local edit');
  assert.equal((await invoke('CodeBlock', '-o', 'local', '--overwrite')).data.filesCopied, 1);
  assert.deepEqual(readFileSync(entry), expected.files.get('index.ts'));
  assert.equal((await invoke('CodeBlock', '-o', '..')).status, 1);
  symlinkSync(folder, join(cwd, 'link'), 'junction');
  assert.equal((await invoke('CodeBlock', '-o', 'link')).status, 1);
  catalog.sources[0].hash = 'invalid';
  assert.match((await invoke('CodeBlock')).error, /differs from the GitHub release/);
  assert.equal(existsSync(join(cwd, 'components')), false);
});

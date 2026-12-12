#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Accessibility-tree parity comparison: the automatable screen-reader proxy.
 *
 * For each shared case the script mounts the Vue storybook fixture (through
 * the acceptance harness plugin) and the upstream React oracle renderer (the
 * pinned @astryxdesign/core dist served through a dedicated Vite
 * server), drives both into an equivalent state with the same interaction
 * script, captures the Chromium accessibility tree through the CDP
 * Accessibility domain, normalizes volatile ids and re-parents structural
 * noise, then diffs the role/name/state structure recursively.
 *
 * .reference/node_modules contains the upstream package as a built
 * ESM dist together with react/react-dom 19, so the upstream components run
 * client-side in a real browser through Vite. That is a stronger oracle than
 * static structural expectations: the comparison covers the actual upstream
 * accessible exposure, including state ARIA computed by upstream behavior.
 *
 * Chromium-only: Playwright 1.65 removed page.accessibility and only Chromium
 * exposes an accessibility-tree protocol domain. The comparison axis here is
 * engine-independent (Vue vs React semantics), so one engine suffices.
 *
 * Usage: node scripts/parity/a11y-tree-compare.mjs [--output <dir>] [--case <ids>] [--list]
 */

import {mkdir, writeFile, copyFile, symlink, readFile} from 'node:fs/promises';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from 'vite';
import {acceptanceFixturePlugin, storyModuleName} from './acceptance-fixture-plugin.mjs';
import {a11yCases} from './a11y-cases.mjs';

const workspace = resolve(fileURLToPath(new URL('.', import.meta.url)), '../..');
const playground = resolve(workspace, 'apps/playground');
const referenceNodeModules = resolve(workspace, '.reference/node_modules');
const defaultOutput = resolve(workspace, 'test-results/cross-engine');

function parseArgs(argv) {
  const options = {output: defaultOutput, filters: [], list: false};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--output') options.output = resolve(argv[++index] ?? '');
    else if (arg === '--case') options.filters.push(...(argv[++index] ?? '').split(',').map(item => item.trim()).filter(Boolean));
    else if (arg === '--list') options.list = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return options;
}

// ---------------------------------------------------------------------------
// Oracle server: upstream React components through Vite
// ---------------------------------------------------------------------------

async function bootOracleServer() {
  const oracleRoot = mkdtempSync(join(tmpdir(), 'syntrofic-a11y-oracle-'));
  await symlink(referenceNodeModules, join(oracleRoot, 'node_modules'), 'dir');
  await copyFile(resolve(workspace, 'scripts/parity/a11y-oracle-cases.jsx'), join(oracleRoot, 'cases.jsx'));
  await copyFile(resolve(referenceNodeModules, '@astryxdesign/core/dist/astryx.css'), join(oracleRoot, 'astryx.css'));
  try {
    await copyFile(resolve(referenceNodeModules, '@astryxdesign/core/src/reset.css'), join(oracleRoot, 'reset.css'));
  } catch {
    // reset.css is cosmetic for tree capture; tolerate absence.
  }
  await writeFile(join(oracleRoot, 'main.jsx'), `
import React from 'react';
import {createRoot} from 'react-dom/client';
import {oracleCases} from '/cases.jsx';

const params = new URLSearchParams(window.location.search);
const caseId = params.get('case');
const Case = oracleCases[caseId];
if (!Case) {
  document.body.innerHTML = '<p data-oracle-error>unknown case ' + caseId + '</p>';
  throw new Error('unknown oracle case ' + caseId);
}
const root = createRoot(document.getElementById('app'));
root.render(React.createElement(Case));
window.__rendered = true;
`);
  await writeFile(join(oracleRoot, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><link rel="stylesheet" href="/reset.css"><link rel="stylesheet" href="/astryx.css"><title>a11y oracle</title></head><body><div id="app"></div><script type="module" src="/main.jsx"></script></body></html>`);
  const server = await createServer({
    root: oracleRoot,
    mode: 'development',
    logLevel: 'error',
    // React/ReactDOM ship as CJS: the oracle server must pre-bundle them into
    // ESM for browser consumption (the Vue playground harness disables this,
    // but its dependencies are all ESM already).
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime'],
    },
    server: {host: '127.0.0.1', port: 0, strictPort: false},
  });
  await server.listen();
  const address = server.httpServer?.address();
  if (!address || typeof address === 'string') throw new Error('oracle Vite server did not expose a TCP address');
  return {server, origin: `http://127.0.0.1:${address.port}`};
}

async function bootVueServer(fixturePlugin) {
  const server = await createServer({
    root: playground,
    configFile: resolve(playground, 'vite.config.ts'),
    mode: 'development',
    logLevel: 'error',
    plugins: [fixturePlugin],
    optimizeDeps: {noDiscovery: true, include: []},
    server: {host: '127.0.0.1', port: 0, strictPort: false},
  });
  await server.listen();
  const address = server.httpServer?.address();
  if (!address || typeof address === 'string') throw new Error('playground Vite server did not expose a TCP address');
  return {server, origin: `http://127.0.0.1:${address.port}`};
}

// ---------------------------------------------------------------------------
// Accessibility tree capture + normalization
// ---------------------------------------------------------------------------

// Roles that carry layout noise rather than semantics. Their children fold up
// into the nearest kept ancestor. `main` is pruned as page scaffolding: the
// Vue side mounts fixtures inside `<main id="storybook-root">` while the
// oracle uses a plain div — no compared component renders a main landmark.
const PRUNE_ROLES = new Set([
  'InlineTextBox', 'LineBreak', 'none', 'RootWebArea', 'scrollarea', 'main',
]);

// AX properties whose values are implementation-local id references. Presence
// is semantic; the id value is volatile, so normalize to true.
const IDREF_PROPS = new Set([
  'describedby', 'labelledby', 'owns', 'controls', 'activedescendant', 'errormessage', 'details', 'flowto',
]);

// AX properties compared verbatim when present on either side. Everything
// outside this list is intrinsic browser noise (focusable/editable reflect
// the same semantic contract, but they are compared too since both sides
// should expose them identically).
const DROP_PROPS = new Set([
  // layout/geometry noise the tree carries on some nodes
  'x', 'y', 'width', 'height', 'hidden', 'hiddenRoot',
]);

function normalizeAxTree(nodes) {
  const byId = new Map(nodes.map(node => [node.nodeId, node]));
  const isChild = new Set();
  for (const node of nodes) {
    for (const child of node.childIds ?? []) isChild.add(child);
  }
  const roots = nodes.filter(node => !isChild.has(node.nodeId));

  const keep = node => {
    if (node.ignored) return false;
    const role = node.role?.value ?? '';
    if (PRUNE_ROLES.has(role)) return false;
    if (role === 'generic') {
      const hasName = Boolean(node.name?.value);
      const meaningfulProps = (node.properties ?? []).filter(prop => !DROP_PROPS.has(prop.name) && prop.name !== 'focusable');
      return hasName || meaningfulProps.length > 0;
    }
    return true;
  };

  function normalizeProps(node) {
    const props = {};
    for (const prop of node.properties ?? []) {
      if (DROP_PROPS.has(prop.name)) continue;
      const raw = prop.value?.value;
      props[prop.name] = IDREF_PROPS.has(prop.name) ? (raw == null || raw === '' ? undefined : true) : raw;
      if (props[prop.name] === undefined) delete props[prop.name];
    }
    return props;
  }

  function build(node) {
    const role = node.role?.value ?? 'unknown';
    const item = {
      role,
      name: node.name?.value ?? '',
    };
    const props = normalizeProps(node);
    if (Object.keys(props).length) item.props = props;
    const value = node.value?.value;
    if (value !== undefined && value !== '') item.value = typeof value === 'string' && value.length > 120 ? `${value.slice(0, 120)}…` : value;
    const children = [];
    for (const childId of node.childIds ?? []) {
      const child = byId.get(childId);
      if (!child) continue;
      collect(child, children);
    }
    if (children.length) item.children = children;
    return item;
  }

  function collect(node, out) {
    if (keep(node)) {
      out.push(build(node));
      return;
    }
    // Fold pruned children upward.
    for (const childId of node.childIds ?? []) {
      const child = byId.get(childId);
      if (child) collect(child, out);
    }
  }

  const forest = [];
  for (const root of roots) collect(root, forest);
  return forest;
}

function diffTrees(vueNode, reactNode, path, diffs) {
  const here = `${path}/${vueNode?.role ?? reactNode?.role ?? '∅'}`;
  if (!vueNode || !reactNode) {
    diffs.push({
      path: here,
      kind: 'presence',
      vue: vueNode ? summarize(vueNode) : null,
      react: reactNode ? summarize(reactNode) : null,
    });
    return;
  }
  if (vueNode.role !== reactNode.role) {
    diffs.push({path: here, kind: 'role', vue: vueNode.role, react: reactNode.role});
  }
  if ((vueNode.name ?? '') !== (reactNode.name ?? '')) {
    diffs.push({path: here, kind: 'name', vue: vueNode.name ?? '', react: reactNode.name ?? ''});
  }
  const propKeys = [...new Set([...Object.keys(vueNode.props ?? {}), ...Object.keys(reactNode.props ?? {})])].sort();
  for (const key of propKeys) {
    const vueValue = vueNode.props?.[key];
    const reactValue = reactNode.props?.[key];
    if (JSON.stringify(vueValue) !== JSON.stringify(reactValue)) {
      diffs.push({path: here, kind: 'prop', prop: key, vue: vueValue ?? null, react: reactValue ?? null});
    }
  }
  if (JSON.stringify(vueNode.value ?? null) !== JSON.stringify(reactNode.value ?? null)) {
    diffs.push({path: here, kind: 'value', vue: vueNode.value ?? null, react: reactNode.value ?? null});
  }
  const vueChildren = vueNode.children ?? [];
  const reactChildren = reactNode.children ?? [];
  const count = Math.max(vueChildren.length, reactChildren.length);
  for (let index = 0; index < count; index += 1) {
    diffTrees(vueChildren[index] ?? null, reactChildren[index] ?? null, `${here}[${index}]`, diffs);
  }
}

function summarize(node) {
  if (!node) return null;
  return `${node.role}${node.name ? ` "${String(node.name).slice(0, 60)}"` : ''}`;
}

function countNodes(forest) {
  let count = 0;
  const walk = node => {
    count += 1;
    for (const child of node.children ?? []) walk(child);
  };
  for (const node of forest) walk(node);
  return count;
}

// ---------------------------------------------------------------------------
// Page driving
// ---------------------------------------------------------------------------

async function captureSide(browser, url, ready, interact, settle) {
  const context = await browser.newContext({viewport: {width: 1280, height: 800}});
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', message => {
    if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 400));
  });
  page.on('pageerror', error => pageErrors.push(String(error.message ?? error).slice(0, 400)));
  try {
    // The first local Vite navigation compiles the whole dependency graph.
    // Keep the actual fixture readiness and interaction deadlines separate.
    await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 120_000});
    await ready(page);
    await page.waitForTimeout(300);
    if (interact) {
      await interact(page);
      await page.waitForTimeout(settle ?? 400);
    }
    const client = await context.newCDPSession(page);
    const {nodes} = await client.send('Accessibility.getFullAXTree');
    const forest = normalizeAxTree(nodes);
    return {forest, consoleErrors, pageErrors, rawCount: nodes.length};
  } finally {
    await context.close().catch(() => {});
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log('Usage: node scripts/parity/a11y-tree-compare.mjs [--output <dir>] [--case <ids>] [--list]');
    return 0;
  }
  if (options.list) {
    for (const entry of a11yCases) console.log(`${entry.id}\t${entry.vue.component}/${entry.vue.fixture} vs react:${entry.react}`);
    return 0;
  }
  const selected = options.filters.length
    ? a11yCases.filter(entry => options.filters.some(filter => entry.id === filter || entry.id.includes(filter)))
    : a11yCases;
  if (!selected.length) throw new Error('no cases matched the filter');

  const {version} = JSON.parse(await readFile(
    resolve(referenceNodeModules, '@astryxdesign/core/package.json'), 'utf8',
  ));
  const fixturePlugin = acceptanceFixturePlugin();
  const [vueServer, oracleServer] = await Promise.all([
    bootVueServer(fixturePlugin).catch(error => ({error})),
    bootOracleServer().catch(error => ({error})),
  ]);
  if (vueServer.error) throw new Error(`vue playground boot failed: ${vueServer.error.message}`);
  if (oracleServer.error) throw new Error(`react oracle boot failed: ${oracleServer.error.message}`);

  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  const startedAt = new Date().toISOString();
  const results = [];

  try {
    for (const entry of selected) {
      const started = performance.now();
      const result = {
        id: entry.id,
        title: entry.title,
        vue: {component: entry.vue.component, fixture: entry.vue.fixture},
        react: entry.react,
        status: 'pass',
        diffs: [],
        errors: [],
      };
      try {
        const payload = {
          component: entry.vue.component,
          packageName: 'core',
          module: entry.vue.module ?? storyModuleName(entry.vue.component),
          fixture: entry.vue.fixture,
          query: entry.vue.query ?? {},
        };
        const vueUrl = `${vueServer.origin}${fixturePlugin.acceptanceUrl(payload)}`;
        const vueCapture = await captureSide(
          browser,
          vueUrl,
          async page => {
            await page.waitForFunction(expected => {
              const root = document.querySelector('#storybook-root[data-storybook-fixture]');
              return root?.getAttribute('data-storybook-fixture') === expected;
            }, entry.vue.fixture, {timeout: 12000});
          },
          entry.interact,
          entry.settle,
        );
        const reactUrl = `${oracleServer.origin}/?case=${encodeURIComponent(entry.react)}`;
        const reactCapture = await captureSide(
          browser,
          reactUrl,
          async page => {
            await page.waitForFunction(() => window.__rendered === true, undefined, {timeout: 20000});
          },
          entry.interact,
          entry.settle,
        );
        result.vueNodes = countNodes(vueCapture.forest);
        result.reactNodes = countNodes(reactCapture.forest);
        result.vueConsoleErrors = vueCapture.consoleErrors.slice(0, 5);
        result.reactConsoleErrors = reactCapture.consoleErrors.slice(0, 5);
        result.vuePageErrors = vueCapture.pageErrors.slice(0, 5);
        result.reactPageErrors = reactCapture.pageErrors.slice(0, 5);
        if (!result.vueNodes || !result.reactNodes) {
          throw new Error('An empty accessibility tree cannot establish parity.');
        }
        const diffs = [];
        const count = Math.max(vueCapture.forest.length, reactCapture.forest.length);
        for (let index = 0; index < count; index += 1) {
          diffTrees(vueCapture.forest[index] ?? null, reactCapture.forest[index] ?? null, `$[${index}]`, diffs);
        }
        result.diffs = diffs.slice(0, 120);
        result.diffCount = diffs.length;
        result.truncated = diffs.length > 120;
        if (diffs.length) result.status = 'diff';
        if (reactCapture.pageErrors.length) {
          result.errors.push(`react oracle page error: ${reactCapture.pageErrors[0]}`);
          result.status = 'error';
        }
        if (vueCapture.pageErrors.length) {
          result.errors.push(`vue page error: ${vueCapture.pageErrors[0]}`);
          result.status = 'error';
        }
        if (options.verbose || process.env.A11Y_TREE_DEBUG) {
          result.vueTree = vueCapture.forest;
          result.reactTree = reactCapture.forest;
        }
      } catch (error) {
        result.status = 'error';
        result.errors.push(String(error.message ?? error).slice(0, 600));
      }
      result.durationMs = Math.round(performance.now() - started);
      results.push(result);
      console.log(`${result.status === 'pass' ? 'PASS' : result.status === 'diff' ? 'DIFF' : 'ERR '} ${entry.id}: vue=${result.vueNodes ?? '—'} react=${result.reactNodes ?? '—'} nodes, diffs=${result.diffCount ?? '—'} (${result.durationMs}ms)`);
    }
  } finally {
    await browser.close().catch(() => {});
    await vueServer.server.close().catch(() => {});
    await oracleServer.server.close().catch(() => {});
  }

  const counts = {pass: 0, diff: 0, error: 0};
  for (const result of results) counts[result.status] += 1;
  await mkdir(options.output, {recursive: true});
  const jsonPath = resolve(options.output, 'a11y-tree-compare.json');
  const markdownPath = resolve(options.output, 'a11y-tree-compare.md');
  const report = {
    schema: 'syntrofic.a11y-tree-compare/v1',
    generatedAt: startedAt,
    status: counts.error ? 'error' : counts.diff ? 'diff' : 'pass',
    counts,
    method: {
      capture: 'Chromium CDP Accessibility.getFullAXTree (Playwright 1.65 removed page.accessibility; only Chromium exposes an accessibility-tree protocol)',
      oracle: `live upstream @astryxdesign/core ${version} dist rendered client-side through Vite with react/react-dom 19 from .reference/node_modules`,
      normalization: 'ignored nodes dropped; InlineTextBox/LineBreak/none/RootWebArea pruned with children folded up; unnamed generic containers pruned; id-reference properties (describedby/labelledby/controls/owns/activedescendant) normalized to presence booleans',
      comparison: 'recursive role/name/property/value comparison in document order',
    },
    artifacts: {json: jsonPath, markdown: markdownPath, directory: options.output},
    cases: results,
  };
  await writeFile(jsonPath, `${JSON.stringify(report, null, 2)}\n`);
  await writeFile(markdownPath, markdown(report));
  console.log(`a11y-tree-compare: ${report.status.toUpperCase()} pass=${counts.pass} diff=${counts.diff} error=${counts.error}`);
  console.log(`json: ${jsonPath}`);
  console.log(`summary: ${markdownPath}`);
  return counts.error ? 2 : counts.diff ? 1 : 0;
}

function markdown(report) {
  const lines = [
    '# Accessibility tree comparison — Vue vs upstream React oracle', '',
    `- Generated: ${report.generatedAt}`,
    `- Overall: **${report.status}** (pass=${report.counts.pass} diff=${report.counts.diff} error=${report.counts.error})`,
    `- Capture: ${report.method.capture}`,
    `- Oracle: ${report.method.oracle}`,
    `- Normalization: ${report.method.normalization}`, '',
    '| Case | Vue fixture | Status | Vue nodes | React nodes | Diffs |', '|---|---|---:|---:|---:|---:|',
  ];
  for (const entry of report.cases) {
    lines.push(`| ${entry.id} | ${entry.vue.component}/${entry.vue.fixture} | ${entry.status} | ${entry.vueNodes ?? '—'} | ${entry.reactNodes ?? '—'} | ${entry.diffCount ?? '—'} |`);
  }
  lines.push('', '## Differences', '');
  const notable = report.cases.filter(entry => entry.status !== 'pass');
  if (!notable.length) lines.push('None — every compared tree matched recursively.');
  for (const entry of notable) {
    lines.push(`### ${entry.id} — ${entry.status}`, '');
    for (const error of entry.errors ?? []) lines.push(`- Error: ${error}`);
    for (const diff of (entry.diffs ?? []).slice(0, 40)) {
      if (diff.kind === 'presence') lines.push(`- \`${diff.path}\` presence: vue=${diff.vue ?? '∅'} react=${diff.react ?? '∅'}`);
      else if (diff.kind === 'prop') lines.push(`- \`${diff.path}\` prop ${diff.prop}: vue=${JSON.stringify(diff.vue)} react=${JSON.stringify(diff.react)}`);
      else lines.push(`- \`${diff.path}\` ${diff.kind}: vue=${JSON.stringify(diff.vue)} react=${JSON.stringify(diff.react)}`);
    }
    if (entry.truncated) lines.push(`- … truncated, see JSON for all ${entry.diffCount} diffs`);
    lines.push('');
  }
  return `${lines.join('\n')}\n`;
}

main().then(code => { process.exitCode = code; }).catch(error => {
  console.error(error?.stack ?? error);
  process.exitCode = 2;
});

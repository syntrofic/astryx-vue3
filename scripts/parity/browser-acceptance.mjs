#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Real-browser behavioral acceptance harness for the Vue storybook.
 *
 * The harness boots apps/playground read-only through Vite, opens canvas
 * stories in Chromium, Firefox or WebKit (desktop or mobile-touch emulation),
 * executes official-semantics interaction probes, and writes machine-readable
 * JSON plus a human Markdown summary. It never edits application or package
 * code; failures are reported as component follow-ups.
 *
 * Engine/device matrix: one Vite server is shared for the whole process run;
 * engines execute strictly sequentially to bound machine load.
 */

import {mkdir, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from 'vite';
import {ScenarioSkip, scenarios as coreScenarios} from './interaction-scenarios.mjs';
import {popoverScenarios} from './popover-scenarios.mjs';
import {touchScenarios} from './touch-scenarios.mjs';
import {acceptanceFixturePlugin, storyModuleName} from './acceptance-fixture-plugin.mjs';

const scenarios = [...coreScenarios, ...popoverScenarios, ...touchScenarios];

const workspace = resolve(fileURLToPath(new URL('.', import.meta.url)), '../..');
const playground = resolve(workspace, 'apps/playground');
const defaultOutput = '/tmp/syntrofic-browser-acceptance';

const engineNames = ['chromium', 'firefox', 'webkit'];
const deviceNames = ['desktop', 'mobile-touch'];

// Playwright device descriptors for the mobile-touch profile. Firefox mobile
// emulation is not part of the supported matrix: Playwright does not implement
// `isMobile` viewport handling for Firefox.
const mobileDevices = {
  chromium: 'Pixel 7',
  webkit: 'iPhone 13',
  firefox: null,
};

// The standard cross-engine matrix required for acceptance evidence.
const matrixCombos = [
  {engine: 'chromium', device: 'desktop'},
  {engine: 'firefox', device: 'desktop'},
  {engine: 'webkit', device: 'desktop'},
  {engine: 'chromium', device: 'mobile-touch'},
  {engine: 'webkit', device: 'mobile-touch'},
];

function usage() {
  return `Usage: node scripts/parity/browser-acceptance.mjs [options]

Options:
  --smoke                 Run the smoke subset (button, menu, sheet, slider)
  --scenario <ids>        Comma-separated scenario ids or unique substrings
  --engine <list>         Comma-separated engines: chromium, firefox, webkit, all
                          (default: chromium)
  --device <list>         Comma-separated devices: desktop, mobile-touch, all
                          (default: desktop)
  --matrix                Run the standard cross-engine matrix sequentially:
                          chromium/firefox/webkit desktop + chromium/webkit mobile-touch
  --output <directory>    Artifact directory (default: ${defaultOutput})
  --list                  Print scenario ids and exit
  --help                  Print this help

Artifacts: a single-combo run writes browser-acceptance.{json,md} directly in the
output directory. Multi-combo runs write per-combo reports under
<output>/<engine>-<device>/ plus an aggregate cross-engine-matrix.{json,md}.

Exit status: 1 when any executed scenario FAILs, otherwise 0.
`;
}

function parseArgs(argv) {
  const options = {output: defaultOutput, smoke: false, list: false, filters: [], engines: null, devices: null, matrix: false};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--smoke') options.smoke = true;
    else if (arg === '--list') options.list = true;
    else if (arg === '--matrix') options.matrix = true;
    else if (arg === '--output') options.output = resolve(argv[++index] ?? '');
    else if (arg === '--scenario') options.filters.push(...(argv[++index] ?? '').split(',').map(item => item.trim()).filter(Boolean));
    else if (arg === '--engine') options.engines = (argv[++index] ?? '').split(',').map(item => item.trim()).filter(Boolean);
    else if (arg === '--device') options.devices = (argv[++index] ?? '').split(',').map(item => item.trim()).filter(Boolean);
    else if (arg === '--help' || arg === '-h') options.help = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return options;
}

function resolveCombos(options) {
  if (options.matrix) return matrixCombos;
  const engines = (options.engines ?? ['chromium']).flatMap(item => item === 'all' ? engineNames : [item]);
  const devices = (options.devices ?? ['desktop']).flatMap(item => item === 'all' ? deviceNames : [item]);
  for (const engine of engines) {
    if (!engineNames.includes(engine)) throw new Error(`Unknown engine: ${engine} (expected ${engineNames.join(', ')})`);
  }
  for (const device of devices) {
    if (!deviceNames.includes(device)) throw new Error(`Unknown device: ${device} (expected ${deviceNames.join(', ')})`);
  }
  const combos = [];
  for (const engine of [...new Set(engines)]) {
    for (const device of [...new Set(devices)]) combos.push({engine, device});
  }
  return combos;
}

const smokeIds = new Set([
  'button.keyboard-pointer-activation',
  'dropdown-menu.keyboard-typeahead-escape',
  'bottom-sheet.escape-focus-drag-dismiss',
  'slider.keyboard-and-rtl-direction',
]);

function selectScenarios(options) {
  if (options.filters.length) {
    const selected = [];
    const missing = [];
    for (const filter of options.filters) {
      const matches = scenarios.filter(scenario => scenario.id === filter || scenario.id.includes(filter));
      if (matches.length === 0) missing.push(filter);
      else selected.push(...matches);
    }
    if (missing.length) throw new Error(`No scenario matches: ${missing.join(', ')}`);
    return [...new Map(selected.map(scenario => [scenario.id, scenario])).values()];
  }
  if (options.smoke) return scenarios.filter(scenario => smokeIds.has(scenario.id));
  return scenarios;
}

const fixturePlugin = acceptanceFixturePlugin();

function directFixturePayload(scenario) {
  return {
    component: scenario.component,
    packageName: scenario.packageName,
    module: scenario.storyModule ?? storyModuleName(scenario.component),
    fixture: scenario.fixture,
    query: scenario.query ?? {},
  };
}

async function startPlayground() {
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
  if (!address || typeof address === 'string') throw new Error('Vite did not expose a TCP address');
  return {server, origin: `http://127.0.0.1:${address.port}`, port: address.port};
}

async function waitForStory(page, fixture) {
  await page.waitForFunction(expected => {
    const root = document.querySelector('#storybook-root[data-storybook-fixture]');
    return root?.getAttribute('data-storybook-fixture') === expected;
  }, fixture, {timeout: 10000});
  await page.waitForFunction(() => {
    const root = document.querySelector('#storybook-root[data-storybook-fixture]');
    return !!root && !root.querySelector('[data-storybook-play-state="pending"]');
  }, undefined, {timeout: 10000}).catch(() => {});
  const state = await page.evaluate(() => {
    const root = document.querySelector('#storybook-root[data-storybook-fixture]');
    return {
      fixture: root?.getAttribute('data-storybook-fixture'),
      renderError: root?.getAttribute('data-storybook-render-error') ?? root?.querySelector('[data-storybook-render-error]')?.getAttribute('data-storybook-render-error'),
      playState: root?.querySelector('[data-storybook-play-state]')?.getAttribute('data-storybook-play-state'),
      playError: root?.querySelector('[data-storybook-play-state]')?.getAttribute('data-storybook-play-error'),
    };
  });
  if (state.renderError) throw new Error(`story render error: ${state.renderError}`);
  if (state.playState === 'error') throw new Error(`story replay error: ${state.playError ?? 'unknown play error'}`);
}

function summarizeCheckError(error) {
  const message = error?.message ?? String(error);
  return message.length > 3000 ? `${message.slice(0, 3000)}…` : message;
}

function markdown(report) {
  const lines = [
    '# Browser interaction acceptance summary', '',
    `- Generated: ${report.generatedAt}`,
    `- Overall: **${report.status}**`,
    `- Browser: ${report.environment.browser}`,
    `- Device profile: ${report.environment.device ?? 'desktop'}`,
    `- Playground: ${report.environment.playground}`,
    `- Artifact JSON: \`${report.artifacts.json}\``, '',
    '| Scenario | Component | Status | Checks | Duration |', '|---|---:|---:|---:|---:|',
  ];
  for (const scenario of report.scenarios) {
    const passed = scenario.checks.filter(check => check.status === 'pass').length;
    lines.push(`| ${scenario.id} | ${scenario.component}/${scenario.fixture} | ${scenario.status} | ${passed}/${scenario.checks.length} | ${scenario.durationMs}ms |`);
  }
  lines.push('', '## Failures and skips', '');
  const notable = report.scenarios.filter(scenario => scenario.status !== 'pass');
  if (!notable.length) lines.push('None.');
  for (const scenario of notable) {
    lines.push(`### ${scenario.id} — ${scenario.status}`, '');
    if (scenario.error) lines.push(`- Fatal: ${scenario.error}`);
    for (const check of scenario.checks.filter(item => item.status === 'fail')) {
      lines.push(`- ${check.name}: ${check.error}`);
    }
    if (scenario.skipReason) lines.push(`- Skip reason: ${scenario.skipReason}`);
    if (scenario.screenshot) lines.push(`- Screenshot: \`${scenario.screenshot}\``);
    if (scenario.consoleErrors.length) lines.push(`- Console errors: ${scenario.consoleErrors.length}`);
    lines.push('');
  }
  lines.push('## Matrix coverage', '');
  const rows = new Map();
  for (const scenario of report.scenarios) {
    for (const item of scenario.matrix) {
      const current = rows.get(item) ?? {pass: 0, fail: 0, skip: 0, scenarios: []};
      current[scenario.status] += 1;
      current.scenarios.push(scenario.id);
      rows.set(item, current);
    }
  }
  lines.push('| Matrix item | Passing scenarios | Failing scenarios | Skipped scenarios |', '|---|---:|---:|---:|');
  for (const [item, counts] of rows) lines.push(`| ${item} | ${counts.pass} | ${counts.fail} | ${counts.skip} |`);
  lines.push('');
  return `${lines.join('\n')}\n`;
}

function scenarioApplicability(scenario, combo) {
  if (scenario.engines && !scenario.engines.includes(combo.engine)) {
    return `scenario probes are not meaningful on ${combo.engine}: ${scenario.engineNote ?? 'engine-specific input path'}`;
  }
  if (scenario.devices && !scenario.devices.includes(combo.device)) {
    return `scenario is specific to ${scenario.devices.join('/')} emulation${scenario.deviceNote ? `: ${scenario.deviceNote}` : ''}`;
  }
  if (combo.device === 'mobile-touch' && combo.engine === 'firefox') {
    return 'Playwright does not implement isMobile viewport handling for Firefox; firefox mobile-touch is outside the supported matrix';
  }
  return null;
}

async function contextForCombo(browser, scenario, combo, devices) {
  if (combo.device === 'mobile-touch') {
    const descriptorName = mobileDevices[combo.engine];
    const descriptor = descriptorName ? devices[descriptorName] : null;
    if (!descriptor) {
      // Best-effort touch fallback: touch + narrow viewport without isMobile.
      return browser.newContext({
        viewport: {width: 412, height: 839},
        hasTouch: true,
        deviceScaleFactor: 2.625,
      });
    }
    // Device emulation wins over scenario desktop viewports: probing the
    // mobile layout is the point of the mobile-touch profile.
    return browser.newContext({...descriptor});
  }
  const viewport = scenario.viewport ?? {width: 1280, height: 800};
  return browser.newContext({
    viewport,
    isMobile: scenario.mobile ?? false,
    hasTouch: scenario.touch ?? false,
    deviceScaleFactor: scenario.deviceScaleFactor ?? 1,
  });
}

async function runCombo({combo, selected, output, origin, playwright, comboDir}) {
  const startedAt = new Date().toISOString();
  const results = [];
  let browser = null;
  let browserError = null;
  try {
    browser = await playwright[combo.engine].launch({headless: true});
  } catch (error) {
    browserError = `${combo.engine} launch failed: ${error.message.split('\n')[0]}`;
  }

  if (browserError) {
    for (const scenario of selected) {
      results.push({
        id: scenario.id, component: scenario.component, fixture: scenario.fixture, packageName: scenario.packageName,
        title: scenario.title, matrix: scenario.matrix, official: scenario.official,
        status: 'skip', skipReason: browserError, checks: [], consoleErrors: [], pageErrors: [], durationMs: 0,
      });
    }
  } else {
    try {
      for (const scenario of selected) {
        const started = performance.now();
        const result = {
          id: scenario.id, component: scenario.component, fixture: scenario.fixture, packageName: scenario.packageName,
          title: scenario.title, matrix: scenario.matrix, official: scenario.official,
          status: 'pass', checks: [], consoleErrors: [], pageErrors: [], durationMs: 0,
        };
        const inapplicable = scenarioApplicability(scenario, combo);
        if (inapplicable) {
          result.status = 'skip';
          result.skipReason = inapplicable;
          result.durationMs = 0;
          results.push(result);
          continue;
        }
        const context = await contextForCombo(browser, scenario, combo, playwright.devices);
        const page = await context.newPage();
        page.on('console', message => {
          if (message.type() === 'error') result.consoleErrors.push(message.text().slice(0, 500));
        });
        page.on('pageerror', error => result.pageErrors.push(String(error.message ?? error).slice(0, 500)));
        const check = async (name, run) => {
          try {
            const details = await run();
            result.checks.push({name, status: 'pass', details: typeof details === 'string' ? details : undefined});
          } catch (error) {
            result.checks.push({name, status: 'fail', error: summarizeCheckError(error)});
          }
        };
        try {
          const payload = directFixturePayload(scenario);
          result.fixture = scenario.fixture;
          result.storyModule = payload.module;
          result.url = `${origin}${fixturePlugin.acceptanceUrl(payload)}`;
          if (combo.device === 'mobile-touch' && scenario.viewport) {
            result.viewportNote = `device emulation (${mobileDevices[combo.engine] ?? 'touch fallback'}) overrides the scenario desktop viewport`;
          }
          await page.goto(result.url, {waitUntil: 'domcontentloaded'});
          await waitForStory(page, scenario.fixture);
          await page.waitForTimeout(120);
          await scenario.run({
            page, context, check,
            viewport: page.viewportSize() ?? scenario.viewport ?? {width: 1280, height: 800},
            engine: combo.engine,
            device: combo.device,
            touch: combo.device === 'mobile-touch' || (scenario.touch ?? false),
            mobile: combo.device === 'mobile-touch' || (scenario.mobile ?? false),
          });
          if (result.checks.some(item => item.status === 'fail')) result.status = 'fail';
        } catch (error) {
          if (error instanceof ScenarioSkip) {
            result.status = 'skip';
            result.skipReason = error.message;
          } else {
            result.status = 'fail';
            result.error = summarizeCheckError(error);
            if (result.pageErrors.length) result.error += `; browser page error: ${result.pageErrors[0]}`;
          }
        }
        if (result.status === 'fail') {
          const file = resolve(comboDir, `${scenario.id.replace(/[^a-z0-9.-]+/gi, '-')}.png`);
          try {
            await page.screenshot({path: file, fullPage: true});
            result.screenshot = file;
          } catch {}
        }
        result.durationMs = Math.round(performance.now() - started);
        results.push(result);
        await context.close().catch(() => {});
      }
    } finally {
      await browser.close().catch(() => {});
    }
  }

  const counts = {pass: 0, fail: 0, skip: 0};
  for (const result of results) counts[result.status] += 1;
  const status = counts.fail ? 'fail' : counts.pass ? 'pass' : 'skip';
  const jsonPath = resolve(comboDir, 'browser-acceptance.json');
  const markdownPath = resolve(comboDir, 'browser-acceptance.md');
  const report = {
    schema: 'syntrofic.browser-acceptance/v1',
    generatedAt: startedAt,
    status,
    counts,
    environment: {
      node: process.version,
      browser: browserError ? 'unavailable' : `${combo.engine} (playwright)`,
      engine: combo.engine,
      device: combo.device,
      deviceDescriptor: combo.device === 'mobile-touch' ? mobileDevices[combo.engine] ?? 'touch fallback (no isMobile)' : null,
      playground: origin,
      platform: process.platform,
    },
    artifacts: {json: jsonPath, markdown: markdownPath, directory: comboDir},
    scenarios: results,
  };
  await mkdir(comboDir, {recursive: true});
  await writeFile(jsonPath, `${JSON.stringify(report, null, 2)}\n`);
  await writeFile(markdownPath, markdown(report));
  return report;
}

function matrixMarkdown(matrix) {
  const lines = [
    '# Cross-engine / cross-device browser acceptance matrix', '',
    `- Generated: ${matrix.generatedAt}`,
    `- Overall: **${matrix.status}**`,
    `- Playground: ${matrix.environment.playground}`,
    `- Combos: ${matrix.combos.map(combo => `${combo.engine}+${combo.device}`).join(', ')}`, '',
  ];
  const ids = [];
  const seen = new Set();
  for (const combo of matrix.reports) {
    for (const scenario of combo.scenarios) {
      if (!seen.has(scenario.id)) {
        seen.add(scenario.id);
        ids.push(scenario.id);
      }
    }
  }
  lines.push('| Scenario | ' + matrix.reports.map(combo => `${combo.environment.engine}+${combo.environment.device}`).join(' | ') + ' |', '|' + '---|'.repeat(matrix.reports.length + 1));
  for (const id of ids) {
    const cells = matrix.reports.map(combo => {
      const scenario = combo.scenarios.find(item => item.id === id);
      return scenario ? scenario.status : '—';
    });
    lines.push(`| ${id} | ${cells.join(' | ')} |`);
  }
  lines.push('', '## Per-combo counts', '');
  lines.push('| Combo | Pass | Fail | Skip | Report |', '|---|---:|---:|---:|---|');
  for (const combo of matrix.reports) {
    lines.push(`| ${combo.environment.engine}+${combo.environment.device} | ${combo.counts.pass} | ${combo.counts.fail} | ${combo.counts.skip} | \`${combo.artifacts.markdown}\` |`);
  }
  lines.push('', '## Non-passing detail', '');
  let any = false;
  for (const combo of matrix.reports) {
    for (const scenario of combo.scenarios.filter(item => item.status !== 'pass')) {
      any = true;
      lines.push(`### ${scenario.id} — ${scenario.status} on ${combo.environment.engine}+${combo.environment.device}`, '');
      if (scenario.error) lines.push(`- Fatal: ${scenario.error}`);
      if (scenario.skipReason) lines.push(`- Skip reason: ${scenario.skipReason}`);
      for (const check of scenario.checks.filter(item => item.status === 'fail')) {
        lines.push(`- ${check.name}: ${check.error}`);
      }
      lines.push('');
    }
  }
  if (!any) lines.push('None.');
  return `${lines.join('\n')}\n`;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(usage());
    return 0;
  }
  if (options.list) {
    for (const scenario of scenarios) console.log(`${scenario.id}\t${scenario.component}/${scenario.fixture}`);
    return 0;
  }
  const selected = selectScenarios(options);
  const combos = resolveCombos(options);
  await mkdir(options.output, {recursive: true});

  let playwright;
  try {
    playwright = await import('playwright');
  } catch (error) {
    playwright = null;
  }

  let server;
  let origin = 'unavailable';
  let serverError = null;
  try {
    ({server, origin} = await startPlayground());
  } catch (error) {
    serverError = `playground Vite server failed: ${error.message}`;
  }

  const multi = combos.length > 1;
  const reports = [];
  try {
    // Engines run strictly sequentially: one browser at a time, one shared
    // Vite server for the whole process run.
    for (const combo of combos) {
      const comboDir = multi ? resolve(options.output, `${combo.engine}-${combo.device}`) : options.output;
      if (!playwright || serverError) {
        const reason = !playwright ? 'playwright package unavailable' : serverError;
        const results = selected.map(scenario => ({
          id: scenario.id, component: scenario.component, fixture: scenario.fixture, packageName: scenario.packageName,
          title: scenario.title, matrix: scenario.matrix, official: scenario.official,
          status: 'skip', skipReason: reason, checks: [], consoleErrors: [], pageErrors: [], durationMs: 0,
        }));
        const counts = {pass: 0, fail: 0, skip: results.length};
        const jsonPath = resolve(comboDir, 'browser-acceptance.json');
        const markdownPath = resolve(comboDir, 'browser-acceptance.md');
        await mkdir(comboDir, {recursive: true});
        const report = {
          schema: 'syntrofic.browser-acceptance/v1',
          generatedAt: new Date().toISOString(),
          status: 'skip', counts,
          environment: {node: process.version, browser: 'unavailable', engine: combo.engine, device: combo.device, playground: origin, platform: process.platform},
          artifacts: {json: jsonPath, markdown: markdownPath, directory: comboDir},
          scenarios: results,
        };
        await writeFile(jsonPath, `${JSON.stringify(report, null, 2)}\n`);
        await writeFile(markdownPath, markdown(report));
        reports.push(report);
        continue;
      }
      console.log(`combo ${combo.engine}+${combo.device}: starting (${selected.length} scenarios)`);
      const report = await runCombo({combo, selected, output: options.output, origin, playwright, comboDir});
      console.log(`combo ${combo.engine}+${combo.device}: ${report.status.toUpperCase()} pass=${report.counts.pass} fail=${report.counts.fail} skip=${report.counts.skip}`);
      reports.push(report);
    }
  } finally {
    await server?.close().catch(() => {});
  }

  let overallFail = false;
  if (multi) {
    const matrixJson = resolve(options.output, 'cross-engine-matrix.json');
    const matrixMd = resolve(options.output, 'cross-engine-matrix.md');
    const matrixCounts = {pass: 0, fail: 0, skip: 0};
    for (const report of reports) {
      matrixCounts.pass += report.counts.pass;
      matrixCounts.fail += report.counts.fail;
      matrixCounts.skip += report.counts.skip;
    }
    const matrix = {
      schema: 'syntrofic.cross-engine-matrix/v1',
      generatedAt: new Date().toISOString(),
      status: matrixCounts.fail ? 'fail' : matrixCounts.pass ? 'pass' : 'skip',
      counts: matrixCounts,
      combos,
      environment: {node: process.version, playground: origin, platform: process.platform},
      artifacts: {json: matrixJson, markdown: matrixMd, directory: options.output},
      reports,
    };
    await writeFile(matrixJson, `${JSON.stringify(matrix, null, 2)}\n`);
    await writeFile(matrixMd, matrixMarkdown(matrix));
    console.log(`matrix: ${matrix.status.toUpperCase()} pass=${matrixCounts.pass} fail=${matrixCounts.fail} skip=${matrixCounts.skip}`);
    console.log(`matrix json: ${matrixJson}`);
    console.log(`matrix summary: ${matrixMd}`);
    overallFail = matrixCounts.fail > 0;
  } else {
    const report = reports[0];
    console.log(`browser-acceptance: ${report.status.toUpperCase()} pass=${report.counts.pass} fail=${report.counts.fail} skip=${report.counts.skip}`);
    console.log(`json: ${report.artifacts.json}`);
    console.log(`summary: ${report.artifacts.markdown}`);
    overallFail = report.counts.fail > 0;
  }
  for (const report of reports) {
    for (const result of report.scenarios.filter(item => item.status !== 'pass')) {
      console.log(`${result.status.toUpperCase()} [${report.environment.engine}+${report.environment.device}] ${result.id}: ${result.skipReason ?? result.error ?? result.checks.find(check => check.status === 'fail')?.error ?? 'see report'}`);
    }
  }
  return overallFail ? 1 : 0;
}

main().then(code => { process.exitCode = code; }).catch(error => {
  console.error(error?.stack ?? error);
  process.exitCode = 2;
});

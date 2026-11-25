// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {existsSync, mkdirSync, writeFileSync} from 'node:fs';
import {cpus} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {preview} from 'vite';
import {PERF_SCENES} from '../../apps/playground/src/website/pages/sandbox/perfSceneIds.ts';
import {EVENT_TIMING_LOG, frames, measureScene} from './measure-scene.mjs';

const playground = fileURLToPath(new URL('../../apps/playground/', import.meta.url));
const samples = positiveInteger('PERF_SAMPLES', 5);
const throttle = positiveInteger('PERF_CPU_THROTTLE', 1);
const resultsDirectory = resolve(process.env.PERF_RESULTS_DIR ?? 'test-results/perf');
const overlayCycles = 50;
const entranceSettleMs = 250;

function positiveInteger(name, fallback) {
  const raw = process.env[name];
  const value = raw ? Number(raw) : fallback;
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${name} must be a positive integer, got ${JSON.stringify(raw)}`);
  }
  return value;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

async function calibrate(page) {
  const times = [];
  for (let run = 0; run < 5; run++) {
    times.push(await page.evaluate(() => {
      const start = performance.now();
      let sum = 0;
      for (let i = 0; i < 20_000_000; i++) sum += Math.sqrt(i);
      return performance.now() - start + (sum < 0 ? 1 : 0);
    }));
  }
  return Math.round(median(times) * 10) / 10;
}

async function waitForOverlay(page, kind, open) {
  // Poll open state without measuring style or the box during the entrance.
  await page.waitForFunction(({kind, open}) => {
    const elements = kind === 'dialog'
      ? document.querySelectorAll('dialog[open]')
      : document.querySelectorAll('[popover]:popover-open');
    const text = kind === 'dialog' ? 'Perf dialog' : kind === 'menu' ? 'Rename' : 'Popover content';
    return Array.from(elements).some(element => element.textContent?.includes(text)) === open;
  }, {kind, open}, {polling: 50});
}

async function openAndClose(page, trigger, kind) {
  await page.getByRole('button', {name: trigger, exact: true}).click();
  await waitForOverlay(page, kind, true);
  await page.waitForTimeout(entranceSettleMs);
  await page.keyboard.press('Escape');
  await waitForOverlay(page, kind, false);
}

async function waitForTreeRest(page) {
  await frames(page);
  // Read the Vue animated-layout Web Animations once so per-frame reads do
  // not add layout work to the trace.
  await page.getByRole('tree').evaluate(async tree => {
    console.timeStamp('harness-read');
    const running = tree.getAnimations({subtree: true}).filter(animation =>
      animation.pending || animation.playState === 'running');
    let timer;
    try {
      await Promise.race([
        Promise.allSettled(running.map(animation => animation.finished)),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('Timed out waiting for the tree layout')), 5000);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  });
  await frames(page, 3);
}

const interactions = {
  'comments-panel': async page => {
    const resize = page.getByRole('button', {name: 'Resize panel', exact: true});
    await resize.click();
    await frames(page);
    await resize.click();
    await frames(page);
  },
  table: async page => {
    await page.getByRole('button', {name: /^Name/}).first().click();
    await frames(page);
    await page.getByRole('textbox', {name: 'Filter by name', exact: true})
      .pressSequentially('an', {delay: 50});
    await frames(page);
  },
  'tree-list': async page => {
    await page.getByRole('button', {name: 'Expand all', exact: true}).click();
    await waitForTreeRest(page);
  },
  markdown: async page => {
    await page.getByRole('button', {name: 'Append section', exact: true}).click();
    await frames(page);
  },
  'tooltip-buttons': async page => {
    await page.getByRole('button', {name: 'Re-render buttons', exact: true}).click();
    await frames(page);
  },
  'overlay-churn-settled': async page => {
    for (let cycle = 0; cycle < overlayCycles; cycle++) {
      await openAndClose(page, 'Open popover', 'popover');
      await openAndClose(page, 'Open menu', 'menu');
      await openAndClose(page, 'Open dialog', 'dialog');
    }
  },
};

function writeResult(file, value) {
  writeFileSync(join(resultsDirectory, file), `${JSON.stringify(value, null, 2)}\n`);
}

async function sampleScene(browser, baseURL, scene) {
  const context = await browser.newContext({baseURL, viewport: {width: 1280, height: 800}});
  try {
    const page = await context.newPage();
    if (throttle > 1) {
      const cdp = await context.newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', {rate: throttle});
    }
    await page.addInitScript(EVENT_TIMING_LOG);
    await page.goto(`/#/sandbox/pages/perf-scenes?scene=${scene}`);
    await page.locator('html[data-perf-page="interactive"]').waitFor({state: 'attached'});
    await page.evaluate(() => document.fonts.ready);
    return await measureScene(page, interactions[scene]);
  } finally {
    await context.close();
  }
}

async function run(scenes) {
  for (const scene of scenes) {
    if (!PERF_SCENES.includes(scene)) throw new Error(`Unknown performance scene ${JSON.stringify(scene)}`);
    if (!Object.hasOwn(interactions, scene)) throw new Error(`No interaction defined for ${scene}`);
  }
  if (!existsSync(join(playground, 'dist/index.html'))) {
    throw new Error('Build the playground with pnpm build and pnpm --filter @syntrofic/playground build first.');
  }
  const server = await preview({
    configFile: false,
    root: playground,
    preview: {host: '127.0.0.1', port: 0},
  });
  try {
    const address = server.httpServer.address();
    if (!address || typeof address === 'string') throw new Error('The playground preview has no HTTP port');
    const baseURL = `http://127.0.0.1:${address.port}`;
    const browser = await chromium.launch();
    try {
      mkdirSync(resultsDirectory, {recursive: true});
      const calibration = await browser.newContext();
      try {
        writeResult('runner.json', {
          cpu: cpus()[0]?.model.trim() || null,
          calibrationMs: await calibrate(await calibration.newPage()),
        });
      } finally {
        await calibration.close();
      }
      for (const scene of new Set(scenes)) {
        const values = [];
        for (let index = 0; index < samples; index++) {
          values.push(await sampleScene(browser, baseURL, scene));
        }
        writeResult(`${scene}.json`, {
          scene,
          samples: values,
          median: Object.fromEntries(Object.keys(values[0]).map(metric => [
            metric, median(values.map(sample => sample[metric])),
          ])),
        });
        console.log(`Measured ${scene} (${values.length} samples)`);
      }
    } finally {
      await browser.close();
    }
  } finally {
    await server.close();
  }
}

const requested = process.argv.slice(2);
await run(requested.length ? requested : PERF_SCENES);

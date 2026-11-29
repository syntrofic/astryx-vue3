#!/usr/bin/env node
/**
 * Patch prerendered example/showcase HTML with post-hydration DOM captured
 * from the live upstream docsite.
 *
 * The SSR pass in generate-example-previews.mjs captures initial React state.
 * The live upstream page is the comparison ground truth, and it differs for
 * examples whose final visible state is effect-driven: charts paint on canvas
 * after mount, dialogs/palettes auto-open, collapsibles collapse, and lazy
 * examples render only when scrolled into view. This script scrolls each
 * upstream component page to trigger every lazy block, waits for the content
 * to settle, and rewrites the preview HTML in
 * apps/playground/src/website/data/example-blocks/<Component>.json when the
 * live capture differs.
 *
 * Usage:
 *   node apps/playground/scripts/rescrape-live-previews.mjs ChartBar Chart
 *   node apps/playground/scripts/rescrape-live-previews.mjs --all [--concurrency 3]
 */
import {chromium} from 'playwright';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {fileURLToPath} from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const OUT_DIR = path.join(REPO_ROOT, 'apps/playground/src/website/data/example-blocks');
const UPSTREAM = (process.env.UPSTREAM_ORIGIN ?? 'http://localhost:3000').replace(/\/$/, '');

const args = process.argv.slice(2);
const wantAll = args.includes('--all');
const concIndex = args.indexOf('--concurrency');
const CONCURRENCY = concIndex >= 0 ? Number(args[concIndex + 1]) || 3 : 3;
const explicit = args.filter((a, i) => !a.startsWith('--') && (concIndex < 0 || (i !== concIndex + 1)));

function textLength(html) {
  return (html ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, '').length;
}

let targets = explicit;
if (wantAll) {
  targets = fs.readdirSync(OUT_DIR)
    .filter(f => f.endsWith('.json') && f !== 'index.json' && f !== 'render-failures.json')
    .map(f => f.replace(/\.json$/, ''));
}
if (targets.length === 0) {
  console.log('no target components');
  process.exit(0);
}
console.log(`rescraping ${targets.length} components from ${UPSTREAM} at concurrency ${CONCURRENCY}`);

async function scrapeComponent(context, name) {
  const file = path.join(OUT_DIR, `${name}.json`);
  if (!fs.existsSync(file)) return {name, error: 'no data file'};
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const page = await context.newPage();
  try {
    await page.goto(`${UPSTREAM}/components/${encodeURIComponent(name)}`, {waitUntil: 'domcontentloaded', timeout: 60000});
    // Scroll through the page in steps so every lazily rendered example
    // enters the viewport, then settle back at the top.
    await page.waitForTimeout(2500);
    await page.evaluate(async () => {
      const step = window.innerHeight * 0.8;
      const height = Math.max(document.body.scrollHeight, step);
      for (let y = 0; y <= height; y += step) {
        window.scrollTo(0, y);
        await new Promise(resolve => setTimeout(resolve, 260));
      }
      window.scrollTo(0, 0);
    });
    // Wait for the body text to stabilize (lazy chunks + effects flushing).
    let last = -1;
    let stable = 0;
    for (let i = 0; i < 20; i += 1) {
      const len = await page.evaluate(() => document.body.innerText.length).catch(() => 0);
      if (len === last && len > 100) stable += 1;
      else stable = 0;
      if (stable >= 3) break;
      last = len;
      await page.waitForTimeout(400);
    }

    const anchorIds = data.examples.map(e => e.anchorId).filter(Boolean);
    // Scroll each anchor into view one at a time and let its lazy chunk
    // render before capturing. A single fast pass over the page misses late
    // examples because the page keeps growing as earlier blocks render.
    const scraped = await page.evaluate(async ids => {
      const out = {examples: {}, showcaseHtml: null};
      const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
      // The showcase sits at the top of the page. Capture it after the
      // examples: canvas charts paint only once their chunk has loaded and
      // the stage has spent time in the viewport.
      for (const id of ids) {
        const anchor = document.getElementById(id);
        if (!anchor) continue;
        anchor.scrollIntoView({block: 'center'});
        // Wait for the box content to appear/stabilize: lazy examples mount
        // an empty shell first and fill in after their chunk loads.
        let box = null;
        let lastLen = -1;
        let stable = 0;
        for (let i = 0; i < 40; i += 1) {
          box = anchor.querySelector('div[style*="min-height"]') ?? box;
          const len = box ? box.innerHTML.length : 0;
          // A loading spinner renders immediately and is byte-stable, so
          // length stability alone accepts the loading state. Content is
          // only settleable once no progressbar remains inside the box.
          const loading = box ? box.querySelector('[role="progressbar"]') : null;
          if (box && !loading && len === lastLen && len > 60) stable += 1;
          else stable = 0;
          if (stable >= 2) break;
          lastLen = len;
          await sleep(350);
        }
        if (box && !box.querySelector('[role="progressbar"]')) out.examples[id] = box.innerHTML;
      }
      // Capture the showcase stage last: scroll back to the top and wait for
      // its content to stabilize (canvas charts paint late).
      window.scrollTo(0, 0);
      {
        const stage = document.querySelector('div[style*="aspect-ratio"]');
        if (stage) {
          stage.scrollIntoView({block: 'center'});
          let lastLen = -1;
          let stable = 0;
          for (let i = 0; i < 40; i += 1) {
            const len = stage.innerHTML.length;
            const loading = stage.querySelector('[role="progressbar"]');
            if (!loading && len === lastLen && len > 60) stable += 1;
            else stable = 0;
            if (stable >= 2) break;
            lastLen = len;
            await sleep(350);
          }
          if (!stage.querySelector('[role="progressbar"]')) out.showcaseHtml = stage.innerHTML;
        }
      }
      return out;
    }, anchorIds);

    let changed = 0;
    const notes = [];
    for (const example of data.examples) {
      const live = scraped.examples[example.anchorId];
      if (live && live.length > 60 && live !== example.html) {
        const before = textLength(example.html);
        const after = textLength(live);
        if (before > 40 && after < before * 0.25) {
          notes.push(`${example.anchorId}: SKIPPED collapse ${before}→${after}`);
        } else {
          example.html = live;
          changed += 1;
          notes.push(`${example.anchorId}: text ${before}→${after}`);
        }
      }
    }
    if (data.showcase && scraped.showcaseHtml && scraped.showcaseHtml.length > 60 && scraped.showcaseHtml !== data.showcase.html) {
      const before = textLength(data.showcase.html);
      const after = textLength(scraped.showcaseHtml);
      if (before > 40 && after < before * 0.25) {
        notes.push(`showcase: SKIPPED collapse ${before}→${after}`);
      } else {
        data.showcase.html = scraped.showcaseHtml;
        changed += 1;
        notes.push(`showcase: text ${before}→${after}`);
      }
    }
    if (changed > 0) {
      fs.writeFileSync(file, JSON.stringify(data));
      return {name, changed, notes: notes.slice(0, 3)};
    }
    return {name, changed: 0, anchorsFound: Object.keys(scraped.examples).length, anchorsWanted: anchorIds.length};
  } catch (error) {
    return {name, error: String(error?.message ?? error).slice(0, 140)};
  } finally {
    await page.close().catch(() => {});
  }
}

const browser = await chromium.launch({headless: true});
let patched = 0;
let unchanged = 0;
const failures = [];
const missingAnchors = [];
let cursor = 0;
async function worker() {
  const context = await browser.newContext({viewport: {width: 1440, height: 900}, colorScheme: 'light', reducedMotion: 'reduce'});
  await context.route('**/*', async route => {
    const type = route.request().resourceType();
    if (type === 'image') {
      await route.fulfill({
        status: 200,
        contentType: 'image/gif',
        body: Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64'),
      });
    } else if (type === 'font' || type === 'media') {
      await route.abort();
    } else {
      await route.continue();
    }
  });
  while (true) {
    const index = cursor;
    cursor += 1;
    if (index >= targets.length) break;
    const name = targets[index];
    const result = await scrapeComponent(context, name);
    if (result.error) {
      failures.push(`${name}: ${result.error}`);
    } else if (result.changed > 0) {
      patched += 1;
      console.log(`  ${name}: patched ${result.changed} (${result.notes.join('; ')})`);
    } else {
      unchanged += 1;
      if ((result.anchorsFound ?? 0) < (result.anchorsWanted ?? 0)) missingAnchors.push(`${name} ${result.anchorsFound}/${result.anchorsWanted}`);
    }
    if ((patched + unchanged + failures.length) % 25 === 0) console.log(`[progress] ${patched + unchanged + failures.length}/${targets.length}`);
  }
  await context.close().catch(() => {});
}
await Promise.all(Array.from({length: CONCURRENCY}, () => worker()));
await browser.close();
console.log(`done: patched ${patched}, unchanged ${unchanged}, failures ${failures.length}`);
if (failures.length > 0) console.log('failures:', failures.slice(0, 10).join(' | '));
if (missingAnchors.length > 0) console.log('missing anchors:', missingAnchors.slice(0, 10).join(', '));

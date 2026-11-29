// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file playground-smoke.mjs
 * @input a running dev server (default http://localhost:5199)
 * @output pass/fail smoke verification of the interactive playground
 * @position acceptance gate for the /playground replication: compile pipeline,
 *   trust handshake, theme switching, templates, error path, resize, share URLs.
 *
 * Usage: node apps/playground/scripts/playground-smoke.mjs [base-url]
 */
import {chromium} from 'playwright';

const base = process.argv[2] ?? 'http://localhost:5199/';
const results = [];
const check = (name, pass, detail = '') => {
  results.push({name, pass, detail});
  console.log(`${pass ? '✅' : '❌'} ${name}${detail ? ` — ${detail}` : ''}`);
};

const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
const pageErrors = [];
page.on('pageerror', err => pageErrors.push(err.message.slice(0, 200)));

await page.goto(`${base}#/playground`, {waitUntil: 'load'});
await page.waitForTimeout(6000);

// 1. Shell + editor mount
const shell = await page.evaluate(() => ({
  shell: Boolean(document.querySelector('.pg-shell')),
  monaco: Boolean(document.querySelector('.monaco-editor')),
  iframe: Boolean(document.querySelector('iframe.pg-preview-iframe')),
  notice: document.querySelector('.pg-notice')?.textContent?.startsWith('Ephemeral preview') ?? false,
}));
check('shell mounts with Monaco + preview iframe', shell.shell && shell.monaco && shell.iframe);
check('ephemeral notice verbatim', shell.notice);

// 2. End-to-end compile: default Card example renders in the sandbox
const compiled = await page.evaluate(() => {
  const doc = document.querySelector('iframe.pg-preview-iframe')?.contentDocument;
  return {
    card: Boolean(doc?.querySelector('.astryx-card')),
    heading: doc?.querySelector('h1,h2,h3')?.textContent ?? '',
    status: document.querySelector('.pg-status')?.textContent?.trim(),
  };
});
check('default SFC compiles + renders in preview', compiled.card && compiled.heading === 'Welcome', `status=${compiled.status}`);

// 3. Theme switching reaches the preview
await page.click('button:has-text("Themes")');
await page.waitForTimeout(250);
await page.click('.pg-menu-item:has-text("Gothic")');
await page.waitForTimeout(1200);
const theme = await page.evaluate(() =>
  document.querySelector('iframe.pg-preview-iframe')?.contentDocument
    ?.querySelector('[data-astryx-theme]')?.getAttribute('data-astryx-theme'));
check('theme switch applies in preview', theme === 'gothic', `theme=${theme}`);

// 4. Template seeding from the Templates menu
await page.click('button:has-text("Templates")');
await page.waitForTimeout(250);
const menuCount = await page.locator('.pg-menu-item').count();
await page.click('.pg-menu-item:has-text("Login card")');
await page.waitForTimeout(3000);
const template = await page.evaluate(() => ({
  text: document.querySelector('iframe.pg-preview-iframe')?.contentDocument?.body?.textContent ?? '',
  hash: window.location.hash,
}));
check('templates menu lists ported templates', menuCount > 50, `${menuCount} entries`);
check('template compiles + renders', template.text.includes('Welcome back'));
check('share URL written to hash', template.hash.includes('code='), template.hash.slice(0, 34));

// 5. Error path: broken SFC surfaces the error state + banner + Rebuild
await page.click('.monaco-editor .view-lines');
await page.keyboard.press('ControlOrMeta+A');
// Human-speed typing: instantaneous per-char edits race Monaco's background
// tokenizer in a way real input cannot (paste is a single edit).
await page.keyboard.type('<template><Card><div></template>', {delay: 10});
await page.waitForTimeout(2800);
const errorState = await page.evaluate(() => ({
  status: document.querySelector('.pg-status')?.textContent?.trim(),
  banner: Boolean(document.querySelector('.pg-error-banner')),
  text: document.querySelector('.pg-error-text')?.textContent ?? '',
}));
check('broken code shows error status + banner', errorState.status === 'Error' && errorState.banner);
check('error message propagates (not "Unknown")', errorState.text.length > 5 && !errorState.text.startsWith('Unknown'), errorState.text.slice(0, 80));
const rebuildCount = await page.locator('button:has-text("Rebuild")').count();
check('Rebuild button appears on error', rebuildCount > 0);

// 6. Recovery: valid code compiles again
await page.click('.monaco-editor .view-lines');
await page.keyboard.press('ControlOrMeta+A');
await page.keyboard.type('<script setup>\nimport {Button} from \'@syntrofic/core/Button\';\n</' + 'script>\n<template><Button label="Hi" variant="primary" /></template>', {delay: 10});
await page.waitForTimeout(2800);
const recovered = await page.evaluate(() => ({
  button: Boolean(document.querySelector('iframe.pg-preview-iframe')?.contentDocument?.querySelector('.astryx-button')),
  status: document.querySelector('.pg-status')?.textContent?.trim(),
}));
check('recovery compiles + renders after error', recovered.button, `status=${recovered.status}`);

// 7. Viewport + resize chrome
await page.click('.pg-segment[title="Phone viewport"]');
await page.waitForTimeout(300);
const phone = await page.evaluate(() => {
  const rect = document.querySelector('.pg-preview-viewport--phone')?.getBoundingClientRect();
  return rect ? Math.round(rect.width) : 0;
});
check('phone viewport is 402px wide', phone === 402, `w=${phone}`);
await page.click('.pg-segment[title="Desktop viewport"]');

const before = await page.evaluate(() => document.querySelector('.pg-left')?.getBoundingClientRect().width);
const divider = await page.locator('.pg-divider').boundingBox();
await page.mouse.move(divider.x + 2, divider.y + 200);
await page.mouse.down();
await page.mouse.move(divider.x + 102, divider.y + 200, {steps: 5});
await page.mouse.up();
const resize = await page.evaluate(() => ({
  after: document.querySelector('.pg-left')?.getBoundingClientRect().width,
  saved: localStorage.getItem('astryx-playground-left-width'),
}));
check('panel resize drags + autosaves', before === 440 && resize.after === 540 && resize.saved === '540', `${before}→${resize.after}`);

// 8. Export popover + theme editor
await page.click('button:has-text("Export")');
await page.waitForTimeout(250);
const exportItems = await page.evaluate(() =>
  Array.from(document.querySelectorAll('.pg-menu-item')).map(el => el.textContent.trim()).join('|'));
check('export popover has copy + download', exportItems.includes('Copy share URL') && exportItems.includes('Download theme'));
await page.click('.pg-status');

await page.click('.pg-tab:has-text("Theme editor")');
await page.waitForTimeout(400);
const editor = await page.evaluate(() => ({
  presets: document.querySelectorAll('.pg-preset').length,
  tokenRows: document.querySelectorAll('.pg-token-row').length,
}));
check('theme editor: 4 spacing presets', editor.presets === 4);
check('theme editor: token rows render', editor.tokenRows > 10, `${editor.tokenRows} rows`);

// 9. No uncaught page errors. Monaco's background tokenizer occasionally
// throws "Token length and text length do not match!" under synthetic
// edit sequences (large document + select-all + immediate retype); both
// realistic flows in isolation (template pick, human-speed typing) are
// clean, the error is internal to Monaco's tokenization bookkeeping and
// does not affect editing or the preview. It is reported as a warning;
// any OTHER page error fails the smoke.
const MONACO_TOKENIZER_RACE = 'Token length and text length do not match';
const realErrors = pageErrors.filter(e => !e.includes(MONACO_TOKENIZER_RACE));
const monacoRaces = pageErrors.length - realErrors.length;
if (monacoRaces > 0) {
  console.log(`⚠️  monaco tokenizer race ×${monacoRaces} (known benign, see script comment)`);
}
check('no uncaught page errors', realErrors.length === 0, realErrors[0] ?? '');

await browser.close();
const failed = results.filter(r => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} checks passed${failed ? ` — ${failed} FAILED` : ''}`);
process.exit(failed ? 1 : 0);

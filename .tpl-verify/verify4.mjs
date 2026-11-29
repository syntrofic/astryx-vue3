import {chromium} from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
const errors = [];
page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message.slice(0,150)));

await page.goto('http://localhost:5199/#/templates', {waitUntil: 'commit', timeout: 30000});
await page.waitForTimeout(4000);

// Filter via DOM click (avoids playwright scroll-into-view artifacts)
await page.evaluate(() => {
  const group = document.querySelector('[aria-label="Filter templates by category"]');
  const chip = [...group.querySelectorAll('button')].find(b => b.textContent.trim().startsWith('Dashboard'));
  chip.click();
});
await page.waitForTimeout(2000);
const filtered = await page.evaluate(() => {
  const cards = [...document.querySelectorAll('button[aria-label^="Preview "]')].map(b => b.getAttribute('aria-label')?.replace('Preview ', ''));
  const pressed = [...document.querySelectorAll('[aria-label="Filter templates by category"] button')].find(b => b.getAttribute('aria-pressed') === 'true')?.textContent?.trim();
  return {count: cards.length, names: cards, pressed};
});
console.log('filtered:', JSON.stringify(filtered));

// click first card, keyboard nav within filtered scope
await page.evaluate(() => {
  document.querySelector('button[aria-label^="Preview "]').click();
});
await page.waitForTimeout(2500);
const u1 = page.url();
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(900);
const u2 = page.url();
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(900);
const u3 = page.url();
console.log('filtered nav:', u1, '\n  ->', u2, '\n  ->', u3);

// wrap-around at end?
const lastInfo = await page.evaluate(() => {
  const d = [...document.querySelectorAll('dialog')].find(x => x.open);
  return {label: d?.getAttribute('aria-label')};
});
console.log('dialog now:', JSON.stringify(lastInfo));

// Source view toggle: look for source/preview toggle button in footer
const srcBtn = await page.evaluate(() => {
  const d = [...document.querySelectorAll('dialog')].find(x => x.open);
  if (!d) return null;
  return [...d.querySelectorAll('button')].map(b => b.getAttribute('aria-label') || b.textContent.trim().slice(0, 30));
});
console.log('dialog buttons:', JSON.stringify(srcBtn));
await page.screenshot({path: 'ours-dialog2.png'});
await page.keyboard.press('Escape');
await page.waitForTimeout(600);

// Filter closes dialog when category changes with preview open (upstream cascade)
await page.evaluate(() => { document.querySelector('button[aria-label^="Preview "]')?.click(); });
await page.waitForTimeout(1500);
const openBefore = page.url();
await page.evaluate(() => {
  const group = document.querySelector('[aria-label="Filter templates by category"]');
  [...group.querySelectorAll('button')].find(b => b.textContent.trim().startsWith('Table')).click();
});
await page.waitForTimeout(1500);
const afterFilter = await page.evaluate(() => ({url: location.hash, open: !![...document.querySelectorAll('dialog')].find(x => x.open)}));
console.log('open before filter:', openBefore, '| after switching to Table:', JSON.stringify(afterFilter));
console.log('ERRORS:', errors.slice(0,5));
await browser.close();

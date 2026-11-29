import {chromium} from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
const errors = [];
page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message.slice(0,150)));

// 1. Deep link direct load
await page.goto('http://localhost:5199/#/templates?preview=data-dashboard', {waitUntil: 'commit', timeout: 30000});
await page.waitForTimeout(5000);
const deep = await page.evaluate(() => {
  const d = [...document.querySelectorAll('dialog')].find(x => x.open);
  return {dialogOpen: !!d, label: d?.getAttribute('aria-label'), url: location.hash};
});
console.log('deeplink:', JSON.stringify(deep));
await page.keyboard.press('Escape');
await page.waitForTimeout(800);

// 2. Redirect /templates/<slug>
await page.goto('http://localhost:5199/#/templates/kanban-board', {waitUntil: 'commit', timeout: 15000});
await page.waitForTimeout(5000);
console.log('redirect:', page.url());
const redir = await page.evaluate(() => {
  const d = [...document.querySelectorAll('dialog')].find(x => x.open);
  return {dialogOpen: !!d, label: d?.getAttribute('aria-label')};
});
console.log('redirect dialog:', JSON.stringify(redir));
await page.keyboard.press('Escape');
await page.waitForTimeout(500);

// 3. Invalid slug stripped
await page.goto('http://localhost:5199/#/templates?preview=nonexistent-slug', {waitUntil: 'commit', timeout: 15000});
await page.waitForTimeout(3000);
console.log('invalid slug url:', page.url());

// 4. Filter: click "Dashboard" chip
await page.goto('http://localhost:5199/#/templates', {waitUntil: 'commit', timeout: 15000});
await page.waitForTimeout(4000);
const dashChip = page.locator('[aria-label="Filter templates by category"] button', {hasText: 'Dashboard'}).first();
await dashChip.click();
await page.waitForTimeout(2500);
const filtered = await page.evaluate(() => {
  const cards = [...document.querySelectorAll('button[aria-label^="Preview "]')].map(b => b.getAttribute('aria-label')?.replace('Preview ', ''));
  return {count: cards.length, names: cards};
});
console.log('filtered Dashboard:', JSON.stringify(filtered));

// 5. Open preview in filtered list, check prev/next scope
const firstCardBtn = page.locator('button[aria-label^="Preview "]').first();
await firstCardBtn.click();
await page.waitForTimeout(2500);
const u1 = page.url();
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(900);
const u2 = page.url();
console.log('filtered nav:', u1, '->', u2);
await page.keyboard.press('Escape');
await page.waitForTimeout(600);

// 6. Copy button
const copyCheck = await page.evaluate(async () => {
  return {clipboardSupported: !!navigator.clipboard};
});
console.log('clipboard api:', JSON.stringify(copyCheck));
console.log('ERRORS:', errors.slice(0,5));
await browser.close();

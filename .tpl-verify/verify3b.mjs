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
await page.waitForTimeout(4500);
console.log('redirect url:', page.url());
const redir = await page.evaluate(() => {
  const d = [...document.querySelectorAll('dialog')].find(x => x.open);
  return {dialogOpen: !!d, label: d?.getAttribute('aria-label')};
});
console.log('redirect dialog:', JSON.stringify(redir));

// 3. Invalid slug stripped
await page.goto('http://localhost:5199/#/templates?preview=nonexistent-slug', {waitUntil: 'commit', timeout: 15000});
await page.waitForTimeout(3000);
console.log('invalid slug url:', page.url());
console.log('ERRORS:', errors.slice(0,5));
await browser.close();

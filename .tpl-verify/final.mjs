import {chromium} from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
const errors = [];
page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message.slice(0,150)));
page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text().slice(0, 150)); });

await page.goto('http://localhost:5199/#/templates', {waitUntil: 'commit', timeout: 30000});
await page.waitForTimeout(7000);
const gallery = await page.evaluate(() => ({
  cards: document.querySelectorAll('button[aria-label^="Preview "]').length,
  chips: document.querySelectorAll('[aria-label="Filter templates by category"] button').length,
  h1y: Math.round(document.querySelector('h1').getBoundingClientRect().y),
  navCurrent: document.querySelector('.site-header__link[aria-current="page"]')?.textContent?.trim(),
}));
console.log('gallery:', JSON.stringify(gallery));

// redirect flow
await page.goto('http://localhost:5199/#/templates/tree-table', {waitUntil: 'commit', timeout: 15000});
await page.waitForTimeout(4500);
const redir = await page.evaluate(() => ({
  url: location.hash,
  open: !![...document.querySelectorAll('dialog')].find(x => x.open),
  label: [...document.querySelectorAll('dialog')].find(x => x.open)?.getAttribute('aria-label'),
}));
console.log('redirect flow:', JSON.stringify(redir));

// keyboard wrap: first item ArrowLeft should wrap to LAST item
await page.keyboard.press('Escape');
await page.waitForTimeout(700);
await page.goto('http://localhost:5199/#/templates?preview=ai-chat', {waitUntil: 'commit', timeout: 15000});
await page.waitForTimeout(4000);
await page.keyboard.press('ArrowLeft');
await page.waitForTimeout(900);
console.log('wrap left from first:', page.url());
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(900);
console.log('wrap right back:', page.url());
console.log('ERRORS:', errors.length ? errors.slice(0, 4) : 'none');
await browser.close();

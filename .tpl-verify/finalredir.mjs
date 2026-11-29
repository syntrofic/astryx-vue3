import {chromium} from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
await page.goto('http://localhost:5199/#/templates/table-tree', {waitUntil: 'commit', timeout: 15000});
await page.waitForTimeout(4500);
const r = await page.evaluate(() => ({
  url: location.hash,
  open: !![...document.querySelectorAll('dialog')].find(x => x.open),
  label: [...document.querySelectorAll('dialog')].find(x => x.open)?.getAttribute('aria-label'),
}));
console.log('redirect:', JSON.stringify(r));
await browser.close();

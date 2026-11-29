import {chromium} from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 375, height: 720}});
await page.goto('http://localhost:5199/#/templates', {waitUntil: 'commit', timeout: 30000});
await page.waitForTimeout(6000);
const m = await page.evaluate(() => {
  const btn = document.querySelector('button[aria-label^="Preview "]');
  const card = btn?.closest('[class*=card]');
  return {
    cardHTML: card ? card.innerHTML.slice(0, 500) : null,
    anyThumbs: document.querySelectorAll('.tpl-thumbnail').length,
    anySkeletons: document.querySelectorAll('.tpl-thumbnail__skeleton, [class*=skeleton]').length,
  };
});
console.log(JSON.stringify(m, null, 1));
// try clicking the card center with real mouse
const box = await page.evaluate(() => {
  const b = document.querySelector('button[aria-label^="Preview "]');
  const r = b.getBoundingClientRect();
  return {x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height};
});
console.log('card center:', JSON.stringify(box));
await page.mouse.click(box.x, box.y);
await page.waitForTimeout(2500);
const dlg = await page.evaluate(() => ({
  open: !![...document.querySelectorAll('dialog')].find(x => x.open),
  url: location.hash,
  dialogs: document.querySelectorAll('dialog').length,
}));
console.log('after click:', JSON.stringify(dlg));
await page.close();
await browser.close();

import {chromium} from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 375, height: 720}});
await page.goto('http://localhost:3000/templates', {waitUntil: 'commit', timeout: 30000});
await page.waitForTimeout(8000);
const structure = await page.evaluate(() => {
  const srBtn = document.querySelector('button[aria-label^="Preview "]');
  const card = srBtn?.closest('.astryx-card');
  const cardRect = card?.getBoundingClientRect();
  return {cardRect: cardRect ? {x: Math.round(cardRect.x), y: Math.round(cardRect.y), w: Math.round(cardRect.width), h: Math.round(cardRect.height)} : null};
});
console.log('up mobile card:', JSON.stringify(structure));
const c = structure.cardRect;
await page.mouse.click(c.x + c.w / 2, c.y + c.h / 2);
await page.waitForTimeout(3500);
const dlg = await page.evaluate(() => {
  const d = [...document.querySelectorAll('dialog')].find(x => x.open);
  if (!d) return {open: false};
  return {open: true, w: d.offsetWidth, h: d.offsetHeight, radius: getComputedStyle(d).borderRadius};
});
console.log('up mobile dialog:', JSON.stringify(dlg));
await page.screenshot({path: 'up-mobile-dialog.png'});
await page.close();
await browser.close();

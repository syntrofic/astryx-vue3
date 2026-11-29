import {chromium} from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 375, height: 720}});
await page.goto('http://localhost:5199/#/templates', {waitUntil: 'commit', timeout: 30000});
await page.waitForTimeout(6000);
const structure = await page.evaluate(() => {
  const srBtn = document.querySelector('button[aria-label^="Preview "]');
  const card = srBtn?.closest('.astryx-card');
  const thumb = card?.querySelector('.tpl-thumbnail');
  const cardRect = card?.getBoundingClientRect();
  return {
    cardExists: !!card,
    cardRect: cardRect ? {x: Math.round(cardRect.x), y: Math.round(cardRect.y), w: Math.round(cardRect.width), h: Math.round(cardRect.height)} : null,
    thumbInCard: !!thumb,
    thumbRect: thumb ? {w: Math.round(thumb.getBoundingClientRect().width), h: Math.round(thumb.getBoundingClientRect().height)} : null,
    childCount: card?.childElementCount,
  };
});
console.log('structure:', JSON.stringify(structure));
// click the CARD center (not the sr button)
const c = structure.cardRect;
await page.mouse.click(c.x + c.w / 2, c.y + c.h / 2);
await page.waitForTimeout(2500);
const dlg = await page.evaluate(() => {
  const d = [...document.querySelectorAll('dialog')].find(x => x.open);
  if (!d) return {open: false, url: location.hash, count: document.querySelectorAll('dialog').length};
  const arrows = [...document.querySelectorAll('button')].filter(b => /previous|next template/i.test(b.getAttribute('aria-label') ?? ''));
  return {
    open: true, url: location.hash,
    w: d.offsetWidth, h: d.offsetHeight, vw: innerWidth, vh: innerHeight,
    radius: getComputedStyle(d).borderRadius,
    arrowsInDom: arrows.length,
    arrowsVisible: arrows.filter(b => b.getBoundingClientRect().width > 0).length,
  };
});
console.log('mobile dialog:', JSON.stringify(dlg));
await page.screenshot({path: 'me-mobile-dialog.png'});
await page.close();
await browser.close();

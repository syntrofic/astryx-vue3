import {chromium} from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 375, height: 812}, hasTouch: true, isMobile: true});
await page.goto('http://localhost:3000/templates', {waitUntil: 'commit', timeout: 60000});
await page.waitForTimeout(9000);

const state = await page.evaluate(() => {
  const cards = [...document.querySelectorAll('button[aria-label^="Preview "]')];
  const first = cards[0]?.closest('.astryx-card');
  const grid = first?.parentElement;
  const gs = grid ? getComputedStyle(grid) : null;
  const overlay = first?.querySelector('.astryx-overlay-scrim');
  return {
    count: cards.length,
    gridCols: gs?.gridTemplateColumns,
    tileW: first?.offsetWidth,
    hasOverlayScrim: !!overlay,
    overlayVisible: overlay ? getComputedStyle(overlay).opacity : null,
  };
});
console.log('mobile gallery:', JSON.stringify(state, null, 1));
await page.screenshot({path: 'upstream-mobile-gallery.png'});

// tap the first card
await page.locator('.astryx-card:has(button[aria-label^="Preview "])').first().click();
await page.waitForTimeout(3500);
const dlg = await page.evaluate(() => {
  const d = [...document.querySelectorAll('dialog')].find(x => x.open);
  if (!d) return {found: false, url: location.href};
  const s = getComputedStyle(d);
  const arrows = [...document.querySelectorAll('button')].filter(b => /previous|next template/i.test(b.getAttribute('aria-label') ?? '')).length;
  return {
    found: true, url: location.href,
    w: d.offsetWidth, h: d.offsetHeight,
    radius: s.borderRadius,
    variant: d.getAttribute('data-variant'),
    arrows,
    innerW: window.innerWidth, innerH: window.innerHeight,
  };
});
console.log('mobile dialog:', JSON.stringify(dlg, null, 1));
await page.screenshot({path: 'upstream-mobile-dialog.png'});
await browser.close();

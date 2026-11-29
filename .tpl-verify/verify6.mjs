import {chromium} from 'playwright';
const browser = await chromium.launch();

// ——— mobile ———
const page = await browser.newPage({viewport: {width: 375, height: 720}});
await page.goto('http://localhost:5199/#/templates', {waitUntil: 'commit', timeout: 30000});
await page.waitForTimeout(6000);
const mob = await page.evaluate(() => {
  const grid = document.querySelector('.astryx-grid');
  const card = document.querySelector('button[aria-label^="Preview "]');
  const overlay = document.querySelector('.astryx-overlay-scrim');
  const h1 = document.querySelector('h1');
  return {
    gridCols: grid ? getComputedStyle(grid).gridTemplateColumns : null,
    cardW: card ? Math.round(card.getBoundingClientRect().width) : null,
    hasOverlay: !!overlay,
    h1y: h1 ? Math.round(h1.getBoundingClientRect().y) : null,
    headerH: document.querySelector('.site-header')?.offsetHeight,
  };
});
console.log('mobile gallery:', JSON.stringify(mob));
// open preview on mobile
await page.evaluate(() => { document.querySelector('button[aria-label^="Preview "]')?.click(); });
await page.waitForTimeout(2500);
const mobDlg = await page.evaluate(() => {
  const d = [...document.querySelectorAll('dialog')].find(x => x.open);
  if (!d) return {found: false};
  const arrows = [...document.querySelectorAll('button')].filter(b => /previous|next template/i.test(b.getAttribute('aria-label') ?? ''));
  const visArrows = arrows.filter(b => b.offsetParent !== null).length;
  return {
    found: true,
    w: d.offsetWidth, h: d.offsetHeight,
    vw: innerWidth, vh: innerHeight,
    radius: getComputedStyle(d).borderRadius,
    arrowCount: arrows.length, visArrows,
  };
});
console.log('mobile dialog:', JSON.stringify(mobDlg));
await page.screenshot({path: 'me-mobile-dialog.png'});
await page.close();

// ——— desktop misc ———
const p2 = await browser.newPage({viewport: {width: 1440, height: 900}});
await p2.goto('http://localhost:5199/#/templates', {waitUntil: 'commit', timeout: 30000});
await p2.waitForTimeout(5000);
// s-page check
const pos = await p2.evaluate(() => {
  const h1 = document.querySelector('h1');
  return {h1y: Math.round(h1.getBoundingClientRect().y)};
});
console.log('desktop h1y after s-page:', JSON.stringify(pos));
// open dialog, test source view + copy
await p2.evaluate(() => { document.querySelector('button[aria-label^="Preview "]')?.click(); });
await p2.waitForTimeout(2500);
// click view source
await p2.evaluate(() => {
  const d = [...document.querySelectorAll('dialog')].find(x => x.open);
  [...d.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? '') === 'View source')?.click();
});
await p2.waitForTimeout(1500);
const src = await p2.evaluate(() => {
  const d = [...document.querySelectorAll('dialog')].find(x => x.open);
  const cb = d.querySelector('[class*=astryx-code-block]');
  return {
    hasCodeBlock: !!cb,
    codeSnippet: cb ? cb.textContent?.slice(0, 120) : null,
  };
});
console.log('source view:', JSON.stringify(src));
await p2.screenshot({path: 'me-source.png'});
// copy button — grant clipboard
await p2.context().grantPermissions(['clipboard-read', 'clipboard-write']);
await p2.evaluate(() => {
  const d = [...document.querySelectorAll('dialog')].find(x => x.open);
  [...d.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? '') === 'Copy Astryx command')?.click();
});
await p2.waitForTimeout(600);
const clip = await p2.evaluate(async () => {
  const d = [...document.querySelectorAll('dialog')].find(x => x.open);
  const btn = [...d.querySelectorAll('button')].find(b => /copy|copied/i.test(b.getAttribute('aria-label') ?? ''));
  let text = null;
  try { text = await navigator.clipboard.readText(); } catch (e) { text = 'denied'; }
  return {btnLabel: btn?.getAttribute('aria-label'), clipboard: text};
});
console.log('copy:', JSON.stringify(clip));
await p2.close();
await browser.close();

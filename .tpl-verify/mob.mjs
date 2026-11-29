import {chromium} from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 375, height: 720}});
const errors = [];
page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message.slice(0,150)));
await page.goto('http://localhost:5199/#/templates', {waitUntil: 'commit', timeout: 30000});
await page.waitForTimeout(6000);
const m = await page.evaluate(() => {
  const btn = document.querySelector('button[aria-label^="Preview "]');
  const card = btn?.closest('[class*=card]');
  const thumb = card?.querySelector('.tpl-thumbnail');
  const chain = [];
  let el = btn;
  while (el && chain.length < 6) {
    chain.push({tag: el.tagName, cls: (el.className?.toString() ?? '').slice(0, 50), w: el.offsetWidth, h: el.offsetHeight, display: getComputedStyle(el).display});
    el = el.parentElement;
  }
  return {
    btnRect: btn ? {w: btn.offsetWidth, h: btn.offsetHeight} : null,
    chain,
    thumbRect: thumb ? {w: thumb.offsetWidth, h: thumb.offsetHeight} : null,
    gridChildren: document.querySelector('.astryx-grid')?.childElementCount,
    totalCards: document.querySelectorAll('button[aria-label^="Preview "]').length,
    mediaTest: matchMedia('(width < 768px)').matches,
  };
});
console.log(JSON.stringify(m, null, 1));
console.log('ERRORS:', errors.slice(0, 3));
await page.close();
await browser.close();

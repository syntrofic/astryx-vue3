import {chromium} from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
await page.goto('http://localhost:5199/#/templates', {waitUntil: 'commit', timeout: 30000});
await page.waitForTimeout(6000);

const before = await page.evaluate(() => {
  const tile = document.querySelector('.tpl-thumbnail__scaler');
  const inner = tile?.querySelector('[class*=astryx-theme], div');
  const root = tile?.querySelector('.astryx-theme__root') ?? tile?.firstElementChild;
  return {
    themeAttr: document.documentElement.getAttribute('data-theme'),
    tileScheme: root ? getComputedStyle(root).colorScheme : null,
    tileBg: root ? getComputedStyle(root).backgroundColor : null,
  };
});
console.log('light mode tile:', JSON.stringify(before));

// toggle site dark mode — the header mode toggle button
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('.site-header button, .site-header a')].find(b => /dark|mode|theme/i.test(b.getAttribute('aria-label') ?? ''));
  btn?.click();
});
await page.waitForTimeout(2500);
const after = await page.evaluate(() => {
  const tile = document.querySelector('.tpl-thumbnail__scaler');
  const root = tile?.querySelector('.astryx-theme__root') ?? tile?.firstElementChild;
  return {
    themeAttr: document.documentElement.getAttribute('data-theme'),
    tileScheme: root ? getComputedStyle(root).colorScheme : null,
    tileDataTheme: root?.getAttribute?.('data-theme'),
  };
});
console.log('after toggle:', JSON.stringify(after));
await page.screenshot({path: 'me-dark-gallery.png'});
await browser.close();

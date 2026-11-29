import {chromium} from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
await page.goto('http://localhost:5199/#/templates?preview=ai-chat', {waitUntil: 'commit', timeout: 30000});
await page.waitForTimeout(5000);
const m = await page.evaluate(() => {
  const d = [...document.querySelectorAll('dialog')].find(x => x.open);
  if (!d) return {err: 'no dialog'};
  const a = [...d.querySelectorAll('a')].find(x => x.textContent?.includes('Playground'));
  const s = getComputedStyle(a);
  // walk up: where is the dialog in the DOM?
  const chain = [];
  let el = d;
  while (el && chain.length < 8) {
    chain.push(el.tagName + '.' + (el.className?.toString().split(' ')[0] ?? '') );
    el = el.parentElement;
  }
  // compare with header get-started button
  const header = document.querySelector('.site-header a[href*="get-started"], .site-header a:last-of-type');
  const hs = header ? getComputedStyle(header) : null;
  // check the content span color inside button
  const span = a.querySelector('.astryx-button__content');
  return {
    colorScheme: s.colorScheme,
    color: s.color,
    chain,
    spanColor: span ? getComputedStyle(span).color : null,
    headerBtn: hs ? {color: hs.color, bg: hs.backgroundColor} : null,
    inThemeRoot: !!a.closest('.astryx-theme__root'),
    onAccent: s.getPropertyValue('--color-on-accent'),
    rootOnAccent: getComputedStyle(document.documentElement).getPropertyValue('--color-on-accent'),
  };
});
console.log(JSON.stringify(m, null, 1));
await browser.close();

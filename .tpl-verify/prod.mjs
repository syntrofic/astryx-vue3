import {chromium} from 'playwright';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({viewport: {width: 1440, height: 900}});
  await page.goto('https://astryx.design/templates', {waitUntil: 'commit', timeout: 20000});
  await page.waitForTimeout(9000);
  const m = await page.evaluate(() => {
    const h1 = document.querySelector('h1');
    const lc = document.querySelector('[class*=astryx-layout-content]');
    return {
      h1y: h1 ? Math.round(h1.getBoundingClientRect().y) : null,
      lcPt: lc ? getComputedStyle(lc).paddingTop : null,
      lcY: lc ? Math.round(lc.getBoundingClientRect().y) : null,
      url: location.href,
    };
  });
  console.log('PROD', JSON.stringify(m));
  await page.close();
} catch (e) {
  console.log('prod fetch failed:', e.message.slice(0, 100));
}
await browser.close();

import {chromium} from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
await page.goto('http://localhost:5199/#/templates', {waitUntil: 'commit', timeout: 30000});
await page.waitForTimeout(4000);
const m = await page.evaluate(() => {
  // header CTA
  const cta = document.querySelector('.site-header__cta');
  // any primary astryx-button on the page
  const primaries = [...document.querySelectorAll('[data-variant="primary"]')].slice(0, 3).map(el => {
    const s = getComputedStyle(el);
    return {cls: el.className.slice(0, 60), color: s.color, bg: s.backgroundColor, tag: el.tagName, text: el.textContent?.trim().slice(0, 30)};
  });
  return {
    cta: cta ? {cls: cta.className.slice(0,60), color: getComputedStyle(cta).color, bg: getComputedStyle(cta).backgroundColor, variant: cta.getAttribute('data-variant'), text: cta.textContent?.trim()} : null,
    primaries,
  };
});
console.log(JSON.stringify(m, null, 1));
await browser.close();

import {chromium} from 'playwright';
const browser = await chromium.launch();
async function measure(base, hash, tag) {
  const page = await browser.newPage({viewport: {width: 1440, height: 900}});
  await page.goto(base + hash, {waitUntil: 'commit', timeout: 30000});
  await page.waitForTimeout(7000);
  const m = await page.evaluate(() => {
    const h1 = document.querySelector('h1');
    // find fixed/sticky top chrome: all elements with position fixed/sticky near top
    const fixed = [];
    for (const el of document.querySelectorAll('body *')) {
      const s = getComputedStyle(el);
      if ((s.position === 'fixed' || s.position === 'sticky') && el.getBoundingClientRect().top < 120 && el.getBoundingClientRect().height > 0 && el.getBoundingClientRect().height < 200) {
        const r = el.getBoundingClientRect();
        fixed.push({tag: el.tagName, cls: (el.className?.toString() ?? '').slice(0, 40), bottom: Math.round(r.bottom), h: Math.round(r.height)});
      }
      if (fixed.length > 6) break;
    }
    return {fixed, h1y: Math.round(h1.getBoundingClientRect().y)};
  });
  console.log(tag, JSON.stringify(m, null, 1));
  await page.close();
}
await measure('http://localhost:3000', '/templates', 'UPSTREAM');
await measure('http://localhost:5199', '/#/templates', 'OURS');
await browser.close();

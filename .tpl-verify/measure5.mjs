import {chromium} from 'playwright';
const browser = await chromium.launch();
async function measure(base, hash, tag) {
  const page = await browser.newPage({viewport: {width: 1440, height: 900}});
  await page.goto(base + hash, {waitUntil: 'commit', timeout: 30000});
  await page.waitForTimeout(7000);
  const m = await page.evaluate(() => {
    const h1 = document.querySelector('h1');
    // walk up from h1 collecting padding of each ancestor
    const chain = [];
    let el = h1;
    for (let i = 0; i < 10 && el; i++) {
      const s = getComputedStyle(el);
      chain.push({
        tag: el.tagName, cls: (el.className?.toString() ?? '').split(' ').slice(0, 2).join(' '),
        pt: s.paddingTop, mw: s.maxWidth, display: s.display, gap: s.gap,
        y: Math.round(el.getBoundingClientRect().y),
      });
      el = el.parentElement;
    }
    return chain;
  });
  console.log(tag);
  for (const c of m) console.log(' ', JSON.stringify(c));
  await page.close();
}
await measure('http://localhost:3000', '/templates', 'UPSTREAM');
await measure('http://localhost:5199', '/#/templates', 'OURS');
await browser.close();

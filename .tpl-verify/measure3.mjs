import {chromium} from 'playwright';
const browser = await chromium.launch();
async function measure(base, hash, tag) {
  const page = await browser.newPage({viewport: {width: 1440, height: 900}});
  await page.goto(base + hash, {waitUntil: 'commit', timeout: 30000});
  await page.waitForTimeout(8000);
  const m = await page.evaluate(() => {
    const h1 = document.querySelector('h1');
    const sub = [...document.querySelectorAll('p, span, div')].find(el => el.textContent?.trim() === 'Ready-to-use page templates to kickstart your project.' && el.children.length === 0);
    const group = document.querySelector('[aria-label="Filter templates by category"]');
    const grid = document.querySelector('.astryx-grid');
    const banner = document.querySelector('[class*=canary], [class*=banner]');
    const y = el => el ? Math.round(el.getBoundingClientRect().y) : null;
    const h = el => el ? Math.round(el.getBoundingClientRect().height) : null;
    // find shell content top: first element below header
    return {
      h1y: y(h1), h1h: h(h1), h1end: y(h1) != null ? y(h1) + h(h1) : null,
      subY: y(sub), subH: h(sub), subEnd: sub ? y(sub) + h(sub) : null,
      groupY: y(group), groupEnd: group ? y(group) + h(group) : null,
      gridY: y(grid),
      bannerH: h(banner),
    };
  });
  console.log(tag, JSON.stringify(m));
  await page.close();
}
await measure('http://localhost:3000', '/templates', 'UPSTREAM');
await measure('http://localhost:5199', '/#/templates', 'OURS');
await browser.close();

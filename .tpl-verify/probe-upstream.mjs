import {chromium} from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
await page.goto('http://localhost:3000/templates', {waitUntil: 'networkidle', timeout: 60000});
await page.waitForTimeout(3500);

const info = await page.evaluate(() => {
  const h1 = document.querySelector('h1');
  // Filter chips
  const group = document.querySelector('[role="group"], [aria-label*="category" i], [aria-label*="Filter" i]');
  const chips = group ? [...group.querySelectorAll('button')].map(b => b.textContent?.trim()) : [];
  // Cards: look at grid children
  const firstH3 = document.querySelector('h3');
  return {
    title: h1?.textContent,
    chips,
    h3count: document.querySelectorAll('h3').length,
    firstH3: firstH3?.textContent,
    bodyClasses: document.body.className,
  };
});
console.log(JSON.stringify(info, null, 2));
await page.screenshot({path: 'upstream-templates-top.png'});
await browser.close();

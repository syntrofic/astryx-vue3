import {chromium} from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
await page.goto('http://localhost:5199/#/templates?preview=ai-chat', {waitUntil: 'commit', timeout: 30000});
await page.waitForTimeout(5000);
const m = await page.evaluate(() => {
  const d = [...document.querySelectorAll('dialog')].find(x => x.open);
  if (!d) return {err: 'no dialog'};
  const links = [...d.querySelectorAll('a')].filter(a => a.textContent?.includes('Playground') || a.getAttribute('aria-label')?.includes('Playground'));
  return links.map(a => {
    const s = getComputedStyle(a);
    return {
      text: a.textContent?.trim(),
      cls: a.className.slice(0, 80),
      color: s.color, bg: s.backgroundColor, w: a.offsetWidth, h: a.offsetHeight,
      html: a.outerHTML.slice(0, 300),
    };
  });
});
console.log(JSON.stringify(m, null, 1));
await browser.close();

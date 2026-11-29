import {chromium} from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
await page.goto('http://localhost:3000/templates', {waitUntil: 'networkidle', timeout: 60000});
await page.waitForTimeout(4000);

// Order of cards via overlay h3 names inside cards
const order = await page.evaluate(() => {
  const cards = [...document.querySelectorAll('.astryx-card')].filter(c => c.querySelector('h3'));
  return cards.map(c => c.querySelector('h3')?.textContent);
});
console.log('CARD ORDER count:', order.length);
console.log(JSON.stringify(order));

// Card DOM structure detail for first card
const structure = await page.evaluate(() => {
  const c = document.querySelector('.astryx-card:has(h3)');
  if (!c) return null;
  function summarize(el, depth) {
    if (depth > 4) return null;
    const kids = [...el.children].map(k => summarize(k, depth + 1)).filter(Boolean);
    const out = {
      tag: el.tagName.toLowerCase(),
      cls: (el.className?.baseVal !== undefined ? '' : el.className)?.split(' ').filter(x => x.startsWith('astryx')).join(' '),
      role: el.getAttribute('role') ?? undefined,
      ariaLabel: el.getAttribute('aria-label') ?? undefined,
      tabindex: el.getAttribute('tabindex') ?? undefined,
    };
    if (kids.length) out.kids = kids;
    if (!el.children.length) out.text = el.textContent?.slice(0, 60);
    return out;
  }
  return summarize(c, 0);
});
console.log('CARD STRUCTURE:', JSON.stringify(structure, null, 1).slice(0, 4000));
await browser.close();

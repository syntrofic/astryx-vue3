import {chromium} from 'playwright';
const browser = await chromium.launch();

async function measure(base, hash, tag) {
  const page = await browser.newPage({viewport: {width: 1440, height: 900}});
  await page.goto(base + hash, {waitUntil: 'commit', timeout: 30000});
  await page.waitForTimeout(8000);
  const m = await page.evaluate(() => {
    const h1 = document.querySelector('h1');
    const sub = h1?.nextElementSibling;
    const group = document.querySelector('[aria-label="Filter templates by category"]');
    const grid = document.querySelector('.astryx-grid');
    const card = document.querySelector('button[aria-label^="Preview "]')?.closest('div[class*=card]') ?? document.querySelector('button[aria-label^="Preview "]');
    const section = grid?.closest('section') ?? h1?.closest('section');
    const r = el => el ? {y: Math.round(el.getBoundingClientRect().y), h: Math.round(el.getBoundingClientRect().height), x: Math.round(el.getBoundingClientRect().x), w: Math.round(el.getBoundingClientRect().width)} : null;
    const cs = el => el ? getComputedStyle(el) : null;
    const scs = cs(section);
    const h1cs = cs(h1);
    return {
      section: r(section),
      sectionPadding: scs ? `${scs.paddingTop}/${scs.paddingBottom}/${scs.paddingLeft}` : null,
      sectionMaxWidth: scs?.maxWidth,
      h1: r(h1),
      h1Font: h1cs ? `${h1cs.fontSize}/${h1cs.fontWeight}/${h1cs.lineHeight}` : null,
      h1Margin: h1cs ? `${h1cs.marginTop}/${h1cs.marginBottom}` : null,
      sub: r(sub),
      group: r(group),
      grid: r(grid),
      card: r(card),
      scrollY: window.scrollY,
    };
  });
  console.log(tag, JSON.stringify(m, null, 1));
  await page.close();
}
await measure('http://localhost:3000', '/templates', 'UPSTREAM');
await measure('http://localhost:5199', '/#/templates', 'OURS');
await browser.close();

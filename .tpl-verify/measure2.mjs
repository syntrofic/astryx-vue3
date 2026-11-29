import {chromium} from 'playwright';
const browser = await chromium.launch();

async function measure(base, hash, tag) {
  const page = await browser.newPage({viewport: {width: 1440, height: 900}});
  await page.goto(base + hash, {waitUntil: 'commit', timeout: 30000});
  await page.waitForTimeout(8000);
  const m = await page.evaluate(() => {
    const h1 = document.querySelector('h1');
    const grid = document.querySelector('.astryx-grid');
    const cardBtn = document.querySelector('button[aria-label^="Preview "]');
    const card = cardBtn?.closest('[class*=astryx-card]');
    const r = el => el ? `${Math.round(el.getBoundingClientRect().y)}+${Math.round(el.getBoundingClientRect().height)}` : null;
    const tile = card?.querySelector('[class*=overlay]') ?? card;
    const header = document.querySelector('header');
    return {
      h1y: r(h1), h1font: h1 ? getComputedStyle(h1).fontSize + '/' + getComputedStyle(h1).fontWeight : null,
      gridY: r(grid),
      cardY: r(card), cardRadius: card ? getComputedStyle(card).borderRadius : null,
      cardOverflow: card ? getComputedStyle(card).overflow : null,
      tileH: tile ? Math.round(tile.getBoundingClientRect().height) : null,
      gridColCount: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : null,
      headerH: header ? Math.round(header.getBoundingClientRect().height) : null,
      headerPos: header ? getComputedStyle(header).position : null,
    };
  });
  console.log(tag, JSON.stringify(m));
  await page.close();
}
await measure('http://localhost:3000', '/templates', 'UPSTREAM');
await measure('http://localhost:5199', '/#/templates', 'OURS');
await browser.close();

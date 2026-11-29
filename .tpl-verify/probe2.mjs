import {chromium} from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
await page.goto('http://localhost:3000/templates', {waitUntil: 'networkidle', timeout: 60000});
await page.waitForTimeout(4000);

// Structural deep-dive
const info = await page.evaluate(() => {
  // find the grid: parent of cards. Cards = ClickableCard -> elements with role/link?
  // ClickableCard renders as <a> or div with click. Let's find elements that contain the thumbnail containers.
  const aspect = [...document.querySelectorAll('div')].filter(d => {
    const s = getComputedStyle(d);
    return s.aspectRatio === '16 / 10' && s.overflow === 'hidden';
  });
  const first = aspect[0];
  const card = first?.closest('a,button,[role="button"]') ?? first?.parentElement?.parentElement;
  const grid = card?.parentElement;
  const gridStyle = grid ? getComputedStyle(grid) : null;
  // order of template slugs in DOM: the overlay content hidden until hover; but card has aria-label "Preview X"
  const cards = aspect.map(d => {
    const host = d.closest('[aria-label]');
    return host?.getAttribute('aria-label') ?? null;
  });
  return {
    tileCount: aspect.length,
    cardTag: card?.tagName,
    cardClass: card?.className?.slice(0, 200),
    cardAriaLabel: card?.getAttribute('aria-label'),
    gridDisplay: gridStyle?.display,
    gridTemplateColumns: gridStyle?.gridTemplateColumns,
    gridGap: gridStyle?.gap,
    gridWidth: grid?.offsetWidth,
    firstLabels: cards.slice(0, 12),
    allLabelsInOrder: cards,
    tileWidth: first?.offsetWidth,
    tileHeight: first?.offsetHeight,
  };
});
console.log(JSON.stringify(info, null, 2));
await browser.close();

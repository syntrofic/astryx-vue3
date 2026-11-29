import {chromium} from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
const errors = [];
page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text().slice(0, 200)); });

await page.goto('http://localhost:5199/#/templates', {waitUntil: 'commit', timeout: 30000});
await page.waitForTimeout(7000);

const state = await page.evaluate(() => {
  const h1 = document.querySelector('h1');
  const group = document.querySelector('[aria-label="Filter templates by category"]');
  const chips = group ? [...group.querySelectorAll('button')].map(b => b.getAttribute('aria-pressed')) : [];
  const chipTexts = group ? [...group.querySelectorAll('button')].map(b => b.textContent?.trim().replace(/(.+)\1$/, '$1')) : [];
  const cards = [...document.querySelectorAll('button[aria-label^="Preview "]')].map(b => b.getAttribute('aria-label')?.replace('Preview ', ''));
  const first = document.querySelector('button[aria-label^="Preview "]')?.closest('.astryx-card') ?? document.querySelector('button[aria-label^="Preview "]')?.parentElement;
  const grid = first?.parentElement;
  const gs = grid ? getComputedStyle(grid) : null;
  return {
    h1: h1?.textContent,
    chipsFound: !!group,
    chipCount: chips.length,
    chipTexts,
    cardCount: cards.length,
    order: cards,
    gridCols: gs?.gridTemplateColumns,
    gridGap: gs?.gap,
  };
});
console.log(JSON.stringify(state, null, 1));
console.log('ERRORS:', errors.slice(0, 5));
await page.screenshot({path: 'ours-gallery.png', fullPage: false});
await browser.close();

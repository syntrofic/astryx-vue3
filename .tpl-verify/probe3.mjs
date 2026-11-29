import {chromium} from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
await page.goto('http://localhost:3000/templates', {waitUntil: 'networkidle', timeout: 60000});
await page.waitForTimeout(4000);

// Order of cards via overlay h3 names inside cards
const order = await page.evaluate(() => {
  // each card is a .astryx-card in the grid; within it, an h3 heading with the template name
  const cards = [...document.querySelectorAll('.astryx-card')].filter(c => c.querySelector('h3'));
  return cards.map(c => {
    const h3 = c.querySelector('h3');
    const overlayButtons = [...c.querySelectorAll('button, a')].map(b => b.textContent?.trim()).filter(Boolean);
    return {name: h3?.textContent, buttons: overlayButtons.slice(0,4)};
  });
});
console.log('CARD ORDER count:', order.length);
console.log(JSON.stringify(order.map(o => o.name), null, 1));
console.log('first card buttons:', JSON.stringify(order[0]?.buttons));

// hover the first card to reveal overlay
const firstCard = page.locator('.astryx-card:has(h3)').first();
await firstCard.hover();
await page.waitForTimeout(600);
await page.screenshot({path: 'upstream-hover.png'});
const overlayInfo = await page.evaluate(() => {
  const c = document.querySelector('.astryx-card h3')?.closest('.astryx-card');
  if (!c) return null;
  const overlay = [...c.querySelectorAll('div')].find(d => {
    const s = getComputedStyle(d);
    return s.position === 'absolute' && s.opacity !== '0' && d.querySelector('h3');
  });
  const scrim = [...c.querySelectorAll('div')].map(d => ({cls: d.className.slice(0,80), bg: getComputedStyle(d).backgroundColor, pos: getComputedStyle(d).position})).filter(x => x.pos === 'absolute').slice(0,5);
  return {scrim, h3style: (() => {const h = c.querySelector('h3'); const s = getComputedStyle(h); return {font: s.fontSize, weight: s.fontWeight, color: s.color};})()};
});
console.log('overlay:', JSON.stringify(overlayInfo, null, 2));

// click Preview button in overlay -> opens dialog
const previewBtn = firstCard.locator('button:has-text("Preview")').first();
await previewBtn.click();
await page.waitForTimeout(2500);
console.log('URL after preview click:', page.url());
const dialogInfo = await page.evaluate(() => {
  const dlg = document.querySelector('dialog[open]');
  if (!dlg) return {found: false, dialogs: document.querySelectorAll('dialog').length};
  const s = getComputedStyle(dlg);
  const heading = dlg.querySelector('h2');
  const buttons = [...dlg.querySelectorAll('button')].map(b => b.getAttribute('aria-label') || b.textContent?.trim()).slice(0, 12);
  const code = dlg.querySelector('code')?.textContent;
  return {
    found: true,
    width: dlg.offsetWidth, height: dlg.offsetHeight,
    borderRadius: s.borderRadius,
    heading: heading?.textContent,
    buttons,
    code,
    ariaLabel: dlg.getAttribute('aria-label'),
    gutterArrows: [...document.querySelectorAll('button')].filter(b => /previous|next/i.test(b.getAttribute('aria-label') ?? '')).map(b => b.getAttribute('aria-label')),
  };
});
console.log('dialog:', JSON.stringify(dialogInfo, null, 2));
await page.screenshot({path: 'upstream-dialog.png'});

// press ArrowRight -> next template
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(1200);
console.log('URL after ArrowRight:', page.url());
// press Escape
await page.keyboard.press('Escape');
await page.waitForTimeout(800);
console.log('URL after Escape:', page.url());
await browser.close();

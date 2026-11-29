import {chromium} from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
await page.goto('http://localhost:5199/#/templates', {waitUntil: 'commit', timeout: 30000});
await page.waitForTimeout(7000);

// 1. Hover first card, click "Open in Playground" in overlay — should navigate, NOT open preview
const box = await page.evaluate(() => {
  const srBtn = document.querySelector('button[aria-label^="Preview "]');
  const card = srBtn.closest('.astryx-card');
  const r = card.getBoundingClientRect();
  return {x: r.x + r.width / 2, y: r.y + r.height / 2};
});
await page.mouse.move(box.x, box.y, {steps: 3});
await page.waitForTimeout(800);
const pgBtn = await page.evaluate(() => {
  const scrim = document.querySelector('.astryx-overlay-scrim');
  const a = [...scrim.querySelectorAll('a')].find(x => x.textContent?.includes('Playground'));
  const r = a.getBoundingClientRect();
  return {x: r.x + r.width / 2, y: r.y + r.height / 2, href: a.getAttribute('href')};
});
console.log('overlay playground btn:', JSON.stringify(pgBtn));
await page.mouse.click(pgBtn.x, pgBtn.y);
await page.waitForTimeout(2500);
const afterNav = await page.evaluate(() => ({
  url: location.hash,
  previewOpen: !![...document.querySelectorAll('dialog')].find(x => x.open),
}));
console.log('after clicking playground link:', JSON.stringify(afterNav));

// 2. Back to templates — open dialog, check focus, close with Esc, check focus return
await page.goto('http://localhost:5199/#/templates', {waitUntil: 'commit', timeout: 15000});
await page.waitForTimeout(5000);
await page.evaluate(() => {
  const srBtn = document.querySelector('button[aria-label^="Preview "]');
  const card = srBtn.closest('.astryx-card');
  const r = card.getBoundingClientRect();
  // click card center via real mouse is complex here — use the card click directly
  srBtn.click();
});
await page.waitForTimeout(2500);
const focus1 = await page.evaluate(() => {
  const d = [...document.querySelectorAll('dialog')].find(x => x.open);
  return {
    open: !!d,
    activeInDialog: d ? d.contains(document.activeElement) : null,
    activeTag: document.activeElement?.tagName,
    activeLabel: document.activeElement?.getAttribute?.('aria-label'),
  };
});
console.log('focus after open:', JSON.stringify(focus1));
await page.keyboard.press('Escape');
await page.waitForTimeout(900);
const focus2 = await page.evaluate(() => ({
  activeTag: document.activeElement?.tagName,
  activeLabel: document.activeElement?.getAttribute?.('aria-label'),
  open: !![...document.querySelectorAll('dialog')].find(x => x.open),
}));
console.log('focus after esc:', JSON.stringify(focus2));
await browser.close();

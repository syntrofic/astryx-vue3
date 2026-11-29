import {chromium} from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
const errors = [];
page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message.slice(0,150)));

await page.goto('http://localhost:5199/#/templates', {waitUntil: 'commit', timeout: 30000});
await page.waitForTimeout(8000);

// 1. Thumbnail rendering: check first tile has live content inside scaler
const thumb = await page.evaluate(() => {
  const tile = document.querySelector('.tpl-thumbnail');
  if (!tile) return {found: false};
  const scaler = tile.querySelector('.tpl-thumbnail__scaler');
  const hasContent = scaler ? scaler.querySelector('.tpl-preview-viewport')?.childElementCount : 0;
  const tileRect = {w: tile.offsetWidth, h: tile.offsetHeight};
  const scalerStyle = scaler ? {transform: getComputedStyle(scaler).transform, width: scaler.offsetWidth} : null;
  const skeletons = document.querySelectorAll('.tpl-thumbnail__skeleton').length;
  const rendered = document.querySelectorAll('.tpl-thumbnail__scaler').length;
  return {found: true, hasScaler: !!scaler, hasContent, tileRect, scalerStyle, skeletons, renderedTiles: rendered};
});
console.log('thumb:', JSON.stringify(thumb));

// 2. Hover overlay
const firstCard = page.locator('.astryx-card:has(button[aria-label^="Preview "])').first();
await firstCard.hover();
await page.waitForTimeout(700);
const overlay = await page.evaluate(() => {
  const scrim = document.querySelector('.astryx-overlay-scrim');
  if (!scrim) return {found: false};
  const s = getComputedStyle(scrim);
  const h3 = scrim.querySelector('h3');
  const buttons = [...scrim.querySelectorAll('button, a')].map(b => ({
    text: b.textContent?.trim(), tag: b.tagName.toLowerCase(), href: b.getAttribute('href') ?? undefined,
  }));
  return {
    found: true,
    bg: s.backgroundColor,
    opacity: s.opacity,
    h3: h3?.textContent,
    h3Color: h3 ? getComputedStyle(h3).color : null,
    buttons,
  };
});
console.log('overlay:', JSON.stringify(overlay));
await page.screenshot({path: 'ours-hover.png'});

// 3. Click Preview button in overlay -> dialog opens
const previewBtn = firstCard.locator('button:has-text("Preview")').first();
await previewBtn.click();
await page.waitForTimeout(3000);
const dlg = await page.evaluate(() => {
  const d = [...document.querySelectorAll('dialog')].find(x => x.open);
  if (!d) return {found: false, url: location.href};
  return {
    found: true,
    url: location.href,
    w: d.offsetWidth, h: d.offsetHeight,
    radius: getComputedStyle(d).borderRadius,
    ariaLabel: d.getAttribute('aria-label'),
    heading: d.querySelector('h2')?.textContent?.trim(),
    arrows: [...document.querySelectorAll('button')].filter(b => /previous|next template/i.test(b.getAttribute('aria-label') ?? '')).length,
    copyBtn: !!([...d.querySelectorAll('button')].find(b => /copy astryx/i.test(b.getAttribute('aria-label') ?? ''))),
    playgroundHref: [...d.querySelectorAll('a')].find(a => a.textContent?.includes('Open in Playground'))?.getAttribute('href'),
    cliCode: [...d.querySelectorAll('code')].find(c => c.textContent?.includes('npx'))?.textContent,
  };
});
console.log('dialog:', JSON.stringify(dlg, null, 1));
await page.screenshot({path: 'ours-dialog.png'});

// 4. keyboard nav
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(1000);
const u1 = page.url();
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(1000);
const u2 = page.url();
await page.keyboard.press('ArrowLeft');
await page.waitForTimeout(1000);
const u3 = page.url();
console.log('nav urls:', u1, '|', u2, '|', u3);

// 5. Escape closes + strips param
await page.keyboard.press('Escape');
await page.waitForTimeout(1000);
console.log('after esc:', page.url());
console.log('ERRORS:', errors.slice(0, 5));
await browser.close();

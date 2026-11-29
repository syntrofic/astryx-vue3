import {chromium} from 'playwright';
const browser = await chromium.launch();
async function cap(base, hash, tag) {
  const page = await browser.newPage({viewport: {width: 1440, height: 900}});
  await page.goto(base + hash, {waitUntil: 'commit', timeout: 30000});
  await page.waitForTimeout(8000);
  const box = await page.evaluate(() => {
    const srBtn = document.querySelector('button[aria-label^="Preview "]');
    const card = srBtn.closest('.astryx-card');
    const r = card.getBoundingClientRect();
    return {x: r.x + r.width / 2, y: r.y + r.height / 2};
  });
  await page.mouse.move(box.x, box.y, {steps: 5});
  await page.waitForTimeout(1000);
  // crop screenshot to first card region
  const clip = await page.evaluate(() => {
    const srBtn = document.querySelector('button[aria-label^="Preview "]');
    const card = srBtn.closest('.astryx-card');
    const r = card.getBoundingClientRect();
    return {x: Math.max(0, r.x - 10), y: Math.max(0, r.y - 10), width: r.width + 20, height: r.height + 20};
  });
  await page.screenshot({path: `${tag}-hovercard.png`, clip});
  const st = await page.evaluate(() => {
    const scrim = document.querySelector('.astryx-overlay-scrim');
    return {opacity: scrim ? getComputedStyle(scrim).opacity : 'none'};
  });
  console.log(tag, 'scrim opacity:', JSON.stringify(st));
  await page.close();
}
await cap('http://localhost:3000', '/templates', 'up');
await cap('http://localhost:5199', '/#/templates', 'me');
await browser.close();

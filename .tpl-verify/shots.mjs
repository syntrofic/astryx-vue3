import {chromium} from 'playwright';
const browser = await chromium.launch();

async function capture(base, hash, tag) {
  const page = await browser.newPage({viewport: {width: 1440, height: 900}});
  try {
    await page.goto(base + hash, {waitUntil: 'commit', timeout: 30000});
    await page.waitForTimeout(9000);
    await page.screenshot({path: `${tag}-gallery.png`});
    const card = page.locator('button[aria-label^="Preview "]').first();
    await card.hover({timeout: 8000}).catch(e => console.log(tag, 'hover fail', e.message.slice(0, 80)));
    await page.waitForTimeout(800);
    await page.screenshot({path: `${tag}-hover.png`});
    await page.evaluate(() => { document.querySelector('button[aria-label^="Preview "]')?.click(); });
    await page.waitForTimeout(3500);
    await page.screenshot({path: `${tag}-dialog.png`});
  } catch (e) {
    console.log(tag, 'error:', e.message.slice(0, 120));
  }
  await page.close();
}

await capture('http://localhost:3000', '/templates', 'up');
await capture('http://localhost:5199', '/#/templates', 'me');
await browser.close();
console.log('done');

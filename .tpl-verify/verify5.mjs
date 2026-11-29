import {chromium} from 'playwright';
const browser = await chromium.launch();

async function hoverShot(base, hash, tag) {
  const page = await browser.newPage({viewport: {width: 1440, height: 900}});
  await page.goto(base + hash, {waitUntil: 'commit', timeout: 30000});
  await page.waitForTimeout(8000);
  // move mouse to center of first card
  const box = await page.evaluate(() => {
    const b = document.querySelector('button[aria-label^="Preview "]');
    const r = b.getBoundingClientRect();
    return {x: r.x + r.width / 2, y: r.y + r.height / 2};
  });
  await page.mouse.move(box.x, box.y);
  await page.waitForTimeout(900);
  await page.screenshot({path: `${tag}-hover2.png`});
  // measure overlay buttons
  const ob = await page.evaluate(() => {
    const scrim = document.querySelector('.astryx-overlay-scrim');
    if (!scrim) return {found: false};
    const vis = getComputedStyle(scrim).opacity;
    const btns = [...scrim.querySelectorAll('button, a')].map(b => {
      const s = getComputedStyle(b);
      return {text: b.textContent?.trim(), color: s.color, bg: s.backgroundColor, h: b.offsetHeight};
    });
    const h3 = scrim.querySelector('h3');
    const desc = scrim.querySelector('p, span:not(:empty)');
    return {
      opacity: vis,
      scrimRadius: getComputedStyle(scrim).borderRadius,
      btns,
      h3: h3 ? {font: getComputedStyle(h3).fontSize + '/' + getComputedStyle(h3).fontWeight, color: getComputedStyle(h3).color} : null,
    };
  });
  console.log(tag, 'overlay:', JSON.stringify(ob));
  await page.close();
}
await hoverShot('http://localhost:3000', '/templates', 'up');
await hoverShot('http://localhost:5199', '/#/templates', 'me');

// verify dialog primary button fix
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
await page.goto('http://localhost:5199/#/templates?preview=ai-chat', {waitUntil: 'commit', timeout: 30000});
await page.waitForTimeout(4500);
const fix = await page.evaluate(() => {
  const d = [...document.querySelectorAll('dialog')].find(x => x.open);
  const a = d && [...d.querySelectorAll('a')].find(x => x.textContent?.includes('Playground'));
  return a ? {color: getComputedStyle(a).color, bg: getComputedStyle(a).backgroundColor} : {err: 'no btn'};
});
console.log('dialog primary btn after fix:', JSON.stringify(fix));
await page.close();
await browser.close();

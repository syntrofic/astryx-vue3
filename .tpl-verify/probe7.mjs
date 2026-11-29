import {chromium} from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
await page.goto('http://localhost:3000/templates?preview=login-card', {waitUntil: 'domcontentloaded', timeout: 60000});
await page.waitForTimeout(9000);

const state = await page.evaluate(() => {
  const dlg = [...document.querySelectorAll('dialog')].find(d => d.open);
  if (!dlg) return {found: false, url: location.href};
  // Full chrome scan: footer region contents
  const codes = [...dlg.querySelectorAll('code')].filter(c => c.textContent?.includes('npx')).map(c => c.textContent);
  const cliLabel = [...dlg.querySelectorAll('*')].find(e => e.children.length === 0 && e.textContent?.trim() === 'Astryx CLI');
  // buttons in dialog but not inside the preview frame. The preview frame has border + overflow auto.
  const frame = [...dlg.querySelectorAll('div')].find(d => {
    const s = getComputedStyle(d);
    return s.overflowY === 'auto' || (s.borderWidth !== '0px' && s.overflow === 'auto');
  });
  const allButtons = [...dlg.querySelectorAll('button, a')];
  const chromeButtons = allButtons.filter(b => !frame?.contains(b)).map(b => ({
    label: b.getAttribute('aria-label') ?? b.textContent?.trim(),
    tag: b.tagName.toLowerCase(),
    href: b.getAttribute('href') ?? undefined,
  }));
  // Look for any code/source toggle
  const texts = [...dlg.querySelectorAll('button')].map(b => b.textContent?.trim());
  return {
    found: true,
    url: location.href,
    rect: {w: dlg.offsetWidth, h: dlg.offsetHeight},
    radius: getComputedStyle(dlg).borderRadius,
    codes,
    hasCliLabel: !!cliLabel,
    chromeButtons,
    frameExists: !!frame,
  };
});
console.log(JSON.stringify(state, null, 2));
await page.screenshot({path: 'upstream-dialog-login-card.png'});

// keyboard: ArrowRight x2, then check URL, then ArrowLeft, then Escape
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(900);
const u1 = page.url();
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(900);
const u2 = page.url();
await page.keyboard.press('ArrowLeft');
await page.waitForTimeout(900);
const u3 = page.url();
console.log('nav URLs:', u1, '|', u2, '|', u3);

// check focus return: Escape and see activeElement
await page.keyboard.press('Escape');
await page.waitForTimeout(800);
console.log('after esc url:', page.url());
await browser.close();

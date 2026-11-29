import {chromium} from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
await page.goto('http://localhost:3000/templates?preview=login', {waitUntil: 'domcontentloaded', timeout: 60000});
await page.waitForTimeout(8000);

const state = await page.evaluate(() => {
  const dialogs = [...document.querySelectorAll('dialog')].map(d => ({
    open: d.open,
    width: d.offsetWidth,
    height: d.offsetHeight,
    ariaLabel: d.getAttribute('aria-label'),
  }));
  return {url: location.href, dialogs};
});
console.log(JSON.stringify(state, null, 2));
await page.screenshot({path: 'upstream-deeplink.png'});

// Now inspect footer structure in detail
const detail = await page.evaluate(() => {
  const dlg = document.querySelector('dialog[open]');
  if (!dlg) return null;
  // The footer: find element containing the CLI command text
  const code = [...dlg.querySelectorAll('code')].find(c => c.textContent?.includes('npx @astryxdesign/cli'));
  const footerChain = [];
  let el = code;
  while (el && el !== dlg) {
    footerChain.push({
      tag: el.tagName.toLowerCase(),
      cls: (typeof el.className === 'string' ? el.className : '').split(' ').filter(x => x.startsWith('astryx')).join(' '),
      role: el.getAttribute('role') ?? undefined,
    });
    el = el.parentElement;
  }
  // all buttons in the footer region (outside the preview frame)
  return {
    commandText: code?.textContent,
    chain: footerChain,
    dlgRect: {w: dlg.offsetWidth, h: dlg.offsetHeight},
    dlgStyle: {
      borderRadius: getComputedStyle(dlg).borderRadius,
      maxHeight: getComputedStyle(dlg).maxHeight,
    },
  };
});
console.log(JSON.stringify(detail, null, 2));

// check footer buttons (copy + open in playground)
const footerButtons = await page.evaluate(() => {
  const dlg = document.querySelector('dialog[open]');
  if (!dlg) return null;
  const copyBtn = [...dlg.querySelectorAll('button')].find(b => /copy astryx/i.test(b.getAttribute('aria-label') ?? ''));
  const playgroundLink = [...dlg.querySelectorAll('a')].find(a => a.textContent?.includes('Open in Playground'));
  // source view? look for any 'code' toggle button in dialog chrome
  const allLabels = [...dlg.querySelectorAll(':scope > div button, :scope > div a')].map(b => b.getAttribute('aria-label') ?? b.textContent?.trim()).slice(0, 20);
  return {
    copyExists: !!copyBtn,
    playgroundHref: playgroundLink?.getAttribute('href'),
    chromeLabels: allLabels,
  };
});
console.log(JSON.stringify(footerButtons, null, 2));
await browser.close();

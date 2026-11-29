import {chromium} from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
await page.goto('http://localhost:3000/templates?preview=login', {waitUntil: 'networkidle', timeout: 60000});
await page.waitForTimeout(4000);

const footerInfo = await page.evaluate(() => {
  const dlg = document.querySelector('dialog[open]');
  if (!dlg) return {found: false};
  // footer = last LayoutFooter — look for the install command region
  const codes = [...dlg.querySelectorAll('code')].map(c => c.textContent);
  // identify the dialog chrome footer: direct children chain of dialog
  const inner = dlg.firstElementChild;
  function tree(el, depth) {
    if (depth > 5) return null;
    const astryx = (typeof el.className === 'string' ? el.className : '').split(' ').filter(x => x.startsWith('astryx')).join(' ');
    const node = {
      tag: el.tagName.toLowerCase(),
      cls: astryx || undefined,
      text: el.children.length === 0 ? el.textContent?.slice(0, 80) : undefined,
      aria: el.getAttribute('aria-label') ?? undefined,
    };
    const kids = [...el.children].map(k => tree(k, depth + 1)).filter(Boolean);
    if (kids.length) node.kids = kids;
    return node;
  }
  return {found: true, codes: codes.slice(0, 6), tree: tree(dlg, 0)};
});
console.log(JSON.stringify(footerInfo, null, 1).slice(0, 7000));
await browser.close();

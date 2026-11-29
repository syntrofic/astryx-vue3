import {chromium} from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
await page.goto('http://localhost:3000/templates', {waitUntil: "commit", timeout: 60000});
await page.waitForTimeout(7000);

// 1. Filter chip structure + behavior
const chips = await page.evaluate(() => {
  const group = document.querySelector('[role="group"][aria-label*="Filter"], div[aria-label="Filter templates by category"]');
  if (!group) return {found: false};
  const s = getComputedStyle(group);
  const btns = [...group.querySelectorAll('button')].map(b => ({
    text: b.textContent?.trim().replace(/(.+)\1$/, '$1'),
    pressed: b.getAttribute('aria-pressed'),
    cls: (typeof b.className === 'string' ? b.className : '').split(' ').filter(c => c.startsWith('astryx')).join(' '),
  }));
  return {found: true, role: group.getAttribute('role'), ariaLabel: group.getAttribute('aria-label'), display: s.display, flexWrap: s.flexWrap, justifyContent: s.justifyContent, btns: btns.slice(0, 3), count: btns.length};
});
console.log('chips:', JSON.stringify(chips, null, 1));

// click Dashboard chip
const dash = page.locator('div[aria-label="Filter templates by category"] button', {hasText: 'Dashboard'}).first();
await dash.click();
await page.waitForTimeout(800);
const afterFilter = await page.evaluate(() => {
  const cards = [...document.querySelectorAll('button[aria-label^="Preview "]')].map(b => b.getAttribute('aria-label'));
  return {count: cards.length, first: cards.slice(0, 8)};
});
console.log('after Dashboard filter:', JSON.stringify(afterFilter));
// click again -> deselect?
await dash.click();
await page.waitForTimeout(800);
const afterDeselect = await page.evaluate(() => {
  const cards = [...document.querySelectorAll('button[aria-label^="Preview "]')].map(b => b.getAttribute('aria-label'));
  return {count: cards.length};
});
console.log('after deselect:', JSON.stringify(afterDeselect));

// 2. All-card order via aria-labels (clean method!)
const order = await page.evaluate(() =>
  [...document.querySelectorAll('button[aria-label^="Preview "]')].map(b => b.getAttribute('aria-label').replace('Preview ', ''))
);
console.log('GALLERY ORDER (' + order.length + '):', JSON.stringify(order));

// 3. overlay layout detail: hover first card
await page.locator('.astryx-card:has(button[aria-label^="Preview "])').first().hover();
await page.waitForTimeout(700);
const overlayDetail = await page.evaluate(() => {
  const scrim = document.querySelector('.astryx-overlay-scrim');
  if (!scrim) return null;
  const s = getComputedStyle(scrim);
  const inner = scrim.querySelector('[role="presentation"]');
  const si = inner ? getComputedStyle(inner) : null;
  const h3 = scrim.querySelector('h3');
  const text = scrim.querySelector('h3 + p, h3 ~ p, p');
  return {
    scrimBg: s.backgroundColor ?? s.background,
    scrimPosition: s.position,
    scrimInset: [s.top, s.left, s.right, s.bottom],
    scrimOpacity: s.opacity,
    scrimTransition: s.transitionProperty,
    innerPadding: si?.padding,
    innerJustify: si?.justifyContent,
    innerPosition: si?.position,
    h3Color: h3 ? getComputedStyle(h3).color : null,
    descClamp: text ? getComputedStyle(text).webkitLineClamp ?? getComputedStyle(text)['-webkit-line-clamp'] : null,
    buttons: [...scrim.querySelectorAll('a,button')].map(b => ({
      text: b.textContent?.trim(),
      tag: b.tagName.toLowerCase(),
      href: b.getAttribute('href') ?? undefined,
      cls: (typeof b.className === 'string' ? b.className : '').split(' ').filter(c => c.startsWith('astryx')).slice(0, 3).join(' '),
    })),
  };
});
console.log('overlay:', JSON.stringify(overlayDetail, null, 1));
await browser.close();

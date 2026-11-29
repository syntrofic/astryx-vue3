import {chromium} from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
await page.goto('http://localhost:5199/#/templates', {waitUntil: 'networkidle', timeout: 30000});
await page.waitForTimeout(2500);
const state = await page.evaluate(() => ({
  h1: document.querySelector('h1')?.textContent,
  tileCount: document.querySelectorAll('.s-template-tile').length,
  url: location.href,
}));
console.log('templates page:', JSON.stringify(state));
await page.screenshot({path: 'ours-templates-before.png'});

// does playground query route work?
await page.goto('http://localhost:5199/#/playground?template=login', {waitUntil: 'domcontentloaded', timeout: 30000});
await page.waitForTimeout(3000);
const pg = await page.evaluate(() => ({
  h1: document.querySelector('h1')?.textContent,
  bodyClass: document.body.className,
  text: document.body.innerText.slice(0, 120),
}));
console.log('playground?template=login:', JSON.stringify(pg));
await browser.close();

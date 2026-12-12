// Verify both distributions exactly as a consumer receives them. No workspace
// imports are allowed in either application, including the React JSX build.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {extname, join, resolve, sep} from 'node:path';
import {chromium} from 'playwright';
import {build} from 'vite';
import {output, root, sha256, themes, version} from './github-shared.mjs';

const input = process.argv[2] ? resolve(process.argv[2]) : output;
const app = realpathSync(mkdtempSync(join(tmpdir(), 'astryx-renderers-')));
const vendor = join(app, 'vendor');
const web = join(app, 'web');
const read = path => readFileSync(path, 'utf8');

function extract(name, sums) {
  const archive = name + '-v' + version + '.tar.gz';
  const path = join(input, archive);
  assert.equal(read(join(input, sums)).trim(), sha256(path) + '  ' + archive);
  execFileSync('tar', ['-xzf', path, '-C', vendor]);
  return join(vendor, name);
}

async function bundleReact(react) {
  for (const peer of ['react', 'react-dom', '@stylexjs/stylex']) {
    const source = realpathSync(join(root, '.reference/node_modules', peer));
    symlinkSync(source, join(app, 'node_modules', peer), process.platform === 'win32' ? 'junction' : 'dir');
  }
  writeFileSync(join(app, 'package.json'), '{"private":true,"type":"module"}');
  execFileSync(process.execPath, [join(react, 'link.mjs')], {cwd: app});
  writeFileSync(join(app, 'index.html'), `<!doctype html><html lang="en">
    <head><meta charset="utf-8"><!--theme--></head>
    <body><main id="app"></main><script type="module" src="./index.jsx"></script></body></html>`);
  writeFileSync(join(app, 'index.jsx'), `
    import React, {useState} from 'react';
    import {createRoot} from 'react-dom/client';
    import {Button, Theme} from '@astryxdesign/core';
    ${themes.map(name => `import {${name}Theme} from '@astryxdesign/theme-${name}/built';`).join('\n')}
    const themes = {${themes.map(name => name + 'Theme').join(',')}};
    const params = new URLSearchParams(location.search);
    function Demo() {
      const [count, setCount] = useState(0);
      return <Theme theme={themes[params.get('theme') + 'Theme']} mode={params.get('mode')}>
        <Button variant="primary" label={'Clicks: ' + count} onClick={() => setCount(n => n + 1)} />
      </Theme>;
    }
    createRoot(document.getElementById('app')).render(<Demo/>);`);
  await build({root: app, configFile: false, logLevel: 'error', build: {outDir: web}});
}

const mime = {'.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf'};
async function check(browser, renderer, bundle, name, mode) {
  const page = await browser.newPage({viewport: {width: 760, height: 420}, reducedMotion: 'reduce'});
  const errors = [];
  const isVue = renderer === 'vue';
  const html = isVue ? read(join(bundle, 'browser.html')).replaceAll('neutral', name)
    .replace("mode: 'system'", "mode: '" + mode + "'") :
    read(join(web, 'index.html')).replace('<!--theme-->', [
      'core/src/reset.css', 'core/dist/astryx.css', 'theme-' + name + '/fonts.css',
      'theme-' + name + '/dist/theme.css',
    ].map(path => '<link rel="stylesheet" href="./node_modules/@astryxdesign/' + path + '">').join(''));
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    const directory = isVue || url.pathname.startsWith('/node_modules/@astryxdesign/') ? bundle : web;
    const path = resolve(directory, '.' + decodeURIComponent(url.pathname));
    if (url.origin !== 'https://offline.test' || !path.startsWith(directory + sep)) {
      errors.push('Unexpected request ' + url.href);
      return route.abort();
    }
    if (url.pathname === '/index.html') return route.fulfill({contentType: 'text/html', body: html});
    return route.fulfill({path, contentType: mime[extname(path)]});
  });
  try {
    await page.goto('https://offline.test/index.html?theme=' + name + '&mode=' + mode);
    const button = page.getByRole('button', {name: 'Clicks: 0'});
    await button.waitFor();
    await page.evaluate(() => document.fonts.ready);
    const metrics = await button.evaluate(el => {
      const css = getComputedStyle(el);
      const {width, height} = el.getBoundingClientRect();
      return {theme: el.closest('[data-astryx-theme]')?.getAttribute('data-astryx-theme'),
        mode: css.colorScheme, bg: css.backgroundColor, fg: css.color, font: css.fontFamily, width, height};
    });
    assert.equal(metrics.theme, name);
    assert.equal(metrics.mode, mode);
    assert(metrics.height > 0 && metrics.width > 0);
    const hash = createHash('sha256').update(await button.screenshot({animations: 'disabled'})).digest('hex');
    await button.click();
    await page.getByRole('button', {name: 'Clicks: 1'}).waitFor();
    assert.deepEqual(errors, []);
    return {...metrics, hash};
  } finally {
    await page.close();
  }
}

let browser;
try {
  mkdirSync(vendor);
  mkdirSync(join(app, 'node_modules', '@stylexjs'), {recursive: true});
  const vue = extract('astryx-vue3', 'SHA256SUMS');
  const react = extract('astryx-react', 'REACT-SHA256SUMS');
  await bundleReact(react);
  browser = await chromium.launch({args: ['--disable-partial-raster', '--force-color-profile=srgb']});
  for (const name of themes) {
    for (const mode of ['light', 'dark']) {
      const upstream = await check(browser, 'react', react, name, mode);
      const actual = await check(browser, 'vue', vue, name, mode);
      assert.deepEqual(actual, upstream);
      console.log(name, mode, actual.hash);
    }
  }
  console.log('14 identical button screenshots and 28 offline clicks across both archives.');
} finally {
  await browser?.close();
  rmSync(app, {recursive: true, force: true});
}

// Browser-facing acceptance for the standalone theme editor publish chain.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {chromium} from 'playwright';
import {
  defaultSettings,
  expectedFullSheet,
  expectedSection,
  fixture,
  inspectOverlayOpenHtml,
  inspectSheetHtml,
  previewScript,
  readGeneratedHtml,
  readPng,
  registryScript,
  repo,
  requiredOverlayCaptureSamples,
  run,
  sheetSections,
  sheetFixtureAssetBoundary,
  syncScript,
  writeSettings,
} from './theme-editor-acceptance-utils.mjs';

function validatePackedHtml(file, slug, heading) {
  const html = readGeneratedHtml(file);
  assert.ok(html.length > 500_000, `${path.basename(file)} should be a self-contained application bundle`);
  assert.ok(html.includes(`<title>${slug}: ${heading}</title>`), `${path.basename(file)} should name its preview`);
  assert.ok(html.includes('<div id="app"></div>'), `${path.basename(file)} should contain the mount point`);
  assert.ok(html.includes('<script type="module">'), `${path.basename(file)} should inline its JavaScript`);
  assert.ok(html.includes('<style>'), `${path.basename(file)} should inline its CSS`);
  assert.doesNotMatch(html, /<script[^>]+\bsrc=/, `${path.basename(file)} should not reference external JavaScript`);
  assert.doesNotMatch(html, /<link[^>]+\brel=["']stylesheet/, `${path.basename(file)} should not reference external CSS`);
}

function validateSheetFiles(themeDirectory, section) {
  for (const artifact of [`sheet-${section}.html`, `sheet-${section}.png`, `sheet-${section}-dark.png`]) {
    assert.ok(fs.existsSync(path.join(themeDirectory, artifact)), artifact);
  }
  validatePackedHtml(path.join(themeDirectory, `sheet-${section}.html`), 'min', section);
  const light = readPng(path.join(themeDirectory, `sheet-${section}.png`));
  const dark = readPng(path.join(themeDirectory, `sheet-${section}-dark.png`));
  assert.ok(!light.bytes.equals(dark.bytes), `${section} light and dark screenshots should differ`);
  return {light, dark};
}

function validateOverlayOpenMarkup(info, label) {
  assert.equal(info.scripts, 0, `${label} open markup should be static and scriptless`);
  assert.equal(info.dataTheme, label, `${label} open markup should record its color scheme`);
  const byParent = new Map(info.containers.map(container => [container.parent, container]));
  const missing = requiredOverlayCaptureSamples.filter(sample => !byParent.has(sample));
  assert.deepEqual(missing, [], `${label} open markup is missing required layer captures`);
  assert.ok(info.containers.length >= requiredOverlayCaptureSamples.length,
    `${label} should retain at least the required overlay sample set`);
  assert.ok(info.totalLayers >= requiredOverlayCaptureSamples.length + 1,
    `${label} should retain nested layer markup as well as single layers`);
  assert.ok((byParent.get('DropdownMenu submenu')?.layers ?? 0) >= 2,
    `${label} should retain both the parent menu and its submenu`);
  assert.equal(byParent.get('MobileNav open')?.tags[0], 'dialog',
    `${label} should retain MobileNav as real dialog top-layer markup`);
  const classes = info.containers.flatMap(container => container.classes).join('\n');
  assert.match(classes, /astryx-dropdown-menu__popover-viewport/, `${label} should retain menu surface markup`);
  assert.match(classes, /astryx-layer__root/, `${label} should retain positioned layer roots`);
  assert.match(classes, /astryx-tooltip/, `${label} should retain tooltip markup`);
  assert.ok(info.containers.every(container => container.textLength > 0 || container.parent === 'TabMenu'),
    `${label} layer snapshots should retain readable content`);
}

test('theme editor publish chain writes and renders all nine sheet sections end to end', {timeout: 300_000}, async t => {
  const cwd = fixture(t);
  writeSettings(cwd);

  const sync = run(syncScript, cwd, ['min', '--compile', '--from-settings', '--register', '--json']);
  assert.equal(sync.status, 0, sync.stderr || sync.stdout);
  assert.equal(JSON.parse(sync.stdout).upToDate, true);
  const cssBefore = fs.readFileSync(path.join(cwd, 'themes/min/min.css'), 'utf8');

  const add = run(registryScript, cwd, ['add', '--theme', 'min']);
  assert.equal(add.status, 0, add.stderr || add.stdout);
  const added = JSON.parse(add.stdout);
  assert.equal(added.theme, 'min');
  assert.deepEqual(added.pages.map(page => page.id), ['overview', 'components']);
  assert.ok(fs.existsSync(path.join(cwd, 'src/theme-preview.json')));

  const list = run(registryScript, cwd, ['list']);
  assert.equal(list.status, 0, list.stderr || list.stdout);
  assert.deepEqual(JSON.parse(list.stdout), added);

  const preview = run(previewScript, cwd, ['min', '--static', '--png']);
  assert.equal(preview.status, 0, preview.stderr || preview.stdout);
  const themeDirectory = path.join(cwd, 'themes/min');
  for (const artifact of ['preview.html', 'preview.png', 'preview-dark.png']) {
    assert.ok(fs.existsSync(path.join(themeDirectory, artifact)), artifact);
  }
  validatePackedHtml(path.join(themeDirectory, 'preview.html'), 'min', 'sample page');
  const previewLight = readPng(path.join(themeDirectory, 'preview.png'));
  const previewDark = readPng(path.join(themeDirectory, 'preview-dark.png'));
  assert.ok(!previewLight.bytes.equals(previewDark.bytes), 'sample-page light and dark screenshots should differ');

  assert.deepEqual(sheetSections, ['actions', 'inputs', 'selection', 'navigation', 'feedback', 'data', 'containers', 'overlays', 'pages'],
    'the extracted catalog should keep the nine fixed editor sheet sections in order');

  const browser = await chromium.launch();
  try {
    for (const section of sheetSections) {
      const sheet = run(previewScript, cwd, ['min', '--sheet', '--section', section, '--png']);
      assert.equal(sheet.status, 0, sheet.stderr || sheet.stdout);
      validateSheetFiles(themeDirectory, section);

      const expected = expectedSection(section);
      const dom = await inspectSheetHtml(browser, path.join(themeDirectory, `sheet-${section}.html`));
      assert.deepEqual(dom.errors, [], `${section} browser errors`);
      assert.deepEqual(dom.assetFailures.filter(url => url !== sheetFixtureAssetBoundary), [],
        `${section} should not miss assets outside the documented Lightbox public-file boundary`);
      assert.deepEqual(dom.sections, [expected.title], `${section} section title`);
      assert.deepEqual(dom.cellNames, expected.names, `${section} should render every catalog cell in catalog order`);
      assert.equal(dom.cells, expected.names.length, `${section} rendered cell count`);
      assert.equal(dom.items, expected.items, `${section} rendered item count`);
      assert.equal(dom.visibleItems, expected.items, `${section} visibly rendered item count`);
      assert.equal(dom.fallbacks, 0, `${section} should not need fallback placeholders`);
      assert.deepEqual(dom.unavailable, [], `${section} should not reference unavailable Vue components`);
      t.diagnostic(`sheet ${section}: ${dom.cells}/${expected.names.length} cells and ${dom.items}/${expected.items} items rendered in Chromium; light+dark PNG artifacts valid`);

      if (section !== 'overlays') continue;
      const warnings = [...sheet.stderr.matchAll(/^Could not capture these open samples: (.*)\.$/gm)]
        .map(match => match[1]);
      assert.deepEqual([...new Set(warnings.filter(sample => sample !== 'Overlay'))], [],
        'only the inline media Overlay sample may be unavailable as a top-layer capture');
      for (const [file, label] of [
        ['sheet-overlays-open.html', 'light'],
        ['sheet-overlays-open-dark.html', 'dark'],
      ]) {
        assert.ok(fs.existsSync(path.join(themeDirectory, file)), file);
        const open = await inspectOverlayOpenHtml(browser, path.join(themeDirectory, file));
        validateOverlayOpenMarkup(open, label);
        t.diagnostic(`overlay ${label}: ${open.containers.length}/${requiredOverlayCaptureSamples.length} required capture groups and ${open.totalLayers} frozen top layers retained`);
      }
    }
  } finally {
    await browser.close();
  }

  const remove = run(registryScript, cwd, ['remove', 'overview']);
  assert.equal(remove.status, 0, remove.stderr || remove.stdout);
  assert.deepEqual(JSON.parse(remove.stdout).pages.map(page => page.id), ['components']);

  // A bare `--check` does not publish, but it is still the editor build check:
  // it compiles the current settings/source in memory, so an invalid
  // handwritten value is a diagnostic failure and leaves the previously built
  // output byte-identical.
  const invalid = defaultSettings();
  invalid.push({source: 'token', thing: '--spacing-4', value: 'calc(var(--spacign-2) * 2)'});
  writeSettings(cwd, invalid);
  const check = run(syncScript, cwd, ['min', '--check', '--json']);
  assert.equal(check.status, 1, 'bare --check should surface the settings diagnostic');
  // Astryx 0.7.17 themeEditSet probe of this very typo: the first line is
  // `--spacign-2 is not a design token, so var(--spacign-2) would read
  // nothing.` — the near token --spacing-2 is a bare suggestion in the
  // fixed CLI, never a "Did you mean" in the message, and a typo is no
  // documented reading, so no var() repair is offered.
  assert.match(check.stderr, /--spacign-2 is not a design token, so var\(--spacign-2\) would read nothing\./);
  assert.equal(fs.readFileSync(path.join(cwd, 'themes/min/min.css'), 'utf8'), cssBefore,
    'a refused compile-backed check must not replace built artifacts');
});

function fileState(file) {
  return {
    file,
    bytes: fs.existsSync(file) ? fs.readFileSync(file) : undefined,
  };
}

function restoreFileState(state) {
  if (state.bytes) fs.writeFileSync(state.file, state.bytes);
  else fs.rmSync(state.file, {force: true});
}

async function buildPlaygroundProduction(app, outDir) {
  const {build, loadConfigFromFile} = await import('vite');
  const loaded = await loadConfigFromFile(
    {command: 'build', mode: 'production'},
    path.join(app, 'vite.config.ts'),
    app,
  );
  if (!loaded) throw new Error('Could not load the playground Vite configuration.');
  await build({
    ...loaded.config,
    root: app,
    configFile: false,
    logLevel: 'error',
    build: {
      ...loaded.config.build,
      outDir,
      emptyOutDir: true,
      rolldownOptions: {
        ...loaded.config.build?.rolldownOptions,
        input: path.join(app, 'index.html'),
      },
    },
  });
  if (!fs.existsSync(path.join(outDir, 'index.html'))) {
    throw new Error('The production playground build did not write index.html.');
  }
}

const staticTypes = new Map([
  ['.css', 'text/css; charset=utf-8'], ['.gif', 'image/gif'], ['.html', 'text/html; charset=utf-8'],
  ['.jpeg', 'image/jpeg'], ['.jpg', 'image/jpeg'], ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'], ['.mp4', 'video/mp4'], ['.png', 'image/png'],
  ['.svg', 'image/svg+xml; charset=utf-8'], ['.txt', 'text/plain; charset=utf-8'],
  ['.webp', 'image/webp'], ['.woff', 'font/woff'], ['.woff2', 'font/woff2'], ['.xml', 'application/xml; charset=utf-8'],
]);

async function startStaticServer(directory) {
  const root = fs.realpathSync(directory);
  const server = http.createServer((request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://playground.local').pathname);
      const relative = path.posix.normalize(pathname).replace(/^\/+/, '');
      let file = path.resolve(root, relative || 'index.html');
      if (!file.startsWith(root + path.sep)) {
        response.writeHead(403).end();
        return;
      }
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        if (path.extname(relative)) {
          response.writeHead(404).end('Not found\n');
          return;
        }
        file = path.join(root, 'index.html');
      }
      response.writeHead(200, {'Content-Type': staticTypes.get(path.extname(file)) ?? 'application/octet-stream'});
      if (request.method === 'HEAD') response.end();
      else fs.createReadStream(file).pipe(response);
    } catch (error) {
      response.writeHead(500).end(error instanceof Error ? error.message : String(error));
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const {port} = server.address();
  return {
    url: `http://127.0.0.1:${port}/`,
    async stop() {
      await new Promise(resolve => {
        server.close(resolve);
        server.closeAllConnections?.();
      });
    },
  };
}

test('real Playground production build renders a registered theme and supports navigation and mode switching', {timeout: 300_000}, async t => {
  const app = path.join(repo, 'apps/playground');
  const slug = 'preview-acceptance';
  const themePreview = fileState(path.join(app, 'src/theme-preview.json'));
  const registry = fileState(path.join(app, 'src/syntrofic-themes.js'));
  const sourceDirectory = path.join(app, 'themes', slug);
  const copyDirectory = path.join(app, 'src/themes', slug);
  const themesParentExisted = fs.existsSync(path.join(app, 'themes'));
  const copiedThemesParentExisted = fs.existsSync(path.join(app, 'src/themes'));
  const viteTempDirectory = path.join(app, 'node_modules/.vite-temp');
  const viteTempExisted = fs.existsSync(viteTempDirectory);
  assert.ok(!fs.existsSync(sourceDirectory), `${sourceDirectory} must be free for the acceptance theme`);
  assert.ok(!fs.existsSync(copyDirectory), `${copyDirectory} must be free for the acceptance theme`);
  assert.ok(!fs.existsSync(path.join(app, 'src/syntrofic-themes.ts')),
    'the acceptance currently covers the playground JavaScript theme registry shape');

  let server;
  let browser;
  let buildRoot;
  try {
    fs.mkdirSync(sourceDirectory, {recursive: true});
    writeSettings(app, defaultSettings(), slug);
    const sync = run(syncScript, app, [slug, '--compile', '--from-settings', '--register', '--json']);
    assert.equal(sync.status, 0, sync.stderr || sync.stdout);
    const add = run(registryScript, app, ['add', '--theme', slug]);
    assert.equal(add.status, 0, add.stderr || add.stdout);
    assert.deepEqual(JSON.parse(add.stdout).pages.map(page => page.id), ['overview', 'components']);

    // `import.meta.glob(..., {eager: true})` fixes the preview registration in
    // the production bundle, so build only after the fixture registration is in
    // place. Build into a disposable outDir: the checked-in/shared playground
    // dist output is never reused or overwritten.
    buildRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'syntrofic-playground-dist-'));
    const productionBuild = path.join(buildRoot, 'dist');
    await buildPlaygroundProduction(app, productionBuild);
    server = await startStaticServer(productionBuild);
    browser = await chromium.launch();
    const page = await browser.newPage({viewport: {width: 1280, height: 900}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto(`${server.url}#/theme-preview/overview`, {waitUntil: 'domcontentloaded', timeout: 20_000});
    await page.getByText(`${slug} at a glance`, {exact: false}).waitFor({state: 'visible', timeout: 30_000});
    assert.equal(await page.locator('a[href="#/theme-preview/overview"][aria-current="page"]').count(), 1,
      'overview should be the selected preview nav item');
    assert.equal(await page.locator('a[href="#/theme-preview/components"]').count(), 1,
      'components nav item should be registered');
    assert.ok((await page.locator('nav[aria-label="Theme preview"]').innerText()).includes(slug),
      'theme preview top nav should wear the registered theme name');
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--color-accent').trim()), '#005fcc',
      'compiled theme tokens should reach the real playground page');
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme), 'light dark',
      'system mode should expose both color schemes initially');

    await page.locator('a[href="#/theme-preview/components"]').first().click();
    await page.waitForFunction(() => location.hash === '#/theme-preview/components', undefined, {timeout: 10_000});
    await page.waitForFunction(() => document.querySelectorAll('.theme-sheet__section').length === 9, undefined, {timeout: 30_000});
    const sections = await page.evaluate(() => [...document.querySelectorAll('.theme-sheet__section')].map(section => ({
      title: section.querySelector('h2')?.textContent,
      cells: section.querySelectorAll('.theme-sheet__cell').length,
      items: section.querySelectorAll('.theme-sheet__item').length,
      names: [...section.querySelectorAll('.theme-sheet__cell > h3')].map(cell => cell.textContent),
    })));
    assert.deepEqual(sections, expectedFullSheet(),
      'the real components route should render the complete nine-section extracted catalog');
    assert.equal(await page.locator('a[href="#/theme-preview/components"][aria-current="page"]').count(), 1,
      'components should be selected after hash navigation');

    const dark = page.locator('nav[aria-label="Theme preview"]').getByText('Dark', {exact: true});
    assert.equal(await dark.count(), 1, 'registered dual-mode theme should expose the Dark mode control');
    await dark.click();
    await page.waitForFunction(() => getComputedStyle(document.documentElement).colorScheme === 'dark', undefined, {timeout: 10_000});
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme), 'dark',
      'mode switching should reach the live theme surface');

    await page.locator('a[href="#/theme-preview/overview"]').first().click();
    await page.waitForFunction(() => location.hash === '#/theme-preview/overview', undefined, {timeout: 10_000});
    await page.getByText(`${slug} at a glance`, {exact: false}).waitFor({state: 'visible', timeout: 10_000});
    assert.equal(await page.locator('a[href="#/theme-preview/overview"][aria-current="page"]').count(), 1,
      'overview should be selectable after visiting components');
    assert.deepEqual(errors, [], 'browser page errors');
    t.diagnostic('real playground production build: overview/components hash routes, full nine-section catalog, compiled token application, nav selection, and system→dark switching passed in Chromium');
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) await server.stop().catch(() => {});
    restoreFileState(themePreview);
    restoreFileState(registry);
    fs.rmSync(sourceDirectory, {recursive: true, force: true});
    fs.rmSync(copyDirectory, {recursive: true, force: true});
    if (buildRoot) fs.rmSync(buildRoot, {recursive: true, force: true});
    if (!viteTempExisted) fs.rmSync(viteTempDirectory, {recursive: true, force: true});
    if (!themesParentExisted) {
      try {fs.rmdirSync(path.join(app, 'themes'));} catch {}
    }
    if (!copiedThemesParentExisted) {
      try {fs.rmdirSync(path.join(app, 'src/themes'));} catch {}
    }
  }
});

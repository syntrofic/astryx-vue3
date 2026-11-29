#!/usr/bin/env node
/**
 * Generate per-component example/showcase data for the Vue docsite replication
 * by server-rendering the pinned upstream's authored example blocks with the
 * upstream's own React runtime.
 *
 * Inputs (read-only): the pinned upstream checkout (UPSTREAM_ROOT env or
 * /tmp/astryx-pinned-0b48882) with apps/docsite node_modules installed and
 * packages built, plus its generated exampleRegistry/showcaseRegistry.
 *
 * Output: apps/playground/src/website/data/example-blocks/<Component>.json —
 * one file per component with ordered example entries (name, anchorId,
 * description, registryItemPath, source, prerendered HTML) and the showcase
 * preview HTML. Also index.json mapping component names to file names.
 *
 * The upstream examples are React components. The replication cannot port all
 * 800+ blocks to Vue by hand, so the build prerenders each block once with
 * ReactDOMServer — the same initial render the upstream docsite hydrates — and
 * the Vue pages embed the static HTML. Text content is byte-faithful; the
 * previews are not interactive.
 */
import {createRequire} from 'node:module';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const UPSTREAM_ROOT = process.env.UPSTREAM_ROOT ?? '/tmp/astryx-pinned-0b48882';
const DOCSITE = path.join(UPSTREAM_ROOT, 'apps/docsite');
const GENERATED = path.join(DOCSITE, 'src/generated');
const OUT_DIR = path.join(REPO_ROOT, 'apps/playground/src/website/data/example-blocks');
const BUILD_DIR = '/tmp/example-previews-build';

const require = createRequire(path.join(DOCSITE, 'node_modules', 'resolve-anchor.js'));
const {build} = require('esbuild');

function parseExampleRegistry() {
  const src = fs.readFileSync(path.join(GENERATED, 'exampleRegistry.ts'), 'utf8');
  const lines = src.split('\n');
  const entryRe = /\{name: "((?:[^"\\]|\\.)*)", anchorId: "([^"]+)", description: "((?:[^"\\]|\\.)*)", registryItemPath: (null|"(?:[^"\\]|\\.)*"), source: "((?:[^"\\]|\\.)*)", load: \(\) => import\('\.\/examples\/([^']+)'\)\}/;
  const keyRe = /^  '([^']+)': \[$/;
  const byComponent = new Map();
  let current = null;
  for (const line of lines) {
    const keyMatch = line.match(keyRe);
    if (keyMatch) {
      current = keyMatch[1];
      if (!byComponent.has(current)) byComponent.set(current, []);
      continue;
    }
    const entryMatch = line.match(entryRe);
    if (entryMatch && current) {
      const [, name, anchorId, description, registryItemPath, source, basename] = entryMatch;
      byComponent.get(current).push({
        name: JSON.parse(`"${name}"`),
        anchorId,
        description: JSON.parse(`"${description}"`),
        registryItemPath: registryItemPath === 'null' ? null : JSON.parse(registryItemPath),
        source: JSON.parse(`"${source}"`),
        basename,
      });
    }
  }
  return byComponent;
}

function parseShowcaseRegistry() {
  const src = fs.readFileSync(path.join(GENERATED, 'showcaseRegistry.ts'), 'utf8');
  const re = /^  '([^']+)': \(\) => import\('\.\/showcases\/([^']+)'\),$/;
  const map = new Map();
  for (const line of src.split('\n')) {
    const m = line.match(re);
    if (m) map.set(m[1], m[2]);
  }
  // Registry item paths for the shadcn install tab on showcases.
  const itemSrc = src.slice(src.indexOf('showcaseRegistryItemPaths'));
  const itemRe = /^  '([^']+)': "([^"]+)",$/;
  const itemPaths = new Map();
  for (const line of itemSrc.split('\n')) {
    const m = line.match(itemRe);
    if (m) itemPaths.set(m[1], m[2]);
  }
  return {map, itemPaths};
}

function installBrowserShims() {
  const noop = () => {};
  const mediaQueryList = {
    matches: false,
    media: '',
    addEventListener: noop,
    removeEventListener: noop,
    addListener: noop,
    removeListener: noop,
    onchange: null,
    dispatchEvent: () => false,
  };
  if (typeof globalThis.window === 'undefined') {
    globalThis.window = globalThis;
  }
  globalThis.matchMedia = globalThis.matchMedia ?? (() => mediaQueryList);
  window.matchMedia = globalThis.matchMedia;
  globalThis.ResizeObserver = globalThis.ResizeObserver ?? class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  globalThis.IntersectionObserver = globalThis.IntersectionObserver ?? class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() { return []; }
  };
  globalThis.requestAnimationFrame = globalThis.requestAnimationFrame ?? (cb => setTimeout(() => cb(Date.now()), 0));
  globalThis.cancelAnimationFrame = globalThis.cancelAnimationFrame ?? (id => clearTimeout(id));
  globalThis.getComputedStyle = globalThis.getComputedStyle ?? (() => new Proxy({}, {get: () => ''}));
  if (typeof globalThis.navigator === 'undefined' || !globalThis.navigator?.userAgent) {
    try {
      Object.defineProperty(globalThis, 'navigator', {
        value: {userAgent: 'node-ssr', language: 'en-US', languages: ['en-US'], clipboard: {writeText: async () => {}}},
        configurable: true,
      });
    } catch { /* navigator already defined */ }
  }
  globalThis.localStorage = globalThis.localStorage ?? {
    getItem: () => null, setItem: noop, removeItem: noop, clear: noop, key: () => null, length: 0,
  };
  globalThis.sessionStorage = globalThis.sessionStorage ?? globalThis.localStorage;
  globalThis.document = globalThis.document ?? {
    createElement: () => ({style: {}, setAttribute: noop, getContext: () => null}),
    createElementNS: () => ({style: {}, setAttribute: noop}),
    documentElement: {style: {}, classList: {add: noop, remove: noop}},
    body: {style: {}},
    addEventListener: noop,
    removeEventListener: noop,
    fonts: {add: noop},
    hidden: false,
    visibilityState: 'visible',
  };
}

async function main() {
  const examplesByComponent = parseExampleRegistry();
  const {map: showcaseMap, itemPaths: showcaseItemPaths} = parseShowcaseRegistry();

  // Collect every unique basename to render.
  const jobs = new Map(); // basename -> absolute tsx path
  for (const entries of examplesByComponent.values()) {
    for (const entry of entries) {
      if (!jobs.has(entry.basename)) {
        jobs.set(entry.basename, path.join(GENERATED, 'examples', `${entry.basename}.tsx`));
      }
    }
  }
  for (const basename of showcaseMap.values()) {
    if (!jobs.has(basename)) {
      jobs.set(basename, path.join(GENERATED, 'showcases', `${basename}.tsx`));
    }
  }

  const missing = [...jobs.entries()].filter(([, p]) => !fs.existsSync(p));
  if (missing.length > 0) {
    console.warn(`warn: ${missing.length} registry entries have no tsx: ${missing.slice(0, 5).map(([b]) => b).join(', ')}`);
  }
  const entryPoints = [...jobs.entries()].filter(([, p]) => fs.existsSync(p)).map(([, p]) => p);

  fs.rmSync(BUILD_DIR, {recursive: true, force: true});
  fs.mkdirSync(BUILD_DIR, {recursive: true});
  // The esbuild output keeps react/react-dom external; resolve them through
  // the docsite's installed tree.
  fs.symlinkSync(path.join(DOCSITE, 'node_modules'), path.join(BUILD_DIR, 'node_modules'), 'dir');

  console.log(`bundling ${entryPoints.length} example/showcase blocks…`);
  await build({
    entryPoints,
    outdir: BUILD_DIR,
    bundle: true,
    splitting: true,
    format: 'esm',
    platform: 'node',
    jsx: 'automatic',
    external: ['react', 'react-dom', 'react-dom/server', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
    alias: {
      // Example-local atomic styles are compile-time-only upstream; text and
      // structure do not depend on them, so the no-op shim stands in.
      '@stylexjs/stylex': path.join(REPO_ROOT, 'apps/playground/scripts/stylex-runtime-shim.mjs'),
    },
    absWorkingDir: DOCSITE,
    nodePaths: [path.join(DOCSITE, 'node_modules')],
    loader: {
      '.png': 'empty', '.jpg': 'empty', '.jpeg': 'empty', '.gif': 'empty', '.webp': 'empty',
      '.svg': 'empty', '.mp4': 'empty', '.webm': 'empty', '.mp3': 'empty', '.wav': 'empty',
      '.woff': 'empty', '.woff2': 'empty', '.ttf': 'empty', '.otf': 'empty',
    },
    logLevel: 'silent',
  });

  installBrowserShims();
  const {renderToStaticMarkup} = require('react-dom/server');
  const React = require('react');

  // The bundles live in BUILD_DIR/examples|showcases mirroring the input tree
  // relative to the common root (src/generated).
  const htmlByBasename = new Map();
  const failures = [];
  let rendered = 0;
  for (const [basename, tsxPath] of jobs) {
    if (!fs.existsSync(tsxPath)) continue;
    const rel = path.basename(tsxPath, '.tsx');
    // esbuild preserves the entry directory structure relative to the lowest
    // common ancestor of all entry points (src/generated).
    const candidates = [
      path.join(BUILD_DIR, 'examples', `${rel}.js`),
      path.join(BUILD_DIR, 'showcases', `${rel}.js`),
      path.join(BUILD_DIR, `${rel}.js`),
    ];
    const bundlePath = candidates.find(p => fs.existsSync(p));
    if (!bundlePath) {
      failures.push({basename, error: 'bundle output not found'});
      continue;
    }
    try {
      const mod = await import(pathToFileURL(bundlePath).href);
      const Component = mod.default;
      if (!Component) throw new Error('no default export');
      const html = renderToStaticMarkup(React.createElement(Component));
      htmlByBasename.set(basename, html);
      rendered += 1;
    } catch (error) {
      failures.push({basename, error: String(error?.message ?? error).slice(0, 300)});
      htmlByBasename.set(basename, null);
    }
  }
  console.log(`rendered ${rendered}/${jobs.size} blocks; ${failures.length} failures`);
  if (failures.length > 0) {
    console.log('first failures:');
    for (const f of failures.slice(0, 12)) console.log(`  ${f.basename}: ${f.error.split('\n')[0]}`);
  }

  // Emit per-component data files.
  fs.rmSync(OUT_DIR, {recursive: true, force: true});
  fs.mkdirSync(OUT_DIR, {recursive: true});
  const index = {};
  const stripCopyright = code =>
    code.replace(/^(﻿?(?:#![^\r\n]*(?:\r?\n))?)\/\/ Copyright \(c\) Meta Platforms, Inc\. and affiliates\.\r?\n(?:\r?\n)*/, '$1');

  const allComponents = new Set([...examplesByComponent.keys(), ...showcaseMap.keys()]);
  for (const name of allComponents) {
    const examples = (examplesByComponent.get(name) ?? []).map(entry => ({
      name: entry.name,
      anchorId: entry.anchorId,
      description: entry.description,
      registryItemPath: entry.registryItemPath,
      source: stripCopyright(entry.source).trimEnd(),
      html: htmlByBasename.get(entry.basename) ?? null,
    }));
    const showcaseBasename = showcaseMap.get(name);
    const showcase = showcaseBasename
      ? {
          basename: showcaseBasename,
          html: htmlByBasename.get(showcaseBasename) ?? null,
          registryItemPath: showcaseItemPaths.get(name) ?? null,
        }
      : null;
    if (examples.length === 0 && !showcase) continue;
    const fileName = `${name}.json`;
    fs.writeFileSync(
      path.join(OUT_DIR, fileName),
      JSON.stringify({component: name, examples, showcase}),
    );
    index[name] = fileName;
  }
  fs.writeFileSync(path.join(OUT_DIR, 'index.json'), JSON.stringify({components: index}));
  const totalBytes = fs.readdirSync(OUT_DIR).reduce((sum, f) => sum + fs.statSync(path.join(OUT_DIR, f)).size, 0);
  console.log(`wrote ${Object.keys(index).length} component files to ${path.relative(REPO_ROOT, OUT_DIR)} (${(totalBytes / 1024 / 1024).toFixed(1)} MB)`);
  const failureList = failures.map(f => f.basename);
  fs.writeFileSync(path.join(OUT_DIR, 'render-failures.json'), JSON.stringify(failureList));
}

await main();

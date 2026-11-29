// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Compile-chain catalog rendering for post-compile contrast census extraction.
 * @input the checked-in sheet catalog, the Vue core sources, and the preview fixture machinery
 * @output a cached `{census, provenance}` pair: server-rendered catalog HTML distilled
 *   through `extractVueCensus`, plus the flattened Vue core component CSS it was read against
 * @position Integration layer owned by the compile chain. The census inputs are all
 *   theme-independent (catalog, core sources, renderer, Vue toolchain), so the extracted
 *   census is deterministic and is cached on disk keyed by the exact content digest of
 *   every input. Rendering uses the existing Vue preview/SSR machinery (vite + the sheet
 *   fixture renderer), never a browser.
 */

import {createHash} from 'node:crypto';
import {readdirSync} from 'node:fs';
import {mkdir, mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, extname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import vue from '@vitejs/plugin-vue';
import {build} from 'vite';
import {censusRenderJobs, loadSheetCatalog} from './theme-editor-contrast-catalog.mjs';
import {applyVueRuntimePaint, extractVueCensus, mergeOverlayCensus, serializeCensus} from './theme-editor-contrast-census.mjs';

const repo = fileURLToPath(new URL('..', import.meta.url));
const coreRoot = join(repo, 'packages/core');
const previewRoot = join(repo, 'scripts/theme-editor-preview');
const cacheDirectory = join(repo, 'node_modules/.cache/syntrofic-theme-census');
const cacheFormat = 'syntrofic-theme-census/1';
const codeExtensions = new Set(['.vue', '.ts', '.tsx', '.js', '.mjs', '.cjs', '.css', '.json']);

/** Files whose content decides the census: core sources plus the templates the fixtures render. */
function* walkCodeFiles(directory) {
  let entries;
  try {
    entries = readdirSync(directory, {withFileTypes: true});
  } catch {
    return;
  }
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) yield* walkCodeFiles(path);
    else if (entry.isFile() && codeExtensions.has(extname(entry.name))) yield path;
  }
}

/**
 * Content digest of everything the census depends on: the catalog and fixture
 * renderer, the extraction modules, every core source file, the playground
 * templates the catalog pages render, and the Vue toolchain versions. Any edit
 * to a rendered component, a style block, or the extraction logic produces a
 * different key, so a cache hit is byte-exact deterministic reuse.
 */
async function censusInputDigest() {
  const hash = createHash('sha256');
  const require = createRequire(import.meta.url);
  for (const packageName of ['vue', 'vite', '@vitejs/plugin-vue', '@vue/server-renderer', 'jsdom']) {
    try {
      const manifest = JSON.parse(await readFile(require.resolve(`${packageName}/package.json`), 'utf8'));
      hash.update(`${packageName}@${manifest.version}\n`);
    } catch {
      hash.update(`${packageName}@unknown\n`);
    }
  }
  const ownInputs = [
    new URL(import.meta.url),
    new URL('./theme-editor-preview/sheet.generated.json', import.meta.url),
    new URL('./theme-editor-preview/sheetFixture.ts', import.meta.url),
    new URL('./theme-editor-contrast-census.mjs', import.meta.url),
    new URL('./theme-editor-contrast-catalog.mjs', import.meta.url),
  ];
  for (const url of ownInputs) {
    hash.update(fileURLToPath(url));
    hash.update(await readFile(fileURLToPath(url)));
  }
  const files = [...walkCodeFiles(join(coreRoot, 'src')), ...walkCodeFiles(join(repo, 'apps/playground/src/templates'))].sort();
  for (const file of files) {
    hash.update(file);
    hash.update(await readFile(file));
  }
  return hash.digest('hex');
}

/**
 * The syntax token types Core's `highlightStyles` module injects rules for
 * (`TOKEN_TYPES`, read from the Vue port of src/CodeBlock/highlightStyles.ts,
 * which mirrors the fixed module character for character).
 */
export async function readHighlightTokenTypes() {
  const text = await readFile(join(coreRoot, 'src/components/CodeBlock/highlightStyles.ts'), 'utf8');
  const list = /TOKEN_TYPES\s*=\s*\[([^\]]*)\]/.exec(text)?.[1] ?? '';
  return [...list.matchAll(/['"]([\w-]+)['"]/g)].map(match => match[1]);
}

/**
 * The census stylesheet without the rules Core injects at run time. The fixed
 * census joins classes to Core's shipped astryx.css only; `ensureHighlightStyles`
 * writes its rules into document.head when a code block highlights, so the
 * syntax token colors (`.astryx-token-*`), the `code::highlight()` rules and
 * the `:root` syntax token fallbacks are never part of what it reads. The Vue
 * port ships the span colors and fallbacks statically (codeblock-extra.css) so
 * server markup paints without script; that delivery stays, and only the
 * census input drops exactly those rules, so a token span reads its code
 * block's text color as the fixed census does.
 * @param {string} css
 * @param {string[]} tokenTypes
 */
export function withoutRuntimeInjectedStyles(css, tokenTypes) {
  const injected = new Set(tokenTypes.flatMap(type => [
    `.astryx-token-${type}`,
    `.astryx-code-block code::highlight(astryx-${type})`,
    `.astryx-codeeditor code::highlight(astryx-${type})`,
  ]));
  const source = String(css ?? '');
  // Structure is read from a copy whose comments and strings are blanked to
  // spaces of the same length, so a brace or semicolon inside them never
  // shifts a block boundary; the cut ranges then apply to the source as is.
  const text = source.replace(/\/\*[\s\S]*?\*\/|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, match => ' '.repeat(match.length));
  const norm = selector => selector.replace(/\s+/g, ' ').trim();
  const splitTopLevel = (value, separator) => {
    const out = [];
    let depth = 0;
    let cur = '';
    for (const c of value) {
      if (c === '(' || c === '[') depth++;
      else if (c === ')' || c === ']') depth--;
      if (depth === 0 && c === separator) {
        out.push(cur);
        cur = '';
      } else cur += c;
    }
    out.push(cur);
    return out.map(item => item.trim()).filter(Boolean);
  };
  const isInjected = (prelude, body) => {
    const selectors = splitTopLevel(prelude.replace(/\/\*[\s\S]*?\*\//g, ''), ',').map(norm);
    if (!selectors.length) return false;
    if (selectors.every(selector => injected.has(selector))) return true;
    if (selectors.length === 1 && selectors[0] === ':root') {
      const names = splitTopLevel(body.replace(/\/\*[\s\S]*?\*\//g, ''), ';').map(decl => decl.slice(0, decl.indexOf(':')).trim());
      return names.length > 0 && names.every(name => name.startsWith('--color-syntax-'));
    }
    return false;
  };
  const cuts = [];
  const scan = (start, end) => {
    let i = start;
    while (i < end) {
      const open = text.indexOf('{', i);
      if (open < 0 || open >= end) break;
      const semi = text.indexOf(';', i);
      if (semi >= 0 && semi < open && !text.slice(i, semi).includes('}')) {
        i = semi + 1;
        continue;
      }
      let depth = 1;
      let j = open + 1;
      while (j < end && depth) {
        if (text[j] === '{') depth++;
        else if (text[j] === '}') depth--;
        j++;
      }
      const preludeStart = Math.max(text.lastIndexOf('}', open - 1), text.lastIndexOf(';', open - 1), i - 1) + 1;
      const prelude = text.slice(preludeStart, open).trim();
      if (prelude.startsWith('@')) {
        if (/^@(?:layer|media|supports|container|scope)\b/i.test(prelude)) scan(open + 1, j - 1);
      } else if (isInjected(prelude, text.slice(open + 1, j - 1))) {
        cuts.push([preludeStart, j]);
      }
      i = j;
    }
  };
  scan(0, text.length);
  let out = '';
  let at = 0;
  for (const [from, to] of cuts) {
    out += source.slice(at, from);
    at = to;
  }
  return out + source.slice(at);
}

/**
 * Whether server markup holds content Core keeps inert until it mounts: an
 * element carrying the `inert` attribute (Vue writes it bare, React as
 * `inert=""`). The fixed catalog's `html()` draws such an item mounted
 * (`markup.includes(' inert=""')`). Comments are not markup.
 * @param {string} html
 */
export function serverMarkupWaitsForMount(html) {
  return /<[a-zA-Z][^>]*\sinert(?:=(?:""|'')|(?=[\s/>]))/.test(String(html ?? '').replace(/<!--[\s\S]*?-->/g, ''));
}

/** Vue component sources scanned for runtime-only paint (indicator rings and state inline paint). */
async function readRuntimePaintSources() {
  const files = [...walkCodeFiles(join(coreRoot, 'src/components'))].sort();
  const out = [];
  for (const file of files) {
    if (!/\.(?:vue|ts|tsx|js|mjs|cjs)$/.test(file) || /\.test\.[^.]+$/.test(file)) continue;
    const text = await readFile(file, 'utf8');
    if (
      /useIndicatorFocusRing\s*\(/.test(text) ||
      /themeDataAttributes\s*\(|['"]data-[\w-]+['"]\s*:\s*['"][\w-]+['"]/.test(text)
    ) out.push({path: file, text});
  }
  return out;
}

/**
 * The fixed oracle's catalog resolver has no XDS-prefixed component in its
 * import map, so those documentation shorthand children never draw there.
 * The interactive sheet resolves them as a convenience; the oracle parity
 * census must not. Tree values are JSON-shaped catalog data.
 */
function withoutOracleUnresolvedElements(value) {
  if (Array.isArray(value)) return value.map(withoutOracleUnresolvedElements);
  if (!value || typeof value !== 'object') return value;
  if (typeof value.__element === 'string' && /^XDS(?=[A-Z])/.test(value.__element)) return null;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, withoutOracleUnresolvedElements(item)]));
}

function oracleCatalogJob(job) {
  return {...job, tree: withoutOracleUnresolvedElements(job.tree), openTree: withoutOracleUnresolvedElements(job.openTree)};
}

async function readCache(key) {
  try {
    const record = JSON.parse(await readFile(join(cacheDirectory, `${key}.json`), 'utf8'));
    if (record.format !== cacheFormat || record.key !== key || !record.census) return undefined;
    return record;
  } catch {
    return undefined;
  }
}

async function writeCache(key, record) {
  try {
    await mkdir(cacheDirectory, {recursive: true});
    const temporary = join(await mkdtemp(join(cacheDirectory, '.write-')), 'record.json');
    await writeFile(temporary, JSON.stringify(record));
    await rename(temporary, join(cacheDirectory, `${key}.json`));
  } catch {
    // A cache is an optimization only: the census is deterministic, so a
    // read-only or racing cache directory never fails the compile.
  }
}

/** Vite resolution shared by both bundles: the core package exports plus Vue's ESM entry. */
async function previewAliases() {
  const require = createRequire(import.meta.url);
  const vuePackage = require.resolve('vue/package.json');
  const {module: vueModule} = JSON.parse(await readFile(vuePackage, 'utf8'));
  const {exports: coreExports} = JSON.parse(await readFile(join(coreRoot, 'package.json'), 'utf8'));
  const aliases = Object.entries(coreExports).flatMap(([key, target]) => {
    // The census must read the same Vue SFC sources its content digest keys.
    // Package exports now point production consumers at dist/, whose extracted
    // JS carries no SFC style modules; the development condition is the source entry.
    const path = typeof target === 'string' ? target : (target?.development ?? target?.default);
    if (typeof path !== 'string' || key.includes('*')) return [];
    const specifier = ('@syntrofic/core' + key.slice(1)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return [{find: new RegExp(`^${specifier}$`), replacement: join(coreRoot, path)}];
  });
  return [{find: /^vue$/, replacement: join(dirname(vuePackage), vueModule)}, ...aliases];
}

const renderEntryId = 'syntrofic-theme-census-render-entry';
const renderEntryVirtual = '\0syntrofic-theme-census-render';
const toolsEntryId = 'syntrofic-theme-census-tools-entry';
const toolsEntryVirtual = '\0syntrofic-theme-census-tools';

/**
 * The palette-tools entry: Core's tonal palette generator plus the gray-ramp
 * grower, bundled self-contained as CJS so the synchronous contrast analysis
 * can `require` it (the fixed editor's `familyRamp` neutral-gray path).
 */
function toolsEntrySource() {
  return `
export {generateTonalPalette} from ${JSON.stringify(join(coreRoot, 'src/theme/palette/generator.ts'))};
export {grownGrays} from ${JSON.stringify(join(coreRoot, 'src/theme/palette/mapping.ts'))};
`;
}

/** The SSR renderer entry. It reuses the sheet fixture's static tree rendering exactly. */
function renderEntrySource() {
  return `
import {createSSRApp, createApp, h, nextTick} from 'vue';
import {renderToString} from 'vue/server-renderer';
import {Theme, LayerProvider, ToastViewport} from '@syntrofic/core';
import {renderSheetFixtureTree, sheetFixtureOpenable} from ${JSON.stringify(join(previewRoot, 'sheetFixture.ts'))};

const silent = () => {};

function boundary(item, active, onError, staticOpen) {
  return {
    name: 'CensusFixtureBoundary',
    errorCaptured(error) {
      // One broken sample must not take the rest of the catalog with it.
      onError?.(error);
      return false;
    },
    render() {
      return h('div', {'data-census-fixture': item.name ?? ''}, [renderSheetFixtureTree(item, active, staticOpen)]);
    },
  };
}

export async function renderJob(item, active) {
  // A census render is theme-independent: component DOM structure does not
  // depend on token values, so a minimal built probe theme is sufficient and
  // every compile reuses the same rendered catalog.
  const app = createSSRApp({
    render() {
      return h(boundary(item, active));
    },
  });
  // Vue reports component warnings through the app-level handler. They are
  // preview-environment noise for a headless census render, not compile output.
  app.config.warnHandler = silent;
  try {
    return await renderToString(app);
  } catch (error) {
    return {error: String(error?.message ?? error)};
  }
}

async function layerTick() {
  await nextTick();
  await new Promise(resolve => setTimeout(resolve, 0));
  await nextTick();
}

/**
 * Draw one catalog item in the client runtime with its overlay already open
 * and collect the overlay markup. Server markup holds only layer markers, so
 * the census draws open layers separately and merges them as layer-only parts.
 * The open state is requested through component APIs rather than input events:
 * a press can carry selection, focus and highlight side effects that make the
 * census depend on event ordering.
 */
const modalLayerElements = new Set(['AlertDialog', 'BottomSheet', 'CommandPalette', 'Dialog', 'Drawer', 'Lightbox', 'MobileNav']);

/**
 * The sheet keeps modal samples inline so SSR can expose their static chrome.
 * A layer drawing needs the real modal form: the same tree without that SSR
 * accommodation mounts as the overlay the fixed census reads.
 */
function openLayerItem(item) {
  const tree = item?.tree;
  if (!modalLayerElements.has(tree?.__element) || tree?.props?.isInline !== true) return item;
  const copy = JSON.parse(JSON.stringify(item));
  delete copy.tree.props.isInline;
  return copy;
}

const staticIsOpenElements = new Set([...modalLayerElements, 'HoverCard', 'Overlay', 'Popover', 'Tooltip']);
const staticDefaultOpenElements = new Set(['MultiSelector', 'Selector']);
const staticMenuOpenElements = new Set(['DropdownMenu', 'MoreMenu']);

/**
 * Draw the sample with its layer already asked for, never by a pointer press.
 * Public controlled/default-open props carry the components that expose one;
 * the few trigger-only components expose the same open operation through their
 * imperative handle, which the harness calls once after mount. Typeahead has
 * no controlled query prop, so its public BaseTypeahead handle seeds the same
 * one-letter query the fixed census's input probe produces; debounce is zeroed
 * only to make that settled end-state independent of wall-clock scheduling.
 */
function staticOpenPlan(item) {
  const tree = item?.openTree ?? item?.tree;
  const name = tree?.__element ?? '';
  const props = {};
  const handle = {current: null};
  if (staticIsOpenElements.has(name)) props.isOpen = true;
  if (staticDefaultOpenElements.has(name)) props.isDefaultOpen = true;
  if (staticMenuOpenElements.has(name)) props.isMenuOpen = true;
  if (name === 'Typeahead') {
    props.debounceMs = 0;
    props.handleRef = handle;
  }
  let instance = null;
  return {
    name, props, handle,
    ref(value) { instance = value; },
    get instance() { return instance; },
    get controlled() { return props.isOpen === true || props.isDefaultOpen === true || props.isMenuOpen === true; },
  };
}

async function settleStaticOpen(plan) {
  if (plan.name === 'Typeahead') {
    const handle = plan.handle.current;
    if (typeof handle?.setQuery === 'function') handle.setQuery('a');
    else if (typeof plan.instance?.open === 'function') plan.instance.open();
  } else if (!plan.controlled) {
    // ContextMenu, ComplexSelector and any future trigger-only control expose
    // the layer operation imperatively. This is the component's own open path,
    // not a simulated press, so no press-only selection/highlight side effect runs.
    if (typeof plan.instance?.show === 'function') plan.instance.show();
    else if (typeof plan.instance?.open === 'function') plan.instance.open();
  }
  // Layer presentation is task-scheduled even when state is set synchronously.
  // Fixed settle turns keep the drawing independent of timer ordering.
  await layerTick();
  await layerTick();
  await layerTick();
}

export async function renderJobOpenLayers(item0) {
  const item = openLayerItem(item0);
  // The fixed renderer never draws an explicit menu bottom sheet: upstream
  // MenuBottomSheet is React.lazy and its suspense boundary never resolves in
  // the oracle worker. The Vue async component does resolve within the layer
  // tick budget, so the same census environment must leave that presentation
  // undrawn rather than compare a render the oracle never has.
  if (item?.tree?.__element === 'DropdownMenu' && item.tree.props?.presentation === 'bottom-sheet') return '';
  const doc = globalThis.document;
  const view = globalThis.window;
  if (!doc || !view) return {error: 'no layer document'};
  const host = doc.createElement('div');
  doc.body.appendChild(host);
  const plan = staticOpenPlan(item);
  const staticOpen = {props: plan.props, ref: plan.ref};
  const app = createApp({
    render() {
      return h(boundary(item, true, reportBoundaryError, staticOpen));
    },
  });
  app.config.warnHandler = silent;
  app.config.errorHandler = silent;
  const seen = new Set();
  const out = [];
  const keep = () => {
    for (const layer of doc.querySelectorAll('[data-astryx-layer-root]')) {
      // The census app's empty toast viewport is container chrome, not an
      // overlay the sample opened.
      if (!layer.childElementCount && /astryx-toast/.test(String(layer.getAttribute('class') ?? ''))) continue;
      const html = layer.outerHTML;
      if (!seen.has(html)) {
        seen.add(html);
        out.push(html);
      }
    }
  };
  const send = (target, type) => {
    const event = new view.MouseEvent(type, {
      bubbles: true, cancelable: true, button: 0, clientX: 0, clientY: 0, detail: 1,
    });
    try { Object.defineProperty(event, 'pointerType', {value: 'mouse', configurable: true}); } catch {}
    target.dispatchEvent(event);
  };

  let boundaryError = null;
  const reportBoundaryError = error => { boundaryError = String(error?.message ?? error); };
  try {
    app.mount(host);
    await layerTick();
    await layerTick();
    await settleStaticOpen(plan);
    keep();
    // eslint-disable-next-line no-constant-condition
    if (true) {
      // The fixed renderer opens every layer by input, never by prop: each
      // collapsed control is pressed in document order (a selector's field,
      // a power search token's edit button), a typed letter goes into each
      // combobox field a press leaves closed (layers.mjs openLayerMarkup),
      // and each control an opened overlay holds is pressed in turn while
      // its overlay stays open. The controlled opens above cover the
      // components whose props drive an overlay; the items that reach this
      // branch expose no such prop, so the press is the component's own
      // public open path here exactly as it is upstream. Every layer is
      // captured as it was when it opened, so a later outside press closing
      // one does not erase its census drawing.
      const closed = '[aria-haspopup][aria-expanded="false"], [role="combobox"][aria-expanded="false"]';
      const queue = [...host.querySelectorAll(closed)];
      const pressed = new Set();
      let nested = 0;
      while (queue.length) {
        const control = queue.shift();
        if (pressed.has(control) || !control.isConnected) continue;
        pressed.add(control);
        for (const layer of doc.querySelectorAll('[data-astryx-layer-root][popover="auto"]')) {
          if (layer.__astryxPopoverOpen === true && !layer.contains(control)) {
            layer.hidePopover?.();
            send(layer, 'beforetoggle');
            send(layer, 'toggle');
          }
        }
        for (const type of ['pointerdown', 'mousedown', 'focusin', 'pointerup', 'mouseup', 'click']) {
          send(control, type);
          await nextTick();
          if (control.getAttribute('aria-expanded') === 'true') break;
        }
        await layerTick();
        if (control.getAttribute('aria-expanded') !== 'true' && control.tagName === 'INPUT') {
          // Typed as a person types: through the field's own value setter, so
          // Vue sees a value it did not set itself and runs the change path
          // (a power search or typeahead searches), as the fixed renderer does.
          const descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(control), 'value');
          descriptor?.set?.call(control, 'a');
          send(control, 'input');
          await layerTick();
        }
        keep();
        if (control.getAttribute('aria-expanded') === 'true') {
          for (const layer of doc.querySelectorAll('[data-astryx-layer-root]')) {
            if (layer.__astryxPopoverOpen === true || layer.matches?.(':popover-open')) {
              const inside = [...layer.querySelectorAll(closed)].filter(control0 => !pressed.has(control0));
              nested += inside.length;
              if (nested <= 24) queue.unshift(...inside);
            }
          }
        }
      }
    }
    if (!out.length && boundaryError) return {error: boundaryError};
    return out.join('');
  } catch (error) {
    return {error: String(error?.message ?? error)};
  } finally {
    try { app.unmount(); } catch {}
    host.remove();
    for (const layer of doc.querySelectorAll('[data-astryx-layer-root]')) layer.remove();
  }
}

/**
 * Draw one catalog item mounted, at rest, in the client runtime: the markup
 * a browser shows once the item has mounted. The fixed catalog draws an item
 * this way when its server render holds content Core keeps inert until the
 * browser knows more (a calendar's month waits for today's date), and keeps
 * the server render when the mounted drawing is empty.
 */
export async function renderJobMounted(item) {
  const doc = globalThis.document;
  if (!doc) return {error: 'no layer document'};
  const host = doc.createElement('div');
  doc.body.appendChild(host);
  let boundaryError = null;
  const app = createApp({
    render() {
      return h(boundary(item, false, error => { boundaryError = String(error?.message ?? error); }));
    },
  });
  app.config.warnHandler = silent;
  app.config.errorHandler = silent;
  try {
    app.mount(host);
    await layerTick();
    await layerTick();
    await layerTick();
    if (boundaryError) return {error: boundaryError};
    return host.innerHTML.replace(/<template><\\/template>/g, '');
  } catch (error) {
    return {error: String(error?.message ?? error)};
  } finally {
    try { app.unmount(); } catch {}
    host.remove();
    for (const layer of doc.querySelectorAll('[data-astryx-layer-root]')) layer.remove();
  }
}

export {sheetFixtureOpenable};
`;
}

function renderEntryPlugin() {
  return {
    name: 'syntrofic-theme-census-render',
    resolveId(id) {
      if (id === renderEntryId) return renderEntryVirtual;
      if (id === toolsEntryId) return toolsEntryVirtual;
    },
    load(id) {
      if (id === renderEntryVirtual) return renderEntrySource();
      if (id === toolsEntryVirtual) return toolsEntrySource();
    },
  };
}

const buildOutput = result => [result].flat().flatMap(chunk => chunk.output ?? []);

/**
 * Build the SSR renderer bundle and the flattened core stylesheet in parallel.
 * The renderer is fully bundled (`noExternal`) so it executes identically no
 * matter which project directory the compile runs in; the stylesheet build is
 * the same vite pipeline the browser preview bundles, so the census reads the
 * CSS the catalog is actually painted with.
 */
export async function buildCensusInputs() {
  const alias = await previewAliases();
  const shared = {
    root: repo, configFile: false, logLevel: 'silent', appType: 'custom',
    plugins: [renderEntryPlugin(), vue()],
    resolve: {alias},
    optimizeDeps: {noDiscovery: true, include: []},
  };
  const [renderer, styles] = await Promise.all([
    build({
      ...shared,
      ssr: {noExternal: true},
      build: {
        write: false, assetsInlineLimit: 0, cssCodeSplit: false, modulePreload: false, minify: false,
        ssr: true,
        rollupOptions: {input: renderEntryId, output: {format: 'es', codeSplitting: false}},
      },
    }),
    build({
      ...shared,
      build: {
        write: false, assetsInlineLimit: 0, cssCodeSplit: false, modulePreload: false, minify: false,
        rollupOptions: {input: renderEntryId, preserveEntrySignatures: 'strict', output: {format: 'es', codeSplitting: false}},
      },
    }),
  ]);
  const chunk = buildOutput(renderer).find(file => file.type === 'chunk' && file.isEntry) ?? buildOutput(renderer).find(file => file.type === 'chunk');
  if (!chunk) throw new Error('The census renderer build produced no JavaScript chunk.');
  const clientChunk = buildOutput(styles).find(file => file.type === 'chunk' && file.isEntry) ?? buildOutput(styles).find(file => file.type === 'chunk');
  if (!clientChunk) throw new Error('The census client renderer build produced no JavaScript chunk.');
  const css = buildOutput(styles)
    .filter(file => file.type === 'asset' && file.fileName.endsWith('.css'))
    .map(file => typeof file.source === 'string' ? file.source : Buffer.from(file.source).toString('utf8'))
    .join('\n');
  if (!css.includes('.astryx-button')) throw new Error('The census stylesheet build produced no Vue component CSS.');
  // The SSR compile carries only ssrRender functions. Open layers exist only
  // after client mount, so the layer pass uses the non-SSR compile of the same
  // entry (the build already needed for component CSS).
  return {code: chunk.code, clientCode: clientChunk.code, css};
}

/**
 * Build the palette-tools bundle: Core's tonal palette generator and gray
 * grower as one self-contained CJS file the synchronous contrast analysis
 * can require. Keyed by the same digest as the census because the generator
 * is core source; written atomically beside the census cache records.
 */
async function buildPaletteTools(key) {
  const file = join(cacheDirectory, `tools-${key}.cjs`);
  try {
    await readFile(file);
    return `tools-${key}.cjs`;
  } catch {
    // Not built yet (or removed): build below.
  }
  const alias = await previewAliases();
  const result = await build({
    root: repo, configFile: false, logLevel: 'silent', appType: 'custom',
    plugins: [renderEntryPlugin()],
    resolve: {alias},
    optimizeDeps: {noDiscovery: true, include: []},
    ssr: {noExternal: true},
    build: {
      write: false, assetsInlineLimit: 0, cssCodeSplit: false, modulePreload: false, minify: true,
      ssr: true,
      rollupOptions: {input: toolsEntryId, output: {format: 'cjs', codeSplitting: false, exports: 'named'}},
    },
  });
  const chunk = buildOutput(result).find(output => output.type === 'chunk' && output.isEntry) ?? buildOutput(result).find(output => output.type === 'chunk');
  if (!chunk) throw new Error('The palette tools build produced no JavaScript chunk.');
  try {
    await mkdir(cacheDirectory, {recursive: true});
    const temporary = join(await mkdtemp(join(cacheDirectory, '.tools-')), 'tools.cjs');
    await writeFile(temporary, chunk.code);
    await rename(temporary, file);
  } catch {
    // The tools cache is an optimization: without it the neutral-gray repair
    // falls back to the shade search, never a failed compile.
    return null;
  }
  return `tools-${key}.cjs`;
}

/** Execute a freshly built SSR bundle from a short-lived temp module. */
export async function loadRenderer(code) {
  const directory = await mkdtemp(join(tmpdir(), 'syntrofic-census-render-'));
  try {
    const file = join(directory, 'renderer.mjs');
    await writeFile(file, code);
    return await import(pathToFileURL(file).href);
  } finally {
    await rm(directory, {recursive: true, force: true}).catch(() => {});
  }
}

/**
 * Install the small browser document the open-layer drawing uses. It mirrors
 * the fixed renderer's layer document: layers only mount client-side, need a
 * measurable anchor box, popover/dialog methods, a desktop hover/pointer
 * answer, and harmless observers/animations.
 */
export async function installLayerDocument() {
  const {JSDOM} = await import('jsdom');
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'http://localhost/', pretendToBeVisual: true,
  });
  const g = globalThis;
  const view = dom.window;
  const define = (key, value) => Object.defineProperty(g, key, {value, configurable: true, writable: true});
  define('window', view);
  define('document', view.document);
  define('self', view);
  define('navigator', view.navigator);
  for (const key of [
    'Node', 'Element', 'HTMLElement', 'HTMLInputElement', 'HTMLSelectElement',
    'HTMLTextAreaElement', 'HTMLIFrameElement', 'HTMLDialogElement', 'SVGElement',
    'DocumentFragment', 'Event', 'CustomEvent', 'KeyboardEvent', 'MouseEvent',
    'FocusEvent', 'InputEvent', 'MutationObserver', 'ResizeObserver',
    'IntersectionObserver', 'DOMRect', 'NodeFilter',
  ]) if (view[key]) define(key, view[key]);
  define('getComputedStyle', view.getComputedStyle.bind(view));
  define('requestAnimationFrame', view.requestAnimationFrame?.bind(view) ?? (callback => setTimeout(() => callback(performance.now()), 0)));
  define('cancelAnimationFrame', view.cancelAnimationFrame?.bind(view) ?? clearTimeout);
  define('ShadowRoot', view.ShadowRoot ?? class {});
  if (!view.ResizeObserver) {
    class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    define('ResizeObserver', ResizeObserver);
    view.ResizeObserver = ResizeObserver;
  }
  if (!view.IntersectionObserver) {
    class IntersectionObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() { return []; }
    }
    define('IntersectionObserver', IntersectionObserver);
    view.IntersectionObserver = IntersectionObserver;
  }
  // The fixed layer document (linkedom) has no capture phase: every listener runs
  // as the event bubbles, in the order it was added, so a control's own press
  // handlers run before the document's and the window's capture listeners (the
  // gesture counter's click mark). Listeners here drop their capture flag to keep
  // that order.
  const eventTarget = view.EventTarget.prototype;
  const addListener = eventTarget.addEventListener;
  const removeListener = eventTarget.removeEventListener;
  const bubbleOnly = options => (options !== null && typeof options === 'object' ? {...options, capture: false} : false);
  eventTarget.addEventListener = function addEventListener(type, listener, options) {
    return addListener.call(this, type, listener, bubbleOnly(options));
  };
  eventTarget.removeEventListener = function removeEventListener(type, listener, options) {
    return removeListener.call(this, type, listener, bubbleOnly(options));
  };
  const rect = {x: 0, y: 0, top: 0, left: 0, right: 1, bottom: 1, width: 1, height: 1};
  view.Element.prototype.getClientRects = function getClientRects() { return [{...rect}]; };
  view.Element.prototype.getBoundingClientRect = function getBoundingClientRect() { return {...rect}; };
  view.Element.prototype.scrollIntoView = function scrollIntoView() {};
  view.Element.prototype.getAnimations = function getAnimations() { return []; };
  view.document.getAnimations = () => [];
  view.Element.prototype.showPopover = function showPopover() { this.__astryxPopoverOpen = true; };
  view.Element.prototype.hidePopover = function hidePopover() { this.__astryxPopoverOpen = false; };
  view.Element.prototype.togglePopover = function togglePopover() { this.__astryxPopoverOpen = !this.__astryxPopoverOpen; };
  const nativeMatches = view.Element.prototype.matches;
  view.Element.prototype.matches = function matches(selector) {
    if (String(selector).includes(':popover-open')) return this.__astryxPopoverOpen === true;
    try { return nativeMatches.call(this, selector); } catch { return false; }
  };
  const dialog = view.HTMLDialogElement?.prototype;
  if (dialog) {
    dialog.show ??= function show() { this.setAttribute('open', ''); };
    dialog.showModal ??= dialog.show;
    dialog.close ??= function close() { this.removeAttribute('open'); };
  }
  const desktop = query => {
    const text = String(query).replace(/\s+/g, '');
    if (/hover:none|pointer:coarse/.test(text)) return false;
    if (/hover:hover|pointer:fine/.test(text)) return true;
    const max = /max-width:(\d+(?:\.\d+)?)px/.exec(text);
    if (max) return view.innerWidth <= Number(max[1]);
    const min = /min-width:(\d+(?:\.\d+)?)px/.exec(text);
    if (min) return view.innerWidth >= Number(min[1]);
    return true;
  };
  const matchMedia = query => ({
    matches: desktop(query), media: String(query),
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
  });
  view.matchMedia = matchMedia;
  define('matchMedia', matchMedia);
  for (const key of ['HTMLInputElement', 'HTMLTextAreaElement']) {
    const field = view[key]?.prototype;
    if (!field) continue;
    field.setSelectionRange ??= function setSelectionRange() {};
    field.setRangeText ??= function setRangeText() {};
    field.select ??= function select() {};
  }
  return dom;
}

/** The exact public tokenDefaults keys extraction treats as theme tokens. */
async function readPublicTokenNames() {
  const files = [
    join(coreRoot, 'src/theme/tokens.stylex.ts'),
    join(coreRoot, 'src/theme/syntaxTokenDefaults.ts'),
    join(coreRoot, 'src/theme/dataTokenDefaults.ts'),
  ];
  const out = new Set();
  for (const file of files) {
    const text = await readFile(file, 'utf8');
    for (const match of text.matchAll(/['"](--[\w-]+)['"]\s*:/g)) out.add(match[1]);
  }
  return out;
}

/**
 * Target metadata from the generated theme-target snapshot. `rows` are the
 * verbatim generated rows (`{key, className, component, props, states, values,
 * stateValues}`), the shape `normalizeTargetMeta` reads; `keys` are the census
 * target names extraction indexes.
 */
export async function loadThemeTargetMetadata() {
  const data = JSON.parse(await readFile(join(repo, 'scripts/theme-editor-targets.generated.json'), 'utf8'));
  const rows = data.targets ?? [];
  return {keys: rows.map(row => row.key), rows, version: data.version};
}

/**
 * Render the sheet catalog through the Vue SSR machinery and extract the census.
 * Every job renders in its resting state; jobs the sheet fixture can open also
 * render their open variant, so open surfaces enter the census wherever SSR
 * rendering exposes them. The result is cached on disk keyed by the exact
 * content digest of the catalog, the core sources, the renderer and the Vue
 * toolchain: a hit is byte-identical recomputation avoided, never stale reuse.
 */
export async function renderVueThemeCensus({cache = true} = {}) {
  const started = performance.now();
  const key = await censusInputDigest();
  if (cache) {
    const hit = await readCache(key);
    if (hit) {
      return {
        census: hit.census,
        targetNames: hit.targetNames,
        provenance: {...hit.provenance, cache: 'hit', key, durationMs: Math.round(performance.now() - started)},
      };
    }
  }

  const [inputs, toolsFile] = await Promise.all([
    renderCensusDocuments(),
    buildPaletteTools(key).catch(() => null),
  ]);
  const {
    css, targetNames, targetRows, tokenNames, documents, layerDocuments, failures, layerFailures,
    layerSetupError, jobs, openVariants, mountedDocuments,
  } = inputs;

  const extractWithLayers = (baseDocuments, layerDocs) => {
    const base = extractVueCensus({html: baseDocuments, css, targetNames, targetRows, tokenNames});
    if (!layerDocs.length) return base;
    const layers = extractVueCensus({html: layerDocs, css, targetNames, targetRows, tokenNames});
    return mergeOverlayCensus(base, layers);
  };
  return finishCensus({
    key, cache, started, css, targetNames, targetRows, documents, layerDocuments, failures,
    layerFailures, layerSetupError, jobs, openVariants, mountedDocuments, toolsFile, extractWithLayers,
  });
}

/**
 * Render every census document: each catalog item's server markup (or its
 * mounted drawing when the server markup waits for the browser), and the
 * overlays the items show or open, drawn in the small layer document. The
 * stylesheet is the built Vue component CSS without the rules Core injects
 * at run time. Exposed so the oracle comparison can re-extract without the
 * cache.
 */
export async function renderCensusDocuments() {
  const [sheet, {keys: targetNames, rows: targetRows}, {code, clientCode, css: builtCss}, tokenNames, tokenTypes] = await Promise.all([
    loadSheetCatalog(),
    loadThemeTargetMetadata(),
    buildCensusInputs(),
    readPublicTokenNames(),
    readHighlightTokenTypes(),
  ]);
  // The fixed census reads Core's shipped stylesheet, never the rules Core
  // injects at run time (see withoutRuntimeInjectedStyles).
  const css = withoutRuntimeInjectedStyles(builtCss, tokenTypes);
  // Vue's client runtime captures the document when the bundle is first
  // evaluated, so the layer document must exist before loading the renderer.
  // SSR rendering is unaffected: renderToString still supplies the SSR context
  // and never runs client mount hooks.
  let earlyLayerSetupError = null;
  try {
    await installLayerDocument();
  } catch (error) {
    earlyLayerSetupError = String(error?.message ?? error);
  }
  const renderer = await loadRenderer(code);
  const layerRenderer = clientCode ? await loadRenderer(clientCode) : renderer;
  const jobs = censusRenderJobs(sheet).map(oracleCatalogJob);
  const documents = [];
  const failures = [];
  let openVariants = 0;
  let mountedDocuments = 0;
  for (const job of jobs) {
    const item = {
      name: job.name, label: job.label, tree: job.tree, openTree: job.openTree ?? undefined,
      open: job.open, openable: job.openable, onlyOpen: job.onlyOpen, template: job.template ?? undefined,
    };
    const resting = await renderer.renderJob(item, false);
    if (typeof resting === 'string') {
      job.layerCandidate = /aria-expanded="false"|role="combobox"|<template[\s>]/.test(resting);
      // Content Core keeps inert in its server render waits for what only
      // the browser knows (a calendar's month waits for today's date): the
      // fixed catalog draws that item as the browser mounts it, and keeps the
      // server render when the drawing fails or is empty.
      let drawn = resting;
      if (serverMarkupWaitsForMount(resting) && typeof layerRenderer.renderJobMounted === 'function' && earlyLayerSetupError == null) {
        const mounted = await layerRenderer.renderJobMounted(item);
        if (typeof mounted === 'string' && mounted) {
          drawn = mounted;
          mountedDocuments++;
        }
      }
      documents.push(drawn);
    }
    else failures.push({name: job.name, label: job.label, variant: 'resting', error: resting.error});
    if (renderer.sheetFixtureOpenable(item)) {
      openVariants++;
      const open = await renderer.renderJob(item, true);
      if (typeof open === 'string') documents.push(open);
      else failures.push({name: job.name, label: job.label, variant: 'open', error: open.error});
    }
  }
  if (!documents.length) {
    throw new Error('The census catalog rendered no documents at all; contrast extraction would be empty.');
  }

  // Server markup holds only layer markers by design. Draw the same openable
  // samples once in the small jsdom layer document and collect each overlay
  // root, as the fixed renderer's openLayers pass does. These fragments are
  // extracted separately and merged with layer-only semantics below.
  const layerDocuments = [];
  const layerFailures = [];
  let layerSetupError = earlyLayerSetupError;
  if (typeof layerRenderer.renderJobOpenLayers === 'function') {
    let layerDocumentReady = earlyLayerSetupError == null;
    for (const job of jobs) {
      const item = {
        name: job.name, label: job.label, tree: job.tree, openTree: job.openTree ?? undefined,
        open: job.open, openable: job.openable, onlyOpen: job.onlyOpen, template: job.template ?? undefined,
      };
      if (!layerRenderer.sheetFixtureOpenable(item) && !job.layerCandidate) continue;
      try {
        if (!layerDocumentReady) {
          await installLayerDocument();
          layerDocumentReady = true;
        }
      } catch (error) {
        layerSetupError = String(error?.message ?? error);
        break;
      }
      const drawn = await layerRenderer.renderJobOpenLayers(item);
      if (typeof drawn === 'string') {
        if (drawn) layerDocuments.push(drawn);
      } else layerFailures.push({name: job.name, label: job.label, error: drawn.error});
    }
  }
  return {
    css, targetNames, targetRows, tokenNames, documents, layerDocuments, failures, layerFailures,
    layerSetupError, jobs, openVariants, mountedDocuments,
  };
}

/** Extract, annotate and cache a rendered census (the second half of renderVueThemeCensus). */
async function finishCensus({
  key, cache, started, css, targetNames, targetRows, documents, layerDocuments, failures,
  layerFailures, layerSetupError, jobs, openVariants, mountedDocuments, toolsFile, extractWithLayers,
}) {
  // Media-surface attribution is the extraction layer's newest and most
  // fragile path. If it ever refuses the real catalog, the compile chain
  // degrades to a census without media annotations rather than failing the
  // compile: the surface markup still renders and is measured as ordinary
  // content. The extraction module's content is part of the cache key, so
  // full fidelity returns automatically on the first fixed input.
  let mediaStripped = false;
  let extracted;
  let runtimePaint = {indicators: [], inlineStates: []};
  try {
    extracted = extractWithLayers(documents, layerDocuments);
    runtimePaint = applyVueRuntimePaint(extracted, {
      sources: await readRuntimePaintSources(),
      targetRows,
    });
  } catch (error) {
    const stripped = documents.map(document => document.replace(/\sdata-astryx-media(?:=(?:"[^"]*"|'[^']*'|[^\s>]+))?/g, ''));
    try {
      extracted = extractWithLayers(
        stripped,
        layerDocuments.map(document => document.replace(/\sdata-astryx-media(?:=(?:"[^"]*"|'[^']*'|[^\s>]+))?/g, '')),
      );
      runtimePaint = applyVueRuntimePaint(extracted, {
        sources: await readRuntimePaintSources(),
        targetRows,
      });
      mediaStripped = true;
    } catch {
      throw error;
    }
  }
  // The palette-tools bundle file name rides on the census so the synchronous
  // contrast analysis can require it without its own build pipeline. It is a
  // small string; the bundle itself lives beside the census cache records.
  const census = serializeCensus(extracted);
  if (toolsFile) census.paletteToolsFile = toolsFile;
  const provenance = {
    cache: 'miss', key,
    jobs: jobs.length, documents: documents.length, openVariants, mountedDocuments,
    rendered: census.rendered, pairs: census.pairs.length,
    failures,
    layerDocuments: layerDocuments.length,
    ...(extracted.layerParts ? {layerParts: extracted.layerParts} : {}),
    ...(layerFailures.length ? {layerFailures} : {}),
    ...(layerSetupError ? {layerSetupError} : {}),
    ...(mediaStripped ? {mediaStripped: true} : {}),
    runtimePaint,
    ...(toolsFile ? {paletteTools: true} : {}),
  };
  const record = {format: cacheFormat, key, census, targetNames, provenance};
  if (cache) await writeCache(key, record);
  return {census, targetNames, provenance: {...provenance, durationMs: Math.round(performance.now() - started)}};
}

/**
 * Require the cached palette-tools bundle a census carries, or null when the
 * file is absent or the census never carried one (hand-written fixtures). The
 * bundle is self-contained CJS, so this never reaches the network or vite.
 * @param {any} census
 * @returns {{generateTonalPalette: (input: any) => any, grownGrays: (seed: string, mode: 'light' | 'dark') => Record<string, string> | null} | null}
 */
export function loadCensusPaletteTools(census) {
  const file = census?.paletteToolsFile;
  if (typeof file !== 'string' || !/^tools-[\da-f]+\.cjs$/.test(file)) return null;
  try {
    const require = createRequire(import.meta.url);
    const loaded = require(join(cacheDirectory, file));
    return typeof loaded?.generateTonalPalette === 'function' ? loaded : null;
  } catch {
    return null;
  }
}

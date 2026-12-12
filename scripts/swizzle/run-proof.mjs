// Copyright (c) Meta Platforms, Inc. and affiliates.

import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {
  copyFileSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync,
  rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, relative, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import vue from '@vitejs/plugin-vue';
import {build, createServer, preview} from 'vite';
import {planVueSwizzleProof} from '../release/plan-swizzle-proof.mjs';
import {planVueSwizzle} from './module-graph.mjs';
import {listVueSwizzleTargets} from './registry.mjs';
import {coreSamples} from './samples-core.mjs';
import {labChartSamples} from './samples-lab-chart.mjs';
import {labSamples} from './samples-lab.mjs';
import {richTextSamples} from './samples-richtext.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const entry = 'src/proof.ts';
const tools = ['vue', '@vue/server-renderer', 'typescript', 'vite'];
const nonVisual = new Map([
  ['core__InteractiveRoleContext', 'Context API'],
  ['core__NavItem', 'Style module'],
  ['core__SizeContext', 'Context API'],
]);
const alternateExport = {
  core__Chat: 'ChatMessage',
  core__NavItem: 'navItemStyles',
  core__NavMenu: 'NavHeadingMenu',
  core__Resizable: 'useResizable',
  core__SnapPaging: 'useSnapPaging',
  core__Swipe: 'createSwipe',
};
const samples = {
  ...coreSamples, ...labChartSamples, ...labSamples, ...richTextSamples,
  core__CommentPin: labSamples.lab__CommentPin,
  core__SelectableCardGroup: labSamples.lab__SelectableCardGroup,
  core__TransferList: labSamples.lab__TransferList,
};
const smokeProps = {
  core__AlertDialog: {isOpen: true, title: 'Delete file?', description: 'This cannot be undone.', actionLabel: 'Delete'},
  core__Badge: {label: 'Active'},
  core__Button: {label: 'Continue'},
  core__Citation: {source: {title: 'Design source', url: 'https://example.com/design'}, number: 1},
  // Mirrors the doc's playground defaults, which is what the pinned proof
  // renders: `code` is required and plaintext would skip the tokenizer path.
  core__CodeBlock: {
    code: 'import {Button} from \'@astryxdesign/core/Button\';\n\nexport function App() {\n  return <Button label="Hello" variant="primary" />;\n}',
    language: 'tsx',
  },
  core__Heading: {level: 2},
  core__Kbd: {keys: 'mod+k'},
  core__Link: {href: '#proof'},
  core__TextInput: {label: 'Search'},
  core__Tooltip: {content: 'Additional information'},
  core__DateInput: {label: 'Start date'},
  core__DateRangeInput: {label: 'Trip dates', value: null},
  core__DateTimeInput: {label: 'Meeting'},
  // `label` is a required prop (it is the progressbar's accessible name); the
  // doc's playground defaults pair it with the value.
  core__ProgressBar: {label: 'Uploading files', value: 25},
  core__SelectableCard: {label: 'Standard shipping', isSelected: false},
  core__Toast: {body: 'Changes saved'},
  charts__ChartAxis: {position: 'bottom'},
  charts__ChartGrid: {horizontal: true},
  charts__ChartLegend: {items: [{label: 'Revenue', color: '#2468b8', type: 'bar'}]},
  charts__ChartSwatch: {color: '#2468b8'},
  // lab__TabBarMoreList is the upstream `needsNoSample` case: the rows require
  // the copy's private TabBarItem implementation, and the proof consumer props
  // serialize through JSON, which cannot carry the required `onChange` handler.
  // With no rows the proof exercises mount/SSR only, so no entry is needed here.
  richtext__RichTextEditor: {label: 'Notes'},
  vega__VegaChart: {spec: {
    $schema: 'https://vega.github.io/schema/vega-lite/v5.json',
    data: {values: [{month: 'Jan', revenue: 3}, {month: 'Feb', revenue: 5}, {month: 'Mar', revenue: 4}]},
    mark: 'bar', encoding: {x: {field: 'month', type: 'nominal'}, y: {field: 'revenue', type: 'quantitative'}},
  }},
};

const keyOf = ({packageName, component}) => `${packageName.slice('@syntrofic/'.length)}__${component}`;
const existing = path => lstatSync(path, {throwIfNoEntry: false}) != null;

function selectedWork(planPath, slice) {
  const current = planVueSwizzleProof(root);
  const bytes = planPath ? readFileSync(planPath) : null;
  const plan = bytes ? JSON.parse(bytes) : current;
  if (plan.renderer !== 'vue' || plan.registrySha256 !== current.registrySha256 ||
      plan.offered !== current.offered || !Array.isArray(plan.slices) ||
      plan.slices.length !== current.slices.length ||
      !['all', 'affected', 'none'].includes(plan.mode)) {
    throw new Error('Swizzle proof plan does not match the current Vue registry.');
  }

  const selected = [];
  for (const [index, expected] of current.slices.entries()) {
    const actual = plan.slices[index];
    if (actual?.slice !== expected.slice || !Array.isArray(actual.targets) ||
        (plan.mode === 'all' && actual.targets.length !== expected.targets.length) ||
        (plan.mode === 'none' && actual.targets.length !== 0)) {
      throw new Error(`Invalid Swizzle proof slice ${expected.slice}.`);
    }
    let previous = -1;
    for (const target of actual.targets) {
      const next = expected.targets.findIndex(candidate =>
        candidate.key === target?.key && candidate.name === target.name &&
        candidate.pkg === target.pkg && candidate.sourceImport === target.sourceImport,
      );
      if (next <= previous) throw new Error(`Unexpected or out-of-order target in slice ${expected.slice}.`);
      previous = next;
      if (!slice || slice === expected.slice) selected.push({key: target.key, slice: expected.slice});
    }
  }
  if (slice && !current.slices.some(item => item.slice === slice)) {
    throw new Error(`Unknown Swizzle slice ${slice}.`);
  }
  return {
    selected, mode: plan.mode, registrySha256: current.registrySha256,
    plannedSha: plan.sha ?? null,
    planSha256: bytes ? createHash('sha256').update(bytes).digest('hex') : null,
  };
}

function runNode(args, cwd, timeout = 180_000) {
  const result = spawnSync(process.execPath, args, {
    cwd, encoding: 'utf8', timeout, maxBuffer: 8 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error([result.stdout, result.stderr].filter(Boolean).join('\n').trim() || `Node exited with ${result.signal ?? result.status}`);
  return result.stdout;
}

function workspacePackages() {
  const packages = new Map();
  for (const directory of readdirSync(join(root, 'packages'), {withFileTypes: true})) {
    if (!directory.isDirectory()) continue;
    const path = join(root, 'packages', directory.name);
    const file = join(path, 'package.json');
    if (!existing(file)) continue;
    const manifest = JSON.parse(readFileSync(file, 'utf8'));
    if (manifest.name) packages.set(manifest.name, path);
  }
  return packages;
}

function linkProjectDependencies(project, packages, owner, names) {
  const links = new Map();
  function link(name) {
    if (!/^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/i.test(name) ||
        name.split('/').some(part => part === '.' || part === '..')) {
      throw new Error(`Invalid proof dependency ${name}`);
    }
    if (links.has(name)) return;
    const source = packages.get(name) ??
      [packages.get(owner), root, ...packages.values()].filter(Boolean)
        .map(path => join(path, 'node_modules', name)).find(existing);
    if (!source) throw new Error(`Local proof dependency is unavailable: ${name}`);
    const destination = join(project, 'node_modules', name);
    mkdirSync(dirname(destination), {recursive: true});
    symlinkSync(realpathSync(source), destination, 'junction');
    links.set(name, '*');
  }

  for (const name of new Set([...tools, owner, ...names])) {
    link(name);
    if (name.startsWith('@types/') || name.startsWith('@syntrofic/')) continue;
    const types = `@types/${name.replace(/^@([^/]+)\//, '$1__')}`;
    if ([packages.get(owner), root, ...packages.values()].filter(Boolean)
      .some(path => existing(join(path, 'node_modules', types)))) link(types);
  }
  writeFileSync(join(project, 'package.json'), JSON.stringify({
    name: 'syntrofic-swizzle-proof', private: true, type: 'module',
    dependencies: Object.fromEntries(links),
  }));
}

function verifyCopy(project, target, plan) {
  const stdout = runNode([
    fileURLToPath(new URL('swizzle.mjs', import.meta.url)),
    target.component, '--package', target.packageName,
  ], project);
  const {type, data} = JSON.parse(stdout);
  const expected = join(project, 'components', 'syntrofic', target.component);
  const files = [...plan.files.keys()].sort();
  if (type !== 'swizzle.copy' || data?.component !== target.component ||
      data.package !== target.packageName || data.sourceImport !== target.exportPath ||
      data.version !== plan.version || data.outputDir !== expected || data.filesCopied !== files.length ||
      JSON.stringify(data.files) !== JSON.stringify(files)) {
    throw new Error('Swizzle CLI copy receipt diverges from the source plan.');
  }
  for (const [file, bytes] of plan.files) {
    if (!readFileSync(join(expected, file)).equals(bytes)) throw new Error(`Unexpected copy bytes: ${file}`);
    // Exported `.stylex` internals are the one allowed exception: their module
    // path is the style identity shared with the owner package. Every internal
    // import in the copy is checked, not just the first one in the file.
    for (const match of bytes.toString('utf8').matchAll(/@syntrofic\/[a-z-]+\/internal\/[a-z0-9/.-]+/giu)) {
      if (!match[0].endsWith('.stylex') && match[0] !== '@syntrofic/core/internal/reorder') {
        throw new Error(`Swizzle copy imports non-public internal module ${match[0]} from ${file}`);
      }
    }
  }
  return expected;
}

function writeConsumer(project, destination, target, key, chromium) {
  const specifier = '../' + relative(project, join(destination, 'index.ts')).split('\\').join('/').replace(/\.ts$/, '');
  const name = alternateExport[key] ?? target.component;
  const chartSlot = {ChartAxis: 'axes', ChartGrid: 'grid', ChartTooltip: 'interactions'}[name];
  const chartSample = target.packageName === '@syntrofic/charts' && (name === 'Chart' || chartSlot);
  const chartImports = chartSample ? "import {Chart, bar} from '@syntrofic/charts';" : '';
  const props = JSON.stringify(smokeProps[key] ?? {});
  const sampleProps = name === 'ChartTooltip' ? '{series}' : props;
  const slots = key === 'core__Heading' ? `, () => 'Section title'` : '';
  const sample = samples[key];
  const sampleSource = sample?.toString();
  const sampleBody = sampleSource?.slice(sampleSource.indexOf('=>') + 2) ?? '';
  const importsPackage = /\bpkg\b/u.test(sampleBody);
  const importsCore = /\bcore\b/u.test(sampleBody);
  const render = sample ? `renderSample(exports[name], copied, ${importsPackage ? 'pkg' : '{}'},
    h, ref, ${importsCore ? 'core' : '{}'})` : chartSample
    ? `h(${chartSlot ? 'Chart' : 'exports[name] as Component'}, {
      data: [{month: 'Jan', revenue: 3}, {month: 'Feb', revenue: 5}, {month: 'Mar', revenue: 4}],
      xKey: 'month', series, title: 'Revenue',
    }${chartSlot ? `, {${chartSlot}: () => h(exports[name] as Component, ${sampleProps})}` : ''})`
    : `h(exports[name] as Component, ${props}${slots})`;
  mkdirSync(join(project, 'src'));
  const mediaDirectory = join(root, 'packages/lab/src/MediaPlayer');
  if (chromium && dirname(target.source) === mediaDirectory) {
    mkdirSync(join(project, 'public'));
    copyFileSync(join(root, 'apps/playground/public/template-assets/Nature-1.mp4'), join(project, 'public/clip.mp4'));
  }
  if (sample) {
    writeFileSync(join(project, 'src/sample.js'), `export default (${sampleSource});\n`);
    writeFileSync(join(project, 'src/sample.d.ts'), `
import type {VNodeChild, h, ref} from 'vue';
export default function renderSample(component: unknown, copied: object, pkg: object, create: typeof h, createRef: typeof ref, core: object): VNodeChild;
`);
  }
  writeFileSync(join(project, entry), `
import {createSSRApp, defineComponent, h, ref, type Component} from 'vue';
import * as copied from ${JSON.stringify(specifier)};
${importsPackage ? `import * as pkg from ${JSON.stringify(target.packageName)};` : ''}
${importsCore ? "import * as core from '@syntrofic/core';" : ''}
${sample ? "import renderSample from './sample.js';" : ''}
${chartImports}
${chartSample ? "const series = [bar('revenue', {label: 'Revenue'})];" : ''}
const exports = copied as Record<string, unknown>;
const name = ${JSON.stringify(name)};
const nonVisual = ${JSON.stringify(nonVisual.has(key))};
export function checkEntry() {
  if (exports[name] == null) {
    throw new Error('Missing copied export: ' + name);
  }
}
const Proof = defineComponent({
  setup() {
    checkEntry();
    return () => h('main', {'data-proof': name}, nonVisual ? [] :
      [${render}]);
  },
});
export function createProofApp() {
  return createSSRApp(Proof);
}
`);
  writeFileSync(join(project, 'src/ssr.ts'), `
import {renderToString} from '@vue/server-renderer';
import {checkEntry, createProofApp} from './proof';
export {checkEntry};
export async function renderProof() { return renderToString(createProofApp()); }
`);
  writeFileSync(join(project, 'src/client.ts'), `
import '@syntrofic/core/reset.css';
import '@syntrofic/core/tokens.css';
import {createProofApp} from './proof';
const app = createProofApp();
app.mount('#app');
document.body.dataset.proofMounted = 'yes';
`);
  writeFileSync(join(project, 'index.html'), '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Vue Swizzle proof</title></head><body><div id="app"></div><script type="module" src="/src/client.ts"></script></body></html>');
  writeFileSync(join(project, 'tsconfig.json'), JSON.stringify({
    extends: join(root, 'tsconfig.base.json'),
    compilerOptions: {noEmit: true, types: ['vite/client']},
    include: ['src/**/*.ts', 'components/**/*.ts', 'components/**/*.vue'],
  }));
}

function viteConfig(project, packages) {
  return {
    root: project,
    configFile: false,
    logLevel: 'silent',
    cacheDir: join(project, '.vite'),
    plugins: [vue()],
    css: {lightningcss: {exclude: 4}}, // Preserve :dir() in the production bundle.
    build: {reportCompressedSize: false},
    define: {__VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'true'},
    resolve: {dedupe: ['vue', '@vue/server-renderer']},
    server: {fs: {allow: [project, root]}, watch: null},
    ssr: {noExternal: [...packages.keys()]},
  };
}

async function serverRender(project, packages, key) {
  const config = viteConfig(project, packages);
  const server = await createServer({
    ...config,
    server: {...config.server, middlewareMode: true, ws: false},
    appType: 'custom',
  });
  try {
    const module = await server.ssrLoadModule('/src/ssr.ts');
    module.checkEntry();
    if (nonVisual.has(key)) return null;
    const html = await module.renderProof();
    if (!/<main data-proof="[^"]+">/.test(html)) throw new Error('SSR did not render the proof root.');
    if (key === 'core__CodeBlock' && (!html.includes('data-language="tsx"') ||
        !html.includes('astryx-token-') || !html.includes('Hello'))) {
      throw new Error('CodeBlock SSR did not render the highlighted TSX example.');
    }
    return html;
  } finally {
    await server.close();
  }
}

async function chromiumRender(browser, project, packages, html) {
  const index = join(project, 'dist/index.html');
  const template = readFileSync(index, 'utf8');
  if (!template.includes('<div id="app"></div>')) throw new Error('Missing hydration container in Vite output.');
  writeFileSync(index, template.replace('<div id="app"></div>', () => `<div id="app">${html}</div>`));
  const server = await preview({
    ...viteConfig(project, packages),
    preview: {host: '127.0.0.1', port: 0, strictPort: true},
  });
  let page;
  try {
    const address = server.httpServer.address();
    if (!address || typeof address === 'string') throw new Error('Chromium preview has no TCP address.');
    page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error' || /hydration.*mismatch/i.test(message.text())) errors.push(message.text());
    });
    try {
      await page.goto(`http://127.0.0.1:${address.port}/`, {waitUntil: 'domcontentloaded', timeout: 20_000});
      // Portal and trigger-only components can leave a zero-height root.
      // The marker records that the SSR application actually mounted.
      await page.locator('body[data-proof-mounted="yes"] #app > main[data-proof]')
        .waitFor({state: 'attached', timeout: 20_000});
    } catch (error) {
      if (errors.length) throw new Error(errors.join('\n'), {cause: error});
      throw error;
    }
    if (errors.length) throw new Error(errors.join('\n'));
  } finally {
    try {
      await page?.close();
    } finally {
      await new Promise((resolve, reject) => {
        server.httpServer.close(error => error ? reject(error) : resolve());
        server.httpServer.closeAllConnections();
      });
    }
  }
}

async function prove({target, key, slice, packages, browser, browserError, chromium, typeCache, progress}) {
  const project = realpathSync(mkdtempSync(join(tmpdir(), 'syntrofic-swizzle-proof-')));
  const steps = [];
  async function step(name, action) {
    if (progress) console.error(`running ${key} · ${name}`);
    try {
      const value = await action();
      steps.push({name, status: 'passed'});
      return {ok: true, value};
    } catch (error) {
      steps.push({name, status: 'failed', error: String(error?.message ?? error).replaceAll(project, '<consumer>').slice(0, 8000)});
      return {ok: false};
    }
  }
  function skip(name, reason) {
    steps.push({name, status: 'skipped', reason});
  }

  try {
    const prepared = await step('eject', () => {
      const plan = planVueSwizzle(root, target);
      linkProjectDependencies(project, packages, target.packageName, ['@syntrofic/core', ...Object.keys(plan.dependencies)]);
      const destination = verifyCopy(project, target, plan);
      writeConsumer(project, destination, target, key, chromium);
    });
    if (prepared.ok) {
      await step('typecheck', () => runNode([
        join(root, 'node_modules/vue-tsc/bin/vue-tsc.js'), '--noEmit', '-p', join(project, 'tsconfig.json'),
        '--incremental', '--tsBuildInfoFile', join(typeCache, `${target.packageName.split('/').at(-1)}.tsbuildinfo`),
      ], project, 900_000));
      const bundled = await step('vite-build', () => build(viteConfig(project, packages)));
      const rendered = await step(nonVisual.has(key) ? 'ssr-import' : 'ssr', () => serverRender(project, packages, key));
      if (nonVisual.has(key)) skip('ssr', nonVisual.get(key));
      if (!chromium) skip('chromium', 'Disabled');
      else if (nonVisual.has(key)) skip('chromium', nonVisual.get(key));
      else if (!bundled.ok || !rendered.ok) skip('chromium', 'Prerequisite proof step failed');
      else await step('chromium', () => {
        if (browserError) throw browserError;
        return chromiumRender(browser, project, packages, rendered.value);
      });
    } else {
      for (const name of ['typecheck', 'vite-build', 'ssr', 'chromium']) skip(name, 'Ejection did not complete');
    }
  } finally {
    rmSync(project, {recursive: true, force: true});
  }
  return {key, slice, packageName: target.packageName, component: target.component,
    status: steps.some(step => step.status === 'failed') ? 'failed' : 'passed', steps};
}

async function main() {
  const {values} = parseArgs({options: {
    plan: {type: 'string'}, slice: {type: 'string'}, chromium: {type: 'boolean'}, progress: {type: 'boolean'},
  }});
  const {selected, ...evidence} = selectedWork(values.plan, values.slice);
  const packages = workspacePackages();
  const registry = new Map(listVueSwizzleTargets(root).map(target => [keyOf(target), target]));
  // Keep dependency diagnostics between compiler runs. Every target still has
  // a separate project and module graph, which TypeScript invalidates by path.
  const typeCache = realpathSync(mkdtempSync(join(tmpdir(), 'syntrofic-swizzle-types-')));
  const results = [];
  let browser;
  let browserError;
  try {
    if (values.chromium && selected.some(({key}) => !nonVisual.has(key))) {
      try {
        const {chromium} = await import('playwright');
        browser = await chromium.launch();
      } catch (error) {
        browserError = error;
      }
    }
    for (const work of selected) {
      const result = await prove({
        ...work, target: registry.get(work.key), packages, browser, browserError, chromium: values.chromium, typeCache,
        progress: values.progress,
      });
      results.push(result);
      console.error(`${result.status} ${result.key}${result.steps.filter(step => step.status === 'failed').map(step => ` · ${step.name}: ${step.error.split('\n')[0]}`).join('')}`);
    }
  } finally {
    try {
      await browser?.close();
    } finally {
      rmSync(typeCache, {recursive: true, force: true});
    }
  }
  const failed = results.filter(result => result.status === 'failed').length;
  console.log(JSON.stringify({
    type: 'swizzle.vue-proof', evidenceSource: 'current-workspace', ...evidence,
    slice: values.slice ?? null, chromium: values.chromium === true,
    status: selected.length === 0 ? 'empty' : failed ? 'failed' : 'passed',
    passed: results.length - failed, failed, results,
  }, null, 2));
  if (failed) process.exitCode = 1;
}

if (process.argv[1] && lstatSync(process.argv[1], {throwIfNoEntry: false}) &&
    import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    await main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

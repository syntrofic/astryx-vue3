#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {lstat, readFile, realpath} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import vue from '@vitejs/plugin-vue';
import {createServer, normalizePath} from 'vite';
import {themeBinding} from './theme-editor-app-module.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const core = join(root, 'packages/core/src');
const pageModule = '/__syntrofic-theme-editor-preview.js';
const virtualModule = '\0syntrofic-theme-editor-preview';
const use = 'Usage: node scripts/theme-editor-preview.mjs <slug> [--source] [--mode light|dark|system] [--port <port> | --static | --png | --sheet [--section <name>] [--png]]';

async function regular(file) {
  try {
    if (!(await lstat(file)).isFile()) throw new Error(`${file} must be a regular file.`);
    return true;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return false;
  }
}

const fsImport = file => '/@fs/' + normalizePath(file).replace(/^\//, '');

async function run() {
  const {values, positionals} = parseArgs({
    allowPositionals: true,
    options: {
      source: {type: 'boolean'}, mode: {type: 'string', default: 'system'}, port: {type: 'string'},
      static: {type: 'boolean'}, png: {type: 'boolean'}, sheet: {type: 'boolean'}, section: {type: 'string'},
    },
  });
  const [slug] = positionals;
  const portValue = values.port ?? '4176';
  const port = Number(portValue);
  const sheet = values.sheet || values.section !== undefined;
  const offline = values.static || values.png || sheet;
  if (positionals.length !== 1 || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(slug) ||
      !['light', 'dark', 'system'].includes(values.mode) ||
      offline && values.port !== undefined ||
      !/^\d+$/.test(portValue) || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(use);
  }
  if (values.section !== undefined) {
    const {default: catalog} = await import('./theme-editor-preview/sheet.generated.json', {with: {type: 'json'}});
    if (!catalog.groups.some(group => group.id === values.section)) {
      throw new Error(`Choose a sheet section from ${catalog.groups.map(group => group.id).join(', ')}.`);
    }
  } else if (sheet && values.png) {
    throw new Error('Choose a --section for a sheet screenshot. The full sheet is available as HTML.');
  }

  const cwd = await realpath(process.cwd());
  const directory = join(cwd, 'themes', slug);
  const entry = join(directory, `${slug}${values.source ? '.theme.ts' : '.js'}`);
  if (!await regular(entry)) {
    throw new Error(`Missing ${entry}. ${values.source ? 'Create the authored Vue theme source.' : 'Compile the theme first or select --source.'}`);
  }
  const imports = [
    join(core, 'styles/reset.css'),
    join(core, 'styles/tokens.css'),
  ];
  const css = join(directory, `${slug}.css`);
  if (!values.source) {
    if (!await regular(css)) throw new Error(`Missing built stylesheet ${css}.`);
    imports.push(css);
  } else if (await regular(css) && (await readFile(css, 'utf8')).includes(`@import "./${slug}.base-fonts.css";`)) {
    imports.push(join(directory, `${slug}.base-fonts.css`));
  }
  const fonts = join(directory, `${slug}.fonts.css`);
  if (await regular(fonts)) imports.push(fonts);
  const previewView = join(root, 'scripts/theme-editor-preview', sheet ? 'ThemeEditorSheet.vue' : 'ThemeEditorPreview.vue');
  const heading = sheet ? values.section ?? 'every component' : 'sample page';
  const stem = sheet ? values.section ? `sheet-${values.section}` : 'sheet' : 'preview';
  const renderDocument = (style, script) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${slug}: ${heading}</title>${style}</head><body><div id="app"></div><noscript>Enable JavaScript to view the theme preview.</noscript>${script}</body></html>`;
  const fileImport = offline ? normalizePath : fsImport;
  const themeModule = JSON.stringify(fileImport(entry));
  const binding = themeBinding(slug);
  const main = `
import {createApp} from 'vue';
import ThemeEditorPreview from ${JSON.stringify(fileImport(previewView))};
import * as built from ${themeModule};
${offline ? `import {${binding} as theme} from ${themeModule};` : `const theme = built[${JSON.stringify(binding)}];`}
${imports.map(file => `import ${JSON.stringify(fileImport(file))};`).join('\n')}
const root = document.getElementById('app');
if (!theme || theme.name !== ${JSON.stringify(slug)} || !theme.tokens || ${values.source ? 'theme.__built' : '!theme.__built'}) {
  root.dataset.syntroficThemePreview = 'error';
  root.setAttribute('role', 'alert');
  root.textContent = ${JSON.stringify(`Expected ${binding} to be a ${values.source ? 'Vue defineTheme' : 'compiled Vue'} descriptor for "${slug}".`)};
} else {
  createApp(ThemeEditorPreview, {theme, initialMode: ${JSON.stringify(values.mode)}, colorModes: built.colorModes, section: ${JSON.stringify(values.section)}}).mount(root);
  const onlyMode = built.colorModes?.length === 1 ? built.colorModes[0] : undefined;
  if (onlyMode === 'light' || onlyMode === 'dark') root.dataset.syntroficThemeMode = onlyMode;
  root.dataset.syntroficThemePreview = 'ready';
}`;

  const preview = {
    name: 'syntrofic-theme-editor-preview',
    resolveId(id) {if (id === pageModule) return virtualModule;},
    load(id) {if (id === virtualModule) return main;},
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        if (request.method !== 'GET' || request.url?.split('?')[0] !== '/') return next();
        try {
          const html = await server.transformIndexHtml('/', renderDocument('', `<script type="module" src="${pageModule}"></script>`));
          response.setHeader('Content-Type', 'text/html; charset=utf-8');
          response.end(html);
        } catch (error) {
          next(error);
        }
      });
    },
  };

  const coreRoot = join(root, 'packages/core');
  const require = createRequire(import.meta.url);
  const vuePackage = require.resolve('vue/package.json');
  const {module: vueModule} = JSON.parse(await readFile(vuePackage, 'utf8'));
  const {exports: coreExports} = JSON.parse(await readFile(join(coreRoot, 'package.json'), 'utf8'));
  const aliases = Object.entries(coreExports).flatMap(([key, target]) => {
    const path = typeof target === 'string' ? target : target?.default;
    if (typeof path !== 'string' || key.includes('*')) return [];
    const specifier = ('@syntrofic/core' + key.slice(1)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return [{find: new RegExp(`^${specifier}$`), replacement: join(coreRoot, path)}];
  });
  const config = {
    root: cwd, configFile: false, appType: 'custom', plugins: [preview, vue()],
    resolve: {alias: [{find: /^vue$/, replacement: join(dirname(vuePackage), vueModule)}, ...aliases]},
    optimizeDeps: {noDiscovery: true, include: []},
  };
  if (offline) {
    if (await realpath(directory) !== directory) throw new Error(`${directory} must be a direct theme directory.`);
    const {writePreviewArtifacts} = await import('./theme-editor-preview-artifacts.mjs');
    for (const file of await writePreviewArtifacts({config, pageModule, renderDocument, directory, stem, mode: values.mode, png: values.png})) {
      console.log(`Theme preview: ${file}`);
    }
    return;
  }
  const server = await createServer({
    ...config,
    server: {host: '127.0.0.1', port, strictPort: true, fs: {allow: [cwd, root]}},
  });
  try {
    await server.listen();
    console.log(`Theme preview: http://127.0.0.1:${port}/`);
  } catch (error) {
    await server.close();
    throw error;
  }
}

await run().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});

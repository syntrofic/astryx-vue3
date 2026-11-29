import {defineConfig, type Plugin} from 'vite';
import vue from '@vitejs/plugin-vue';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const packageRoot = fileURLToPath(new URL('.', import.meta.url));
const manifest = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8'));
const themeLayerOrder = '@layer reset, astryx-base, astryx-theme;';

function runtimeEntries() {
  const entries: Record<string, string> = {
    index: path.join(packageRoot, 'src/index.ts'),
  };
  for (const [key, value] of Object.entries(manifest.exports)) {
    if (key === '.' || key.includes('*') || typeof value !== 'object' || value === null || Array.isArray(value)) continue;
    const source = (value as {development?: unknown; default?: unknown}).development ??
      (value as {default?: unknown}).default;
    if (typeof source !== 'string' || !source.startsWith('./src/') || !source.endsWith('.ts')) continue;
    const clean = key.replace(/^\.\//, '');
    const name = path.basename(source) === 'index.ts' ? `${clean}/index` : clean;
    entries[name] = path.join(packageRoot, source);
  }
  for (const entry of fs.readdirSync(path.join(packageRoot, 'src/components'), {withFileTypes: true})) {
    if (!entry.isDirectory()) continue;
    const file = path.join(packageRoot, 'src/components', entry.name, 'index.ts');
    if (fs.existsSync(file)) entries[`${entry.name}/index`] = file;
  }
  // Upstream exposes the nine CodeBlock language grammars as deep public
  // subpaths (`@astryxdesign/core/CodeBlock/languages/<lang>`). The `./*`
  // wildcard export resolves them directory-style in both development
  // (`src/components/CodeBlock/languages/<lang>/index.ts` shims) and production
  // (`dist/CodeBlock/languages/<lang>/index.js`), so each shim directory must
  // be a lib entry of its own; nothing else imports them statically, and
  // without these entries the production files never exist.
  const languagesDir = path.join(packageRoot, 'src/components/CodeBlock/languages');
  if (fs.existsSync(languagesDir)) {
    for (const entry of fs.readdirSync(languagesDir, {withFileTypes: true})) {
      if (!entry.isDirectory()) continue;
      const file = path.join(languagesDir, entry.name, 'index.ts');
      if (fs.existsSync(file)) entries[`CodeBlock/languages/${entry.name}/index`] = file;
    }
  }
  return entries;
}

/**
 * Make dist/core.css a complete astryx-base stylesheet rather than only the
 * component fragments collected from SFCs. The ordering statement is part of
 * the shipped artifact: unlike an app post-build rewrite, direct use of the
 * packaged CSS also creates reset before astryx-base before astryx-theme.
 */
function packagedCoreCss(): Plugin {
  return {
    name: 'syntrofic-packaged-core-css',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const asset = Object.values(bundle).find(
        item => item.type === 'asset' && item.fileName === 'core.css',
      );
      if (!asset || asset.type !== 'asset') {
        throw new Error('@syntrofic/core build did not emit dist/core.css');
      }
      const tokens = fs.readFileSync(path.join(packageRoot, 'src/styles/tokens.css'), 'utf8').trim();
      const css = typeof asset.source === 'string' ? asset.source : Buffer.from(asset.source).toString('utf8');
      asset.source = `${themeLayerOrder}\n${tokens}\n${css}`;
    },
  };
}

export default defineConfig({
  root: packageRoot,
  plugins: [vue(), packagedCoreCss()],
  // Preserve explicit and inherited direction (Lightning CSS Features.DirSelector).
  css: {lightningcss: {exclude: 4 | 1048576}},
  build: {
    lib: {
      entry: runtimeEntries(),
      formats: ['es'],
    },
    cssCodeSplit: false,
    rollupOptions: {
      external: ['vue'],
      output: {assetFileNames: assetInfo => (assetInfo.name?.endsWith('.css') ? 'core.css' : '[name][extname]')},
    },
  },
});

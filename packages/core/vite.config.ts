import {defineConfig, type Plugin} from 'vite';
import vue from '@vitejs/plugin-vue';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';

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


// Vite 8's default build target (baseline-widely-available), which core.css is minified for.
const CSS_TARGET_BROWSERS = ['chrome 107', 'edge 107', 'firefox 104', 'safari 16'];
const isRawCssModule = (id: string) => /\.css(?:$|\?)/.test(id) && !/[?&](?:inline|raw|url)\b/.test(id);
const isVueStyleModule = (id: string) => /\.vue\?vue&type=style&index=\d+/.test(id);

/**
 * On-demand CSS: next to the complete dist/core.css, emit one stylesheet per
 * component entry (`dist/css/<Name>.css`, exported as
 * `@syntrofic/core/css/<Name>.css`) plus `dist/css/base.css` (layer order and
 * token defaults). Each file holds the styles of every module the entry
 * statically imports, in the same module order core.css uses, so a page that
 * imports base.css + the stylesheets of the components it renders gets the
 * same rules as core.css for those components. Shared helper styles (focus
 * rings, input chrome) are repeated in every file that needs them.
 */
function perComponentCss(): Plugin {
  const sources = new Map<string, {file: string; code: string}>();
  return {
    name: 'syntrofic-per-component-css',
    enforce: 'pre',
    transform(code, id) {
      if (isVueStyleModule(id)) {
        const [file = id, query = ''] = id.split('?');
        const index = /index=(\d+)/.exec(query)?.[1] ?? '0';
        // `<style src>` blocks carry their source file's content already.
        sources.set(id, {file: `${file}.style-${index}.css`, code});
      } else if (isRawCssModule(id)) {
        sources.set(id, {file: id.split('?')[0] ?? id, code});
      }
      return null;
    },
    async generateBundle() {
      const lightningcss = createRequire(createRequire(import.meta.url).resolve('vite'))('lightningcss') as typeof import('lightningcss');
      // Lazily imported parts (e.g. a menu's bottom-sheet presentation) still
      // need their styles once the component renders them.
      const importsOf = (id: string) => {
        const info = this.getModuleInfo(id);
        return info == null ? [] : [...info.importedIds, ...info.dynamicallyImportedIds];
      };
      // Global module order: depth-first post-order over static imports from
      // the package entries, i.e. ES module evaluation order.
      const rank = new Map<string, number>();
      const visit = (id: string, seen: Set<string>) => {
        if (seen.has(id)) return;
        seen.add(id);
        for (const child of importsOf(id)) visit(child, seen);
        if (sources.has(id) && !rank.has(id)) rank.set(id, rank.size);
      };
      const entries = runtimeEntries();
      const globalSeen = new Set<string>();
      for (const file of Object.values(entries)) visit(file, globalSeen);

      const files = new Map(Array.from(sources.values(), source => [source.file, source.code]));
      const targets = lightningcss.browserslistToTargets(CSS_TARGET_BROWSERS);
      const compile = async (ids: string[]) => {
        const root = path.join(packageRoot, 'src/__per-component-entry__.css');
        const body = ids.map(id => `@import ${JSON.stringify(sources.get(id)!.file)};`).join('\n');
        const {code} = await lightningcss.bundleAsync({
          filename: root,
          minify: true,
          targets,
          exclude: 4 | 1048576,
          resolver: {
            read: file => (file === root ? body : files.get(file) ?? fs.readFileSync(file, 'utf8')),
            resolve: (specifier, from) => (path.isAbsolute(specifier) && files.has(specifier) ? specifier : path.resolve(path.dirname(from), specifier)),
          },
        });
        return code.toString();
      };

      const tokens = fs.readFileSync(path.join(packageRoot, 'src/styles/tokens.css'), 'utf8').trim();
      this.emitFile({type: 'asset', fileName: 'css/base.css', source: `${themeLayerOrder}\n${tokens}\n`});
      const componentsDir = path.join(packageRoot, 'src/components');
      for (const [name, file] of Object.entries(entries)) {
        if (name === 'index' || name.includes('/languages/')) continue;
        const isComponent = file.startsWith(componentsDir + path.sep) && name.endsWith('/index');
        const seen = new Set<string>();
        const reach = (id: string) => {
          if (seen.has(id)) return;
          seen.add(id);
          for (const child of importsOf(id)) reach(child);
        };
        reach(file);
        const ids = [...seen].filter(id => rank.has(id)).sort((a, b) => rank.get(a)! - rank.get(b)!);
        if (ids.length === 0 && !isComponent) continue;
        const css = ids.length > 0 ? await compile(ids) : '';
        const cssName = name.endsWith('/index') ? name.slice(0, -'/index'.length) : name;
        this.emitFile({type: 'asset', fileName: `css/${cssName}.css`, source: `${themeLayerOrder}\n${css}`});
      }
    },
  };
}

export default defineConfig({
  root: packageRoot,
  plugins: [perComponentCss(), vue(), packagedCoreCss()],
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

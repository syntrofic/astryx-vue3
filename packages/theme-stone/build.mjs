import {copyFileSync, cpSync, existsSync, mkdirSync, rmSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const packageRoot = fileURLToPath(new URL('.', import.meta.url));
const slug = path.basename(packageRoot).replace(/^theme-/, '');
// [source, target] pairs — a list, not a map: one source can copy to both
// dist/ and the package root.
const copies = [
  ['src/source.js', 'dist/source.mjs'],
  ['src/source.d.ts', 'dist/source.d.ts'],
  ['src/source.d.ts', 'dist/source.d.cts'],
  ['src/built.js', `dist/${slug}.js`],
  ['src/built.d.ts', `dist/${slug}.d.ts`],
  ['src/icons.mjs', 'dist/icons.mjs'],
  ['src/theme.css', 'dist/theme.css'],
  ['src/theme.css.d.ts', 'dist/theme.css.d.ts'],
  // Upstream package-root layout (parity with @astryxdesign/theme-<slug>):
  // fonts.css, fonts.css.d.ts, theme.css.d.ts and fonts/ live at the package
  // root. The vendored masters stay in src/ (sha256-tracked); these are
  // byte-identical derived copies, refreshed here on every build.
  ['src/fonts.css', 'fonts.css'],
  ['src/fonts.css.d.ts', 'fonts.css.d.ts'],
  ['src/theme.css.d.ts', 'theme.css.d.ts'],
];

for (const [source] of copies) {
  if (!existsSync(path.join(packageRoot, source))) throw new Error(`missing theme build input ${source}`);
}
if (!existsSync(path.join(packageRoot, 'src/fonts'))) throw new Error('missing theme build input src/fonts');
rmSync(path.join(packageRoot, 'dist'), {recursive: true, force: true});
mkdirSync(path.join(packageRoot, 'dist'), {recursive: true});
for (const [source, target] of copies) {
  copyFileSync(path.join(packageRoot, source), path.join(packageRoot, target));
}
rmSync(path.join(packageRoot, 'fonts'), {recursive: true, force: true});
cpSync(path.join(packageRoot, 'src/fonts'), path.join(packageRoot, 'fonts'), {recursive: true});

// CommonJS entry for require() consumers (upstream ships dist/source.cjs the
// same way). The build bundles the icon registry inline and keeps the
// @syntrofic/core subpaths external, exactly like upstream keeps
// @astryxdesign/core external: require() of them resolves the core ESM entry
// through Node's require(esm) support (Node >= 22.12), as it does upstream.
const {build} = await import('vite');
await build({
  configFile: false,
  logLevel: 'silent',
  build: {
    lib: {
      entry: path.join(packageRoot, 'src/source.js'),
      formats: ['cjs'],
      fileName: () => 'source.cjs',
    },
    outDir: path.join(packageRoot, 'dist'),
    emptyOutDir: false,
    minify: false,
    rollupOptions: {
      external: [/^@syntrofic\//],
    },
  },
});
if (!existsSync(path.join(packageRoot, 'dist/source.cjs'))) {
  throw new Error('theme build did not emit dist/source.cjs');
}
console.log(`@syntrofic/theme-${slug}: dist ready`);

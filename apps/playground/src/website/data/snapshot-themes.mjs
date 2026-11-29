// Snapshot the six pinned upstream Astryx theme objects as serializable data.
// Astryx source excerpts © Meta Platforms, Inc. and affiliates (MIT).
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  UPSTREAM_REVISION,
  UPSTREAM_ROOT,
  importFile,
  sanitizeForJson,
  withoutIcons,
  writeGeneratedJson,
} from './snapshot-upstream.mjs';

// Canonical registry order follows the upstream package registry (alphabetical).
const REGISTRY_ORDER = ['butter', 'gothic', 'matcha', 'neutral', 'stone', 'y2k'];
// Explorer order is upstream themeExplorerData.ts THEME_ORDER.
const EXPLORER_ORDER = ['neutral', 'stone', 'gothic', 'matcha', 'y2k', 'butter'];

const themeObjects = {};
const componentOverrides = {};
const themeObjectsFull = {};
const iconRegistry = {};
const packages = [];

for (const slug of REGISTRY_ORDER) {
  const packageName = `@astryxdesign/theme-${slug}`;
  const packageDir = path.join(UPSTREAM_ROOT, 'packages/themes', slug);
  const manifest = JSON.parse(fs.readFileSync(path.join(packageDir, 'package.json'), 'utf-8'));

  const builtModule = await importFile(path.join(packageDir, 'dist', `${slug}.js`));
  const builtTheme = builtModule[`${slug}Theme`];
  if (!builtTheme) throw new Error(`Missing built theme export ${slug}Theme`);

  // Upstream extracts component overrides from the full (main) export because
  // theme.css receives the compiled component rules. They are plain string maps.
  const fullModule = await importFile(path.join(packageDir, 'dist/source.mjs'));
  const fullTheme = fullModule[`${slug}Theme`];
  if (fullTheme?.components && Object.keys(fullTheme.components).length > 0) {
    componentOverrides[packageName] = sanitizeForJson(fullTheme.components);
  }

  themeObjects[packageName] = withoutIcons(builtTheme);
  themeObjectsFull[packageName] = {
    ...withoutIcons(builtTheme),
    components: componentOverrides[packageName],
  };
  iconRegistry[packageName] = {
    count: Object.keys(builtTheme.icons ?? {}).length,
    names: Object.keys(builtTheme.icons ?? {}),
  };
  packages.push({
    name: packageName,
    slug,
    displayName:
      manifest.displayName ||
      manifest.name
        .replace('@astryxdesign/', '')
        .replace('theme-', 'Theme: ')
        .replace(/^\w/, char => char.toUpperCase()),
    version: manifest.version,
    description: manifest.description || '',
    packagePath: `packages/themes/${slug}`,
    canaryOnly: manifest.astryx?.canaryOnly === true,
  });
}

await writeGeneratedJson('themeRegistry.generated.json', {
  target: 'canary',
  upstreamRevision: UPSTREAM_REVISION,
  themeCount: REGISTRY_ORDER.length,
  slugs: REGISTRY_ORDER,
  explorerOrder: EXPLORER_ORDER,
  packages,
  themeObjects,
  componentOverrides,
  themeObjectsFull,
  iconRegistry,
  cssImports: REGISTRY_ORDER.map(slug => `@import "@astryxdesign/theme-${slug}/theme.css";`),
});

console.log(`theme registry: ${REGISTRY_ORDER.length} themes (${REGISTRY_ORDER.join(', ')})`);
for (const slug of REGISTRY_ORDER) {
  const packageName = `@astryxdesign/theme-${slug}`;
  console.log(
    `  ${slug}: ${Object.keys(themeObjects[packageName].tokens ?? {}).length} tokens, ${Object.keys(componentOverrides[packageName] ?? {}).length} component groups, ${iconRegistry[packageName].count} icon slots`,
  );
}

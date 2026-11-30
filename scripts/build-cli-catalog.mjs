#!/usr/bin/env node
import {mkdirSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const website = join(root, 'apps/playground/src/website');
const readJson = file => JSON.parse(readFileSync(file, 'utf8'));

export function buildCatalog() {
  const storybook = join(website, 'pages/storybook');
  const components = readJson(join(storybook, 'vueStoryApi.generated.json'));
  const hooks = readJson(join(storybook, 'vueStoryFunctionApi.generated.json'));
  const specsDir = join(root, 'docs/specs/components');
  const specs = new Map(readdirSync(specsDir).filter(file => file.endsWith('.json')).map(file => {
    const spec = readJson(join(specsDir, file));
    return [spec.name, spec];
  }));
  const packages = {};
  for (const [name, entries] of Object.entries(components)) {
    const manifest = readJson(join(root, 'packages', name, 'package.json'));
    if (name === 'core') {
      for (const [component, api] of Object.entries(entries)) {
        const spec = specs.get(component);
        if (spec) Object.assign(api, {description: spec.description, keywords: spec.keywords});
        const source = api.sourcePath ?? '';
        if (!source.startsWith('packages/core/src/components/')) continue;
        const guide = join(root, dirname(source), 'README.md');
        let markdown;
        try {
          markdown = readFileSync(guide, 'utf8');
        } catch (error) {
          if (error.code === 'ENOENT') continue;
          throw error;
        }
        api.examples = Array.from(markdown.matchAll(/^```vue\s*\n([\s\S]*?)^```/gm), ([, example]) => example.trim())
          .filter(example => example.includes('@syntrofic/') && !example.includes('@astryxdesign/'))
          .slice(0, 2);
      }
    }
    packages[name] = {version: manifest.version, components: entries, hooks: hooks[name] ?? {}};
  }

  const css = readFileSync(join(root, 'packages/core/src/styles/tokens.css'), 'utf8');
  const tokens = Object.fromEntries(Array.from(css.matchAll(/^\s+(--[\w-]+):\s*([^;\r\n]+);/gm), ([, name, value]) => [name, value]));
  if (!tokens['--color-text-primary']) throw new Error('Missing base CSS tokens');

  const {templateMetadata} = readJson(join(website, 'data/templateRegistry.generated.json'));
  const metadata = new Map(templateMetadata.map(entry => [entry.slug, entry]));
  const templateMap = readFileSync(join(website, 'data/portedTemplates.ts'), 'utf8');
  const templates = Array.from(templateMap.matchAll(/^\s*(?:'([\w-]+)'|(\w+)):\s*portedTemplate\('([^']+)',\s*'([^']+\.vue)'/gm), ([, quoted, bare, label, file]) => {
    const slug = quoted ?? bare;
    const description = metadata.get(slug)?.description;
    const source = readFileSync(join(root, 'apps/playground/src/templates', file), 'utf8');
    return {slug, name: label, description, file, source};
  });
  const missing = templateMetadata.filter(entry => entry.isReady && !templates.some(template => template.slug === entry.slug));
  if (missing.length) throw new Error(`Missing Vue template entries: ${missing.map(entry => entry.slug).join(', ')}`);

  return {packages, tokens, templates};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const output = join(root, 'packages/cli/dist/catalog.json');
  mkdirSync(dirname(output), {recursive: true});
  const catalog = buildCatalog();
  writeFileSync(output, `${JSON.stringify(catalog)}\n`);
  console.log(`CLI catalog: ${Object.keys(catalog.packages).length} packages, ${catalog.templates.length} Vue templates, ${Object.keys(catalog.tokens).length} CSS tokens`);
}

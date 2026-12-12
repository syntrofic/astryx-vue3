import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {parseArgs} from 'node:util';
import {applyGuidance, planGuidance} from './agents.mjs';
import {declaredDependencies, findProject, installedVersion} from './project.mjs';
import {releaseSwizzleSource, swizzle, swizzleOptions} from './swizzle.mjs';

const version = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
const readCatalog = () => JSON.parse(readFileSync(new URL('../dist/catalog.json', import.meta.url), 'utf8'));

export const projectCommands = ['init', 'upgrade', 'doctor', 'component', 'hook', 'search', 'docs', 'template', 'swizzle'];
const help = `Syntrofic UI CLI for Vue

  syntrofic init [--to agents-md|skills]    Install project guidance
  syntrofic upgrade [--from <version>] [--apply]
                                           Check or refresh project guidance
  syntrofic doctor                        Diagnose the current project
  syntrofic component <Name> [--detail full]
  syntrofic component --list [--package core]
  syntrofic hook <Name>
  syntrofic search "<query>"               Find components, hooks, docs, and templates
  syntrofic docs [getting-started|principles|tokens|theme]
  syntrofic template <slug> | --list       Show ported Vue template source
  syntrofic swizzle --list [--package @syntrofic/lab]
  syntrofic swizzle <Name> [--package PACKAGE] [--output DIRECTORY] [--plan] [--overwrite]
                                           Copy Vue source for customization

Options: --json, --help, --version`;

const theme = `# Theme setup

Load the base styles and your theme CSS once in the app entry:

\`\`\`ts
import '@syntrofic/core/reset.css';
import '@syntrofic/core/styles.css';
import '@syntrofic/theme-neutral/theme.css';
\`\`\`

Use the installed theme descriptor at the app boundary:

\`\`\`vue
<script setup lang="ts">
import {Theme} from '@syntrofic/core/theme';
import {neutralTheme} from '@syntrofic/theme-neutral/built';
</script>

<template>
  <Theme :theme="neutralTheme" mode="system">
    <slot />
  </Theme>
</template>
\`\`\`

Check the project's existing theme before adding another. Use semantic tokens such as
\`var(--color-text-primary)\` and \`var(--color-background-surface)\` so the same UI follows light and dark mode.`;

const topics = {
  'getting-started': `# Getting started with Syntrofic UI

Use a Vue 3.5+ app and Node.js 22+. Download the matching GitHub release from
https://github.com/syntrofic/astryx-vue3/releases/tag/v${version} and verify its SHA-256.
Extract the archive under vendor/ and run \`node vendor/astryx-vue3/link.mjs\` from
the project root. This links Core, the themes and the CLI without a registry.
To keep @astryxdesign imports in a Vue project, add \`--astryx\` to link.mjs.
Both scopes point to the same Vue modules. Existing installations are left untouched.
Run \`node vendor/astryx-vue3/cli/bin/syntrofic.mjs init\` to set up project guidance.

Run \`syntrofic docs theme\` for the stylesheet imports and Theme wrapper.
Use \`syntrofic component Button\` to check the import and prop contract.`,
  principles: `# Design principles

- Start with the page and component conventions already in the project.
- Search for the interaction or template first. Reuse a library component or
  project wrapper when it covers the job.
- Check the Vue component's actual props, events, and slots before composing it.
- Use the existing theme, semantic colors, and token scales for visual changes.
- Give controls accessible names. Check keyboard navigation, focus, and narrow
  layouts. Verify loading, empty, error, and success states.
- Run the project's type check, tests and build. Use \`syntrofic doctor\` to verify setup.`,
  tokens: 'Base CSS token names and values. The active theme may override these defaults.',
  theme,
};

function packageRunner(project) {
  const local = 'vendor/astryx-vue3/cli/bin/syntrofic.mjs';
  if (existsSync(join(project.directory, local))) return `node ${local}`;
  const configured = project.manifest.packageManager?.split('@')[0];
  if (configured === 'pnpm' || existsSync(join(project.directory, 'pnpm-lock.yaml'))) return 'pnpm exec syntrofic';
  if (configured === 'yarn' || existsSync(join(project.directory, 'yarn.lock'))) return 'yarn syntrofic';
  if (configured === 'bun' || existsSync(join(project.directory, 'bun.lock'))) return 'bun run syntrofic';
  return 'node node_modules/@syntrofic/cli/bin/syntrofic.mjs';
}

const linkReleaseHelp = 'Extract the matching GitHub release and run node vendor/astryx-vue3/link.mjs.';

function diagnostics(project, catalog) {
  const checks = [];
  const add = (id, status, message, fix) => checks.push({id, status, message, ...(fix ? {fix} : {})});
  if (!project) {
    add('project', 'fail', 'No package.json found.', 'Run this command in the Vue application.');
    return checks;
  }
  const core = installedVersion(project, '@syntrofic/core');
  const vue = installedVersion(project, 'vue');
  add('vue', vue?.startsWith('3.') && Number(vue.split('.')[1]) >= 5 ? 'ok' : 'fail', vue ? `Vue ${vue}` : 'Vue is missing.', 'Syntrofic requires Vue 3.5 or newer in the Vue 3 series.');
  add('core', core ? 'ok' : 'fail', core ? `@syntrofic/core ${core}` : 'Syntrofic Core is missing.', core ? undefined : linkReleaseHelp);
  for (const [name, info] of Object.entries(catalog.packages)) {
    const installed = name === 'core' ? core : installedVersion(project, `@syntrofic/${name}`);
    if (installed && installed !== info.version) {
      add(`version-${name}`, 'fail', `Installed @syntrofic/${name} ${installed}, CLI catalog ${info.version}.`, linkReleaseHelp);
    }
  }
  const themeNames = [...new Set([
    ...Object.keys(declaredDependencies(project)).filter(name => name.startsWith('@syntrofic/theme-')),
    ...['butter', 'chocolate', 'gothic', 'matcha', 'neutral', 'stone', 'y2k'].map(name => `@syntrofic/theme-${name}`),
  ])];
  const themes = themeNames.filter(name => installedVersion(project, name));
  add('theme', themes.length ? 'ok' : 'warn', themes.length ? themes.join(', ') : 'No linked Syntrofic theme found.', themes.length ? undefined : `See ${packageRunner(project)} docs theme for setup. Custom themes can supply their own CSS.`);
  if (core) {
    const guidance = planGuidance(project, core, version, packageRunner(project));
    add('agent-docs', guidance.status === 'current' ? 'ok' : 'fail', `Project guidance is ${guidance.status} (${guidance.place}).`, guidance.status === 'current' ? undefined : `Run ${packageRunner(project)} init.`);
  }
  return checks;
}

function requireCatalogVersion(project, catalog, name) {
  const installed = installedVersion(project, `@syntrofic/${name}`);
  if (installed && installed !== catalog.packages[name].version) {
    throw new Error(`@syntrofic/${name} ${installed} is installed. This CLI documents ${catalog.packages[name].version}. ${linkReleaseHelp}`);
  }
}

function lookupEntries(catalog, key, packageName) {
  const packages = packageName ? [packageName.replace(/^@syntrofic\//, '')] : Object.keys(catalog.packages);
  return packages.flatMap(name => {
    const info = catalog.packages[name];
    if (!info) throw new Error(`Unknown Syntrofic package: ${name}`);
    return Object.entries(info[key]).map(([title, api]) => ({
      name: title,
      package: name,
      imports: api.importPaths?.length ? api.importPaths : [`@syntrofic/${name}`],
      ...api,
    }));
  });
}

function componentText(entry, detail) {
  const lines = [`# ${entry.name}`, `import {${entry.name}} from '${entry.imports[0]}';`];
  if (entry.description) lines.push('', entry.description);
  for (const {type, description} of entry.callSignatures ?? []) {
    lines.push('', type);
    if (detail === 'full' && description) lines.push(description);
  }
  for (const [label, members] of [['Props', entry.props], ['Events', entry.events], ['Slots', entry.slots]]) {
    if (!members?.length || detail === 'brief') continue;
    lines.push('', label);
    for (const {name, type, required, default: initial, description} of members) {
      const suffix = required ? ' (required)' : initial === undefined ? '' : ` (default ${initial})`;
      lines.push(`- ${name}${suffix}: ${type}`);
      if (detail === 'full' && description) lines.push(`  ${description.replaceAll('\n', '\n  ')}`);
    }
  }
  if (detail === 'full' && entry.examples?.length) lines.push('', 'Vue examples', ...entry.examples.map(source => `\`\`\`vue\n${source}\n\`\`\``));
  return lines.join('\n');
}

const itemText = ({kind, name, package: pkg, description}) =>
  `${kind ? `[${kind}] ` : ''}${name}${pkg ? ` (@syntrofic/${pkg})` : ''}${description ? ` — ${description}` : ''}`;

function search(catalog, query) {
  const normalize = value => value.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/[-_]/g, ' ');
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (!terms.length) throw new Error('Pass a term to search.');
  const entries = [
    ...Object.keys(topics).map(name => ({kind: 'docs', name})),
    ...lookupEntries(catalog, 'components').map(({name, package: pkg, description, keywords}) => ({kind: 'component', name, package: pkg, description, keywords})),
    ...lookupEntries(catalog, 'hooks').map(({name, package: pkg}) => ({kind: 'hook', name, package: pkg})),
    ...catalog.templates.map(({slug, name, description}) => ({kind: 'template', name: slug, label: name, description})),
  ];
  return entries.map(entry => {
    const name = normalize(entry.name);
    const extra = normalize([entry.description, entry.label, ...(entry.keywords ?? [])].filter(Boolean).join(' '));
    const score = terms.reduce((sum, term) => sum + (name === term ? 10 : name.includes(term) ? 4 : extra.includes(term) ? 1 : 0), 0);
    return {...entry, score};
  }).filter(entry => entry.score > 0).sort((a, b) => b.score - a.score).slice(0, 20);
}

export async function run(args, {cwd = process.cwd(), loadCatalog = readCatalog, loadSwizzle = releaseSwizzleSource, stdout = console.log, stderr = console.error} = {}) {
  const json = args.includes('--json');
  try {
    const {positionals, values} = parseArgs({args, allowPositionals: true, options: {
      json: {type: 'boolean'}, help: {type: 'boolean', short: 'h'}, version: {type: 'boolean', short: 'v'},
      to: {type: 'string'}, apply: {type: 'boolean'}, from: {type: 'string'},
      detail: {type: 'string'}, dense: {type: 'boolean'}, ...swizzleOptions,
    }});
    const [command, ...words] = positionals;
    const output = (type, data, rendered) => stdout(json ? JSON.stringify({apiVersion: 1, type, data}) : rendered);
    if (values.version) {
      output('version', {version}, version);
      return 0;
    }
    if (values.help || !command || command === 'help') {
      output('help', {commands: projectCommands}, help);
      return 0;
    }
    if (!projectCommands.includes(command)) throw new Error(`Unknown command: ${command}`);
    if (command === 'swizzle') {
      const invalid = Object.keys(values).find(key => key !== 'json' && !Object.hasOwn(swizzleOptions, key));
      if (invalid) throw new Error(`Unsupported swizzle option: --${invalid}`);
      const result = swizzle({values, positionals: words}, cwd, loadSwizzle());
      stdout(JSON.stringify({apiVersion: 1, ...result}, null, json ? 0 : 2));
      return 0;
    }
    if (values.output !== undefined || values.plan || values.overwrite) throw new Error('Use --output, --plan and --overwrite with swizzle.');
    if (command !== 'search' && words.length > (['init', 'upgrade', 'doctor'].includes(command) ? 0 : 1)) throw new Error(`Unexpected argument for ${command}`);
    if (values.to !== undefined && (command !== 'init' || !['agents-md', 'skills'].includes(values.to))) {
      throw new Error('Use syntrofic init --to agents-md or --to skills.');
    }
    if ((values.apply || values.from) && command !== 'upgrade') throw new Error('Use --apply and --from with upgrade.');
    if (values.detail && !['brief', 'compact', 'full'].includes(values.detail)) throw new Error('Use --detail brief, compact, or full.');

    const project = findProject(cwd);
    const catalog = loadCatalog();
    if (command === 'doctor') {
      const checks = diagnostics(project, catalog);
      output('doctor', {checks}, checks.map(({id, status, message, fix}) => `[${status}] ${id} — ${message}${fix && status !== 'ok' ? ` ${fix}` : ''}`).join('\n'));
      return Number(checks.some(check => check.status === 'fail'));
    }
    if (command === 'init' || command === 'upgrade') {
      const core = installedVersion(project, '@syntrofic/core');
      if (!core) throw new Error(`Run this in a Vue project with @syntrofic/core linked. ${linkReleaseHelp}`);
      requireCatalogVersion(project, catalog, 'core');
      const {place, status, changes} = planGuidance(project, core, version, packageRunner(project), values.to);
      const applied = command === 'init' || values.apply === true;
      if (applied) applyGuidance(project, changes);
      const files = changes.map(({name, action}) => ({name, action}));
      const lines = [`Syntrofic AI guidance: ${status} (${place})`, ...files.map(({name, action}) => `[${applied ? action : `would be ${action}`}] ${name}`)];
      if (!applied && files.length) lines.push(`Run ${packageRunner(project)} upgrade --apply to update.`);
      output(command, {core, version, from: values.from ?? null, place, status, applied, files}, lines.join('\n'));
      return 0;
    }
    requireCatalogVersion(project, catalog, 'core');
    const [name] = words;
    if (command === 'component' || command === 'hook') {
      const entries = lookupEntries(catalog, command === 'component' ? 'components' : 'hooks', values.package);
      if (values.list || !name) {
        for (const pkg of new Set(entries.map(entry => entry.package))) requireCatalogVersion(project, catalog, pkg);
        const list = entries.map(({name, package: pkg, imports, description}) => ({name, package: pkg, imports, description}));
        output(`${command}.list`, list, list.map(itemText).join('\n'));
      } else {
        const item = entries.find(entry => entry.name.toLowerCase() === name.toLowerCase());
        if (!item) throw new Error(`Unknown ${command}: ${name}. Run syntrofic search "${name}".`);
        requireCatalogVersion(project, catalog, item.package);
        const detail = values.detail ?? (values.dense ? 'brief' : 'compact');
        output(`${command}.detail`, item, componentText(item, detail));
      }
    } else if (command === 'search') {
      const results = search(catalog, words.join(' '));
      for (const pkg of new Set(results.map(entry => entry.package).filter(Boolean))) requireCatalogVersion(project, catalog, pkg);
      output('search', results, results.map(itemText).join('\n') || 'No matching results.');
    } else if (command === 'docs') {
      if (!name) output('docs.list', Object.keys(topics), Object.keys(topics).join('\n'));
      else if (name === 'tokens') {
        output('docs.tokens', catalog.tokens, [topics.tokens, ...Object.entries(catalog.tokens).map(([key, value]) => `${key}: ${value}`)].join('\n'));
      } else if (Object.hasOwn(topics, name)) output('docs.detail', {name, text: topics[name]}, topics[name]);
      else throw new Error(`Unknown documentation topic: ${name}. Run syntrofic docs.`);
    } else if (values.list || !name) {
      const templates = catalog.templates.map(({slug, name, description, file}) => ({slug, name, description, file}));
      output('template.list', templates, templates.map(({slug, name}) => `${slug} — ${name}`).join('\n'));
    } else {
      const template = catalog.templates.find(entry => entry.slug === name);
      if (!template) throw new Error(`Unknown Vue template: ${name}. Run syntrofic template --list.`);
      output('template.detail', template, [`# ${template.name}`, `Vue reference entry: ${template.file}`, template.description, template.source].filter(Boolean).join('\n\n'));
    }
    return 0;
  } catch (error) {
    if (json) stdout(JSON.stringify({apiVersion: 1, error: error.message}));
    else stderr(`Error: ${error.message}`);
    return 1;
  }
}

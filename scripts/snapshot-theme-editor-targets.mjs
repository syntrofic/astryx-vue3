#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Extracts the theme editor's ground-truth target tables from the pinned
// Astryx 0.7.17 reference: every component doc's theming targets (states,
// visual props and the values each prop's type literals give), the public
// custom properties components read, which of them Core's own stylesheet
// sets on the components' own elements (a page-level write never reaches
// the part), and the CSS property names a browser knows (standard and
// vendor-prefixed) as the fixed editor reads them from css-tree.
//
// The extraction reuses the pinned CLI's own discovery and css-tree data,
// so the tables cannot drift from the fixed editor's own reading. Run:
//   node scripts/snapshot-theme-editor-targets.mjs
import {createRequire} from 'node:module';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const referenceCore = `${root}.reference/node_modules/@astryxdesign/core`;
const referenceCli = `${root}.reference/node_modules/@astryxdesign/cli`;

const manifest = JSON.parse(readFileSync(`${referenceCore}/package.json`, 'utf8'));
if (manifest.version !== '0.7.17') {
  throw new Error(`Expected @astryxdesign/core 0.7.17 in .reference, got ${manifest.version}`);
}

const {collectThemingTargets, collectThemingVars} = await import(`${referenceCli}/foundation/discovery/theming-targets.mjs`);
const {elementCustomProperties} = await import(`${referenceCli}/foundation/fonts/font-stylesheet.mjs`);
const {literals} = await import(`${referenceCli}/api/theme-edit/_project.mjs`);
const {loadComponentDoc} = await import(`${referenceCli}/foundation/discovery/component-loader.mjs`);

// Theming targets and the public component variables, read by the pinned
// CLI's own discovery of the pinned Core docs.
const targets = await collectThemingTargets(`${referenceCore}/src`);
const vars = await collectThemingVars(`${referenceCore}/src`);

// The values each visual prop takes, from its prop type's literals in the
// component doc (the reading _project.mjs readComponents gives the fixed
// editor). A boolean prop's attribute is written "true" when on.
const docFiles = new Map();
async function docsIn(dir, fs) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = `${dir}/${entry.name}`;
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== '__tests__') await docsIn(full, fs);
    } else if (entry.name.endsWith('.doc.mjs')) {
      docFiles.set(full, true);
    }
  }
}
const fs = await import('node:fs');
await docsIn(`${referenceCore}/src`, fs);
const propTypes = new Map();
for (const file of docFiles.keys()) {
  let doc;
  try {
    doc = await loadComponentDoc(file);
  } catch {
    continue;
  }
  const component = typeof doc?.name === 'string' && doc.name ? doc.name : file.split('/').at(-2);
  for (const prop of doc?.props ?? []) {
    if (prop?.name) propTypes.set(`${component}.${prop.name}`, String(prop.type ?? ''));
  }
}
const valuesOf = (component, prop) => {
  const type = propTypes.get(`${component}.${prop}`);
  if (type == null || type === '') return [];
  if (type === 'boolean') return ['true', 'false'];
  return literals(type);
};
const targetRows = targets.map(t => ({
  key: t.key,
  className: t.className,
  component: t.component,
  props: t.props,
  states: t.states,
  values: Object.fromEntries((t.props ?? []).map(prop => [prop, valuesOf(t.component, prop)])),
  stateValues: Object.fromEntries((t.states ?? []).map(state => [
    state,
    propTypes.get(`${t.component}.${state}`) === 'boolean' ? 'true' : state,
  ])),
}));

// The public component variables Core sets on the component's own element:
// a value a theme gives one on the page never reaches the part.
const elementVars = new Set(elementCustomProperties(readFileSync(`${referenceCore}/dist/astryx.css`, 'utf8')));
const varRows = vars.map(v => ({
  name: v.name,
  component: v.component,
  default: v.default,
  elementSet: elementVars.has(v.name),
}));

// The CSS property names the fixed editor accepts, as its _css.mjs reads
// them from css-tree with the current syntax patches: standard properties
// a browser reads, and the vendor-prefixed ones it lists.
const {realpathSync} = await import('node:fs');
const realCli = realpathSync(referenceCli);
const requireFromCli = createRequire(`${realCli}/api/theme-edit/_css.mjs`);
const cssTreePath = requireFromCli.resolve('css-tree');
const csstree = requireFromCli('css-tree');
const requireFromTree = createRequire(cssTreePath);
const mdn = requireFromTree('mdn-data/css/properties.json');
const patches = requireFromCli('@csstools/css-syntax-patches-for-csstree').next;
const NOT_IN_MDN_YET = [
  'border-shape', 'flex-line-count', 'frame-sizing', 'link-parameters', 'path-length',
  'scroll-axis-lock', 'text-fit', 'timeline-trigger-activation-range',
  'timeline-trigger-activation-range-end', 'timeline-trigger-activation-range-start',
  'timeline-trigger-active-range', 'timeline-trigger-active-range-end',
  'timeline-trigger-active-range-start', 'view-transition-scope', 'window-drag',
];
const cssProperties = [...new Set([
  ...Object.keys(csstree.lexer.properties).filter(
    k => !k.startsWith('-') && mdn[k] && (mdn[k].status !== 'obsolete' || k in patches.properties),
  ),
  ...NOT_IN_MDN_YET,
])].sort();
const vendorProperties = Object.keys(csstree.lexer.properties).filter(k => /^-[a-z]+-/.test(k)).sort();

// The states a part is painted in through an ARIA attribute, as the fixed
// CLI's rendered census of Core 0.7.17 reports them (partStates adds them
// to every part's own and the common states). The census renders the
// pinned components with React, which this script does not repeat; the map
// is captured from the pinned implementation's own `ariaStates` reading
// and pinned here per 0.7.17. Regenerate by running the pinned CLI's
// census when the pin moves.
const ariaStates = {
  'banner-close': ['expanded'],
  button: ['pressed', 'expanded'],
  'calendar-nav': ['expanded'],
  'code-block-copy-button': ['expanded'],
  'input-clear-button': ['expanded'],
  item: ['current'],
  'list-item': ['current'],
  'multi-selector': ['expanded'],
  'pagination-item': ['expanded'],
  selector: ['expanded'],
  'toast-close': ['expanded'],
  'toggle-button': ['pressed', 'expanded'],
};

const output = {
  version: manifest.version,
  generated: new Date().toISOString().slice(0, 10),
  provenance: 'Extracted from .reference @astryxdesign/core+cli 0.7.17 by scripts/snapshot-theme-editor-targets.mjs',
  targets: targetRows,
  vars: varRows,
  ariaStates,
  cssProperties,
  vendorProperties,
};
writeFileSync(
  fileURLToPath(new URL('theme-editor-targets.generated.json', import.meta.url)),
  `${JSON.stringify(output, null, 1)}\n`,
);
console.log(`targets: ${targetRows.length}, vars: ${varRows.length} (${varRows.filter(v => v.elementSet).length} element-set), css: ${cssProperties.length}, vendor: ${vendorProperties.length}`);

#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * Regenerate scripts/vendor/astryx-how-question.mjs, the vendored plain-words
 * question reader of the pinned @astryxdesign/cli 0.7.17.
 *
 *   node scripts/vendor/regen-how-question.mjs
 *
 * The input is the fixed upstream package under .reference/node_modules (never
 * edited). The generation is mechanical, and deliberately visible:
 *
 * 1. upstream's pure modules are copied verbatim into a temporary staging
 *    tree (_how-question, _missed, _color, _normal, _css, _tables, the CSS
 *    color reader, the font tables, and the palette generator);
 * 2. _settings.mjs, _check.mjs and _palette.mjs are reduced by an
 *    syntax-tree dependency walk to exactly the exported helpers the question
 *    reader and missed-list reader import, plus those helpers' upstream-local
 *    transitive closure. Every retained declaration is sliced verbatim from
 *    upstream; no logic is rewritten;
 * 3. only host boundaries are adapters: css-tree's loader, the bundled-theme
 *    list (fixed in the pinned CLI), shell quoting, Core's stylesheet access,
 *    the one `settableStates` host engine question, and trivial error/file
 *    helpers. These are tiny explicit compatibility modules written into the
 *    staging tree below;
 * 4. esbuild (the copy already vendored in the pinned oracle's pnpm store)
 *    bundles the staging tree into one ESM file. Node built-ins stay external.
 *
 * The output preserves upstream behavior and text. Syntrofic command/package
 * substitution is not done here; scripts/theme-editor-how.mjs already applies
 * oracleToSyntrofic to every answer string.
 */
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const repo = fileURLToPath(new URL('../..', import.meta.url));
const reference = path.join(repo, '.reference/node_modules');
const cli = path.join(reference, '@astryxdesign/cli');
const outFile = path.join(repo, 'scripts/vendor/astryx-how-question.mjs');
const require = createRequire(import.meta.url);

function firstExisting(candidates, what) {
  for (const file of candidates) if (fs.existsSync(file)) return file;
  throw new Error(`cannot find ${what}; looked in ${candidates.join(', ')}`);
}

const parserPath = firstExisting(
  fs.readdirSync(path.join(reference, '.pnpm'))
    .filter(x => x.startsWith('@babel+parser@'))
    .sort()
    .reverse()
    .map(x => path.join(reference, '.pnpm', x, 'node_modules/@babel/parser')),
  'the pinned oracle’s @babel/parser',
);
const esbuildBin = firstExisting(
  fs.readdirSync(path.join(reference, '.pnpm'))
    .filter(x => x.startsWith('esbuild@'))
    .sort()
    .reverse()
    .map(x => path.join(reference, '.pnpm', x, 'node_modules/esbuild/bin/esbuild')),
  'the pinned oracle’s esbuild',
);
const parser = require(parserPath);

const upstream = (...parts) => path.join(cli, ...parts);

/** Copy one upstream file verbatim. */
function copy(stage, rel) {
  const to = path.join(stage, rel);
  fs.mkdirSync(path.dirname(to), {recursive: true});
  fs.copyFileSync(upstream(rel), to);
}

/** Write one compatibility adapter in the staging tree. */
function put(stage, rel, text) {
  const to = path.join(stage, rel);
  fs.mkdirSync(path.dirname(to), {recursive: true});
  fs.writeFileSync(to, text);
}

/** Walk a Babel syntax node without depending on @babel/traverse. */
function walk(node, visit, parent = null, key = null) {
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit, parent, key);
    return;
  }
  if (!node || typeof node !== 'object') return;
  if (typeof node.type === 'string') {
    visit(node, parent, key);
    for (const [k, value] of Object.entries(node)) {
      if (['loc', 'start', 'end', 'range', 'leadingComments', 'trailingComments', 'innerComments', 'comments', 'extra'].includes(k)) continue;
      if (value && typeof value === 'object') walk(value, visit, node, k);
    }
    return;
  }
  for (const value of Object.values(node)) if (value && typeof value === 'object') walk(value, visit, parent, key);
}

/**
 * Slice the upstream-local transitive closure of `exports` from a module.
 * Function declarations are upstream source, byte for byte. Top-level side
 * effects and unrelated mutable state are not retained; a needed constant or
 * helper is retained because the dependency walk reaches it.
 */
function extractModule(stage, rel, exports) {
  const source = fs.readFileSync(upstream(rel), 'utf8');
  const ast = parser.parse(source, {sourceType: 'module', plugins: ['jsx']});
  /** @type {Map<string, any>} */
  const declarations = new Map();
  for (const statement of ast.program.body) {
    const declaration = statement.type === 'ExportNamedDeclaration' && statement.declaration ? statement.declaration : statement;
    const add = (name, node, root, kind) => {
      if (!declarations.has(name)) declarations.set(name, {name, node, root, kind, deps: []});
    };
    if ((declaration.type === 'FunctionDeclaration' || declaration.type === 'ClassDeclaration') && declaration.id)
      add(declaration.id.name, declaration, statement, declaration.type);
    else if (declaration.type === 'VariableDeclaration')
      for (const declarator of declaration.declarations)
        if (declarator.id.type === 'Identifier') add(declarator.id.name, declarator, statement, 'variable');
  }

  const references = record => {
    const out = new Set();
    walk(record.node, (node, parent, key) => {
      if (node.type !== 'Identifier') return;
      if (key === 'id' || key === 'params') return;
      if ((parent?.type === 'MemberExpression' || parent?.type === 'ObjectProperty' || parent?.type === 'ObjectMethod' || parent?.type === 'ClassMethod') && (key === 'property' || key === 'key') && !parent.computed) return;
      if (parent?.type === 'LabeledStatement' && key === 'label') return;
      if (declarations.has(node.name)) out.add(node.name);
    });
    out.delete(record.name);
    return [...out];
  };
  for (const record of declarations.values()) record.deps = references(record);
  const needed = new Set();
  const queue = [...exports];
  while (queue.length) {
    const name = queue.pop();
    if (needed.has(name)) continue;
    needed.add(name);
    const record = declarations.get(name);
    if (!record) throw new Error(`${rel} has no local declaration for ${name}`);
    queue.push(...record.deps);
  }

  // Re-emit only the imports the retained source actually names. This is not
  // a rewrite of behavior: unused upstream imports and their whole dependency
  // trees stay out; every used binding keeps its upstream spelling.
  const body = ast.program.body
    .filter(statement => [...needed].some(name => declarations.get(name).root === statement))
    .sort((a, b) => a.start - b.start)
    .map(statement => source.slice(statement.start, statement.end).replace(/^export\s+(?=(?:async\s+)?(?:function|class)|(?:const|let|var)\b)/, ''))
    .join('\n\n');
  const used = new Set();
  walk(parser.parse(`const __x = 0;\n${body}`, {sourceType: 'module', plugins: ['jsx']}), node => {
    if (node.type === 'Identifier') used.add(node.name);
  });
  const imports = [];
  for (const statement of ast.program.body) {
    if (statement.type !== 'ImportDeclaration') continue;
    const spec = statement.source.value;
    const named = [];
    let defaultName = null;
    let namespaceName = null;
    for (const s of statement.specifiers) {
      if (s.type === 'ImportSpecifier' && used.has(s.local.name)) named.push(`${s.imported.name === s.local.name ? s.imported.name : `${s.imported.name} as ${s.local.name}`}`);
      else if (s.type === 'ImportDefaultSpecifier' && used.has(s.local.name)) defaultName = s.local.name;
      else if (s.type === 'ImportNamespaceSpecifier' && used.has(s.local.name)) namespaceName = s.local.name;
    }
    const pieces = [];
    if (defaultName) pieces.push(defaultName);
    if (namespaceName) pieces.push(`* as ${namespaceName}`);
    if (named.length) pieces.push(`{${[...new Set(named)].join(', ')}}`);
    if (pieces.length) imports.push(`import ${pieces.join(', ')} from '${spec}';`);
  }
  const text = `// Extracted mechanically from upstream ${rel}; declarations are verbatim slices.\n${imports.join('\n')}\n\n${body}\n\nexport {${[...new Set(exports)].join(', ')}};\n`;
  put(stage, rel, `${text}\n`);
}

/** Write the staging tree and bundle it. */
function generate() {
  const stage = fs.mkdtempSync(path.join(repo, 'node_modules/.cache/syntrofic-how-question-'));
  try {
    // Verbatim upstream modules.
    for (const rel of [
      'api/theme-edit/_how-question.mjs',
      'api/theme-edit/_missed.mjs',
      'api/theme-edit/_color.mjs',
      'api/theme-edit/_normal.mjs',
      'api/theme-edit/_part-words.mjs',
      'api/theme-edit/_css.mjs',
      'api/theme-edit/_tables.mjs',
      'api/theme/build/font-warning.mjs',
      'api/theme/palette/generate/color.mjs',
      'api/theme/palette/generate/generator.mjs',
      'api/theme/palette/generate/mapping.mjs',
      'foundation/color/css-color.mjs',
      'foundation/text/levenshtein.mjs',
      'foundation/text/css-escape.mjs',
      'foundation/runtime/word-table.mjs',
    ]) copy(stage, rel);

    // The fixed built modules of the bundled bases, used by partRuleTokens's
    // upstream generated-module read. They are data inputs of the pinned CLI,
    // copied verbatim beside the bundle.
    const baseDir = path.join(repo, 'scripts/vendor/base-modules');
    fs.rmSync(baseDir, {recursive: true, force: true});
    fs.mkdirSync(baseDir, {recursive: true});
    for (const base of ['neutral', 'butter', 'chocolate', 'gothic', 'matcha', 'stone', 'y2k'])
      fs.copyFileSync(path.join(reference, `@astryxdesign/theme-${base}/dist/${base}.js`), path.join(baseDir, `${base}.js`));

    // The fixed CLI's bundled bases, in the order upstream discovers them.
    put(stage, 'foundation/discovery/theme-discovery.mjs', `// Host adapter: the pinned CLI's bundled base list.\nexport function discoverBundledThemes() {\n  return ['neutral', 'butter', 'chocolate', 'gothic', 'matcha', 'stone', 'y2k'].map(slug => ({slug}));\n}\n`);

    // css-tree and mdn-data are declared dev dependencies of this repository;
    // this is upstream's loader without its cross-run cache side effects.
    put(stage, 'foundation/runtime/css-tree.mjs', `// Host adapter: upstream foundation/runtime/css-tree.mjs's pure loader half.\nimport {createRequire} from 'node:module';\nconst require = createRequire(import.meta.url);\nconst CSS_TREE = require.resolve('css-tree');\nconst fromCssTree = createRequire(CSS_TREE);\nlet tree = null;\nlet mdn = null;\nexport const cssTree = () => (tree ??= require(CSS_TREE));\nexport const mdnCssProperties = () => (mdn ??= fromCssTree('mdn-data/css/properties.json'));\nconst longhandCache = new Map();\nexport function longhandsOf(prop) {\n  const cached = longhandCache.get(prop);\n  if (cached) return cached;\n  const out = new Set();\n  longhandCache.set(prop, out);\n  const computed = mdnCssProperties()[prop]?.computed;\n  if (Array.isArray(computed)) for (const p of computed) {\n    if (typeof p !== 'string' || p === prop) continue;\n    out.add(p);\n    for (const q of longhandsOf(p)) out.add(q);\n  }\n  return out;\n}\nexport function coversProperty(a, b) {\n  if (a === b) return false;\n  const of = longhandsOf(a);\n  if (of.has(b)) return true;\n  const sub = longhandsOf(b);\n  return sub.size > 0 && [...sub].every(x => of.has(x));\n}\n`);

    // Shell quoting and command formatting, verbatim semantics for the host's
    // POSIX oracle and correct Windows quoting for completeness.
    put(stage, 'foundation/env/package-manager.mjs', [
      '// Host adapter: upstream quoteCommandArgument/formatCliCommand.',
      'export function quoteCommandArgument(value, platform = process.platform) {',
      '  const text = String(value);',
      "  if (platform === 'win32') {",
      '    if (/^[A-Za-z0-9@/._:\\\\-]+$/u.test(text)) return text;',
      '    return "\'" + text.replace(/[\'‘’‚‛]/gu, quote => quote + quote) + "\'";',
      '  }',
      '  if (/^[A-Za-z0-9@/._-]+$/u.test(text)) return text;',
      '  return "\'" + text.replace(/\'/gu, "\'\\\\\'\'") + "\'";',
      '}',
      'export function formatCliCommand(command, args = []) {',
      '  return [command, ...args.map(x => quoteCommandArgument(x))].join(" ");',
      '}',
    ].join('\\n'));

    // Small shared infrastructure used only in refusals or file preservation.
    put(stage, 'foundation/response/error-codes.mjs', `export const ERROR_CODES = Object.freeze({\n  ERR_UNKNOWN: 'ERR_UNKNOWN', ERR_INVALID_ARGUMENT: 'ERR_INVALID_ARGUMENT', ERR_PALETTE_GENERATION: 'ERR_PALETTE_GENERATION', ERR_THEME_INVALID: 'ERR_THEME_INVALID', ERR_WRITE_FAILED: 'ERR_WRITE_FAILED', ERR_UNKNOWN_THEME: 'ERR_UNKNOWN_THEME', ERR_NOT_AVAILABLE: 'ERR_NOT_AVAILABLE',\n});\n`);
    put(stage, 'api/error.mjs', `export class AstryxError extends Error {\n  constructor(message, suggestions = [], code = 'ERR_UNKNOWN') { super(message); this.name = 'AstryxError'; this.suggestions = suggestions; this.code = code; }\n}\n`);
    put(stage, 'foundation/fs/regular-file.mjs', `import fs from 'node:fs';\nexport function irregularFileKind(file) { try { const s = fs.statSync(file); return s.isFile() ? null : 'not a regular file'; } catch { return null; } }\nexport function readRegularFile(file) { try { return fs.readFileSync(file, 'utf8'); } catch { return null; } }\n`);
    put(stage, 'foundation/release/cache.mjs', `export const isAlive = () => false;\n`);
    put(stage, 'foundation/release/folder-lock.mjs', `export const stillHolds = () => false;\n`);
    put(stage, 'foundation/render/source-block.mjs', `import {createHash} from 'node:crypto';\nexport const sha256 = value => createHash('sha256').update(value).digest('hex');\n`);
    put(stage, 'foundation/release/run-context.mjs', `export const cliVersion = () => '0.7.17';\n`);
    put(stage, 'api/theme/palette/generate/generate.mjs', `export function themePaletteGenerate() { throw new Error('themePaletteGenerate is outside the vendored question reader'); }\n`);
    put(stage, 'api/theme/palette/generate/newer-recipe.mjs', `export const newerRecipe = () => null;\nexport const newerRecipeRefusal = () => null;\n`);

    // Exact compiler token rule.
    put(stage, 'api/theme-edit/_compiler.mjs', `// Extracted verbatim from upstream _compiler.mjs.\nexport const isColorToken = name => /^--color-|^--syntax-|^--focus-outline-color$/.test(name);\n`);

    // Core stylesheet access. The oracle/local host injects stylesheetText;
    // an upstream-shaped project with req.resolve falls back to upstream's file read.
    put(stage, 'api/theme-edit/_parts.mjs', `// Host adapter: upstream coreKeyframes, with stylesheet bytes injected by the host.\nimport fs from 'node:fs';\nconst coreCssCache = new Map();\nfunction coreCss(project) {\n  if (typeof project?.stylesheetText === 'string') return project.stylesheetText;\n  let file;\n  try { file = project.req.resolve('@astryxdesign/core/astryx.css'); } catch { return ''; }\n  let css = coreCssCache.get(file);\n  if (css == null) {\n    try { css = fs.readFileSync(file, 'utf8'); } catch { css = ''; }\n    coreCssCache.set(file, css);\n  }\n  return css;\n}\nexport function coreKeyframes(project, name) {\n  const css = coreCss(project);\n  const at = css.indexOf(` + '`@keyframes ${name}{`' + `);\n  if (at < 0) return {props: [], transforms: []};\n  let depth = 0;\n  let end = at;\n  for (let j = css.indexOf('{', at); j < css.length; j++) {\n    if (css[j] === '{') depth++;\n    else if (css[j] === '}' && --depth === 0) { end = j; break; }\n  }\n  const body = css.slice(at, end);\n  return {\n    props: [...new Set([...body.matchAll(/[{;]\\s*([a-z-]+)\\s*:/g)].map(m => m[1]))].filter(p => p !== 'animation-timing-function'),\n    transforms: [...new Set([...body.matchAll(/\\b([a-z]+[XYZ3d]*)\\(/g)].map(m => m[1]))].filter(f => /^(?:translate|scale|rotate|skew)/.test(f)),\n  };\n}\n`);

    // renderStep only; upstream command spelling remains upstream here and is
    // normalized by the host answer boundary.
    put(stage, 'api/theme-edit/_how-commands.mjs', `import {P} from './_tables.mjs';\nimport {quoteCommandArgument} from '../../foundation/env/package-manager.mjs';\nexport function render(st, slug) {\n  return [\n    P,\n    st.verb,\n    slug,\n    quoteCommandArgument(st.thing),\n    ...(st.value != null ? [quoteCommandArgument(st.value)] : []),\n    ...(st.on ? ['--on', st.on] : []),\n    ...(st.when ? ['--when', st.when] : []),\n    ...(st.state ? ['--state', st.state] : []),\n    ...(st.mode ? ['--mode', st.mode] : []),\n    ...(st.only ? ['--only'] : []),\n  ].join(' ');\n}\n`);

    // Mechanically extracted upstream helpers.
    extractModule(stage, 'api/theme-edit/_settings.mjs', [
      'radioCircle', 'DIAL_RADII', 'cornerParts', 'focusStateOf', 'paddedParts', 'innerTextTokens', 'lengthPx', 'partRuleTokens',
      'positionalCornerToken', 'radiusAt', 'partState', 'baseBlocksFor', 'partsOf', 'MOMENT_STATES', 'autoMediaSide', 'baseComponent',
      'kebab', 'roleReach', 'partStates', 'radioMark', 'autoMediaPart', 'nearest', 'refuse',
    ]);
    fs.appendFileSync(path.join(stage, 'api/theme-edit/_settings.mjs'), `export {modesOf} from './_palette.mjs';\n`);
    // The generated-settings parser is a host boundary: oracle replay reads no
    // build output, so the parser is never entered there. It stays an explicit
    // refusal rather than a silent wrong answer when a host has no parser.
    put(stage, 'api/theme-edit/_babel-parser-stub.mjs', `import vm from 'node:vm';\nconst node = value => Array.isArray(value)\n  ? {type: 'ArrayExpression', elements: value.map(node)}\n  : value && typeof value === 'object'\n    ? {type: 'ObjectExpression', properties: Object.entries(value).map(([k, v]) => ({key: {name: k, value: k}, value: node(v)}))}\n    : {type: typeof value === 'string' ? 'StringLiteral' : 'NumericLiteral', value};\nfunction balanced(text, at) {\n  let depth = 0, quote = null, esc = false;\n  for (let i = at; i < text.length; i++) { const c = text[i];\n    if (quote) { if (esc) esc = false; else if (c === '\\\\') esc = true; else if (c === quote) quote = null; continue; }\n    if (c === '"' || c === "'" || c === '\`') quote = c;\n    else if (c === '{') depth++;\n    else if (c === '}' && --depth === 0) return i + 1;\n  }\n  return -1;\n}\nexport function parse(source) {\n  const m = /(?:^|[\\s{,])["']?components["']?\\s*:/.exec(source);\n  if (!m) return {program: {body: []}};\n  const at = source.indexOf('{', m.index + m[0].length - 1);\n  const end = balanced(source, at);\n  const components = end > at ? vm.runInNewContext('(' + source.slice(at, end) + ')') : {};\n  return {program: {body: [{declaration: {declarations: [{init: node({components})}]}}]}};\n}\n`);
    put(stage, 'api/theme-edit/_project.mjs', `import fs from 'node:fs';\nimport path from 'node:path';\nimport {fileURLToPath} from 'node:url';\nexport function baseModule(_from, like) {\n  const file = fileURLToPath(new URL(\`./base-modules/\${like}.js\`, import.meta.url));\n  return fs.existsSync(file) ? file : null;\n}\n`);
    for (const file of ['api/theme-edit/_settings.mjs']) {
      const at = path.join(stage, file);
      fs.writeFileSync(at, fs.readFileSync(at, 'utf8').replace(`from '@babel/parser'`, `from './_babel-parser-stub.mjs'`));
    }
    extractModule(stage, 'api/theme-edit/_check.mjs', [
      'borderlessSurfaces', 'indicatorLines', 'pillDrawnRadios', 'pillParts', 'selectedBoxes', 'dividerParts', 'drawsLine', 'inheritedReach', 'stateSynonym',
    ]);
    extractModule(stage, 'api/theme-edit/_palette.mjs', [
      'familyRamp', 'isGraySeed', 'paletteDialOf', 'seedOf', 'seedsInEffect', 'vibrancyMoves', 'modesOf',
    ]);

    // Re-exported constants/functions upstream re-exported rather than declared.
    // Append them after extraction (they are exact upstream re-export semantics).
    fs.appendFileSync(path.join(stage, 'api/theme-edit/_palette.mjs'), `export {PALETTE_DIALS, nearestShade} from '../theme/palette/generate/mapping.mjs';\n`);
    // The host engine owns settableStates: the oracle injects the fixed CLI's
    // recorded answer; the local engine supplies its own. Fall back to the
    // conservative census-only list only when no host engine exists.
    fs.appendFileSync(path.join(stage, 'api/theme-edit/_check.mjs'), `export function settableStates(ctx, slug, data, part) {\n  if (typeof ctx?.engine?.settableStates === 'function') return ctx.engine.settableStates(slug, part, data);\n  if (typeof ctx?.settableStates === 'function') return ctx.settableStates(slug, part, data);\n  return [];\n}\n`);

    // Entry point.
    put(stage, 'entry.mjs', `export {draftAnswer, partLexicon, valueAsked, blurScaled} from './api/theme-edit/_how-question.mjs';\nexport {missedSteps, borderFrames} from './api/theme-edit/_missed.mjs';\n`);

    const result = spawnSync(esbuildBin, [
      path.join(stage, 'entry.mjs'),
      '--bundle', '--format=esm', '--platform=node', '--tree-shaking=true',
      '--external:node:*', '--external:css-tree', '--external:mdn-data/*', '--external:@csstools/css-syntax-patches-for-csstree',
      `--outfile=${outFile}`, '--log-limit=30',
    ], {cwd: repo, encoding: 'utf8'});
    if (result.status !== 0) {
      process.stderr.write(result.stdout ?? '');
      process.stderr.write(result.stderr ?? '');
      throw new Error(`esbuild failed with status ${result.status}`);
    }
    const bundled = fs.readFileSync(outFile, 'utf8');
    fs.writeFileSync(outFile, `// Copyright (c) Meta Platforms, Inc. and affiliates.\n// MIT-licensed vendored upstream Astryx 0.7.17 question reader.\n// Generated by scripts/vendor/regen-how-question.mjs; do not edit by hand.\n${bundled}`);
    console.log(`wrote ${path.relative(repo, outFile)} (${fs.statSync(outFile).size} bytes)`);
  } finally {
    if (!process.env.KEEP_HOW_QUESTION_STAGE) fs.rmSync(stage, {recursive: true, force: true});
    else console.error(`kept ${stage}`);
  }
}

generate();

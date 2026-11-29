// Node-level fixtures for the standalone theme editor scripts.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {analyzeEditorMath, editorMathKindOfValue, editorMathSpacingCorrection} from '../theme-editor-calc-validation.mjs';
import {editorColorValueProblem} from '../theme-editor-css-color.mjs';
import {editorValueProblem, editorVariableProblem} from '../theme-editor-value-validation.mjs';
import {collectVarReads, componentBlockShapeProblems, componentPseudoKeyProblems, componentStyleKeyProblems, editorTargetTables, editorThemeInputFields, levenshteinDistance, pseudoSelectorProblem, pseudoTypo, sourceFieldProblems, sourceTokenKeyProblems, sourceTokenValueProblems} from '../theme-editor-source-diagnostics.mjs';
import {compileEditorSettings} from '../theme-editor-settings.mjs';

const repo = fileURLToPath(new URL('../..', import.meta.url));
const syncScript = path.join(repo, 'scripts/sync-theme-editor.mjs');

function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'syntrofic-theme-editor-test-'));
  t.after(() => fs.rmSync(cwd, {recursive: true, force: true}));
  fs.mkdirSync(path.join(cwd, 'themes/min'), {recursive: true});
  fs.mkdirSync(path.join(cwd, 'src'), {recursive: true});
  fs.mkdirSync(path.join(cwd, 'node_modules/@syntrofic'), {recursive: true});
  fs.symlinkSync(path.join(repo, 'packages/core'), path.join(cwd, 'node_modules/@syntrofic/core'), 'dir');
  fs.symlinkSync(fs.realpathSync(path.join(repo, 'node_modules/vue')), path.join(cwd, 'node_modules/vue'), 'dir');
  return cwd;
}

function writeSettings(cwd, rows) {
  fs.writeFileSync(path.join(cwd, 'themes/min/min.settings.json'), `${JSON.stringify({
    like: 'none',
    mode: 'both',
    settings: rows,
  }, null, 2)}\n`);
}

function sync(cwd, args) {
  return spawnSync(process.execPath, [syncScript, 'min', ...args], {cwd, encoding: 'utf8'});
}

function compileSettingsRows(rows) {
  return compileEditorSettings({
    slug: 'compileprobe',
    binding: 'compileprobeTheme',
    folder: '/tmp/compileprobe',
    settings: {like: 'none', mode: 'both', settings: rows},
    needsSource: false,
    tokenDefaults: {},
    baseTokens: {light: {}, dark: {}, components: {}},
    baseRawTokens: {},
    paletteInput: {},
    analyzeDeclarationValue: () => ({}),
    fail: message => new Error(message),
  });
}

function settingsCompileProblem(rows) {
  try {
    compileSettingsRows(rows);
  } catch (error) {
    return error.message;
  }
  return null;
}

test('CSS math analysis covers calc, min, clamp, variables and unit algebra', () => {
  assert.equal(analyzeEditorMath('calc(1px + 2px)').problem, undefined);
  assert.match(analyzeEditorMath('calc(1px + 2)').problem, /combines two kinds/);
  assert.match(analyzeEditorMath('calc(1px * 2px)').problem, /multiplies two values/);
  assert.match(analyzeEditorMath('calc(1px \/ 2px)').problem, /divides by a value with a unit/);
  assert.match(analyzeEditorMath('calc(1px +)').problem, /incomplete or malformed/);
  assert.match(analyzeEditorMath('calc(var(--x, 1px +) + 2px)').problem, /fallback that is not valid CSS math/);
  assert.equal(analyzeEditorMath('min(1px, 2%)').problem, undefined);
  assert.equal(analyzeEditorMath('clamp(1px, 2vw, none)').problem, undefined);
  assert.equal(analyzeEditorMath('round(up, 1.2px, 1px)').problem, undefined);
  assert.equal(analyzeEditorMath('calc(var(--spacing-4) + 2px)', {'--spacing-4': 'length'}).problem, undefined);
  assert.equal(editorMathSpacingCorrection('calc(var(--spacing-4) + 2px)'), 'calc(var(--spacing-4) + 2px)');
  assert.equal(editorMathSpacingCorrection('calc(var(--x-y, 1px)+2px)'), 'calc(var(--x-y, 1px) + 2px)');
  assert.equal(editorMathKindOfValue('calc(1px + 2px)'), 'length');
  assert.equal(editorMathKindOfValue('var(--base-size)', {'--base-size': 'length'}), 'length');
  assert.equal(editorMathKindOfValue('calc(var(--base-size) * 2)', {'--base-size': 'length'}), 'length');
  assert.equal(editorMathKindOfValue('var(--missing, 200ms)'), 'time');
});

test('editor value diagnostics name invalid math and unresolved variables', () => {
  const tokens = {'--spacing-2': '', '--spacing-4': '', '--color-accent': ''};
  assert.match(editorVariableProblem('var(--spacign-2)', tokens), /^--spacign-2 is not a design token, so var\(--spacign-2\) would read nothing\./);
  assert.match(editorVariableProblem('var(--brand-x)', tokens), /Give a fallback/);
  assert.equal(editorVariableProblem('var(--brand-x, 4px)', tokens), null);
  assert.match(editorVariableProblem('var(color-x)', tokens), /not a CSS variable reference/);
  assert.equal(editorVariableProblem('var(--spacing-4,)', tokens), null);
  assert.match(
    editorValueProblem('token', '--spacing-4', 'var(--spacing-2,)'),
    /--spacing-4 is a size; "var\(--spacing-2,\)" has an empty fallback, which leaves it with no value when the variable is unset\./,
  );
  // Probed through the fixed CLI's unknownVarRef (Astryx 0.7.17): the scan
  // reads raw text with no string masking, so even a quoted var() is flagged.
  assert.match(
    editorVariableProblem('"var(--not-a-reference)"', tokens),
    /^--not-a-reference is not a design token, so var\(--not-a-reference\) would read nothing\. Give a fallback/,
  );
  assert.match(
    editorValueProblem('token', '--spacing-4', 'calc(1px + 2)'),
    /--spacing-4 is a size; the calc\(\) in "calc\(1px \+ 2\)" cannot be worked out: length \+ number adds two kinds/,
  );
  assert.match(
    editorValueProblem('token', '--spacing-4', 'calc(1px+2px)'),
    /--spacing-4 is a size; "calc\(1px\+2px\)" is not one\. Use "calc\(1px \+ 2px\)"\./,
  );
  assert.equal(
    editorValueProblem('token', '--spacing-4', 'calc(var(--spacing-2) * 2)', {variableKinds: {'--spacing-2': 'length'}}),
    null,
  );
  assert.match(
    editorValueProblem('token', '--spacing-4', 'calc(var(--duration-fast) + 1px)', {
      variableKinds: {'--duration-fast': 'time', '--spacing-2': 'length'},
      tokenTypes: {'--duration-fast': 'time', '--spacing-2': 'size', '--spacing-4': 'size'},
    }),
    /--spacing-4 is a size; in "calc\(var\(--duration-fast\) \+ 1px\)", --duration-fast sits where a size goes, and --duration-fast is a time, so the browser would drop the value\./,
  );
  assert.match(
    editorValueProblem('token', '--spacing-4', 'var(--duration-fast)', {variableKinds: {'--duration-fast': 'time'}, tokenTypes: {'--duration-fast': 'time'}}),
    /--spacing-4 is a size; --duration-fast is a time\./,
  );
  assert.equal(
    editorValueProblem('token', '--duration-fast', 'var(--duration-medium)', {variableKinds: {'--duration-medium': 'time'}}),
    null,
  );
  assert.match(
    editorValueProblem('token', '--spacing-4', 'var(--font-family-body)', {tokenTypes: {'--font-family-body': 'font'}}),
    /--spacing-4 is a size; --font-family-body is a font\./,
  );
  assert.match(
    editorValueProblem('token', '--shadow-low', 'var(--font-family-body)', {tokenTypes: {'--font-family-body': 'font'}}),
    /--shadow-low is a shadow; --font-family-body is a font\./,
  );
  assert.match(
    editorColorValueProblem('--color-accent', 'var(--spacing-4)', {token: true, tokenTypes: {'--spacing-4': 'size'}}),
    /--color-accent is a color; --spacing-4 is a size\./,
  );
  assert.equal(
    editorColorValueProblem('--color-accent', 'var(--color-info)', {token: true, tokenTypes: {'--color-info': 'color'}}),
    null,
  );
});

test('source diagnostics read core input fields and name misspelled fields and pseudo keys', () => {
  // The fields the check accepts are the Vue core type sources' own, so a
  // field defineTheme learns to take is never refused here.
  const fields = editorThemeInputFields();
  for (const field of ['name', 'extends', 'tokens', 'localTokens', 'components', 'typography', 'onDark', 'onLight', 'adaptations']) {
    assert.ok(fields.theme.includes(field), `theme fields include ${field}`);
  }
  assert.deepEqual(fields.surface, ['tokens', 'components']);
  assert.ok(fields.typography.includes('scale') && fields.typography.includes('body'));
  assert.ok(fields.role.includes('family') && fields.role.includes('weights'));

  assert.equal(levenshteinDistance('flxe', 'flex', 2, {swaps: true}), 1);
  assert.equal(levenshteinDistance('extendz', 'extends', 2, {swaps: true}), 1);
  assert.ok(levenshteinDistance('extendz', 'extends', 0, {swaps: true}) > 0);

  const source = `import {defineTheme} from '@syntrofic/core/theme';
import {minSettings} from './min.settings';
export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  token: {'--color-accent': '#fff'},
  onDark: {
    token: {'--color-text-primary': '#000'},
  },
  typography: {
    boddy: {famly: 'Inter'},
    scale: {bas: 14, ratio: 1.2},
  },
});
`;
  const problems = sourceFieldProblems('min.theme.ts', source);
  // A field Core does not take is never read into, so the misspelled
  // `boddy` role's own fields are not scanned (the fixed editor's reading).
  assert.equal(problems.length, 4);
  assert.match(problems[0].why, /token is no field defineTheme takes.*did you mean tokens/);
  assert.equal(problems[0].line, 6);
  assert.match(problems[1].why, /token is no field onDark takes.*did you mean tokens/);
  assert.match(problems[2].why, /boddy is no field typography takes \(scale, body, heading, code\).*did you mean body/);
  assert.match(problems[3].why, /bas is no field typography\.scale takes \(base, ratio\).*did you mean base/);
  // A misspelled role field inside a correctly named role is caught.
  const roleTypo = `import {defineTheme} from '@syntrofic/core/theme';
export const x = defineTheme({name: 'min', typography: {body: {famly: 'Inter'}}});
`;
  const roleProblems = sourceFieldProblems('min.theme.ts', roleTypo);
  assert.equal(roleProblems.length, 1);
  assert.match(roleProblems[0].why, /famly is no field typography\.body takes \(family, fallbacks, weight, weights\).*did you mean family/);

  // Negative controls: a clean input and fields one typo limit apart are accepted.
  const clean = `import {defineTheme} from '@syntrofic/core/theme';
export const x = defineTheme({
  name: 'min',
  tokens: {'--color-accent': '#fff'},
  onDark: {tokens: {}, components: {}},
  typography: {body: {family: 'Inter', weights: {1: '700'}}, scale: {base: 14, ratio: 1.2}},
  motion: {tempo: 1},
});
`;
  assert.deepEqual(sourceFieldProblems('min.theme.ts', clean), []);
  // A spread of a defined theme carries its fields, so they are accepted too.
  const spread = `import {defineTheme} from '@syntrofic/core/theme';
const base = {name: 'min', tokens: {}, icons: {}, iconVariants: []};
export const x = defineTheme({...base, components: {}});
`;
  assert.deepEqual(sourceFieldProblems('min.theme.ts', spread), []);

  assert.deepEqual(pseudoTypo(':hover', []), null);
  assert.deepEqual(pseudoTypo(':focus-visible', []), null);
  assert.deepEqual(pseudoTypo(':where(.x [role="main"])', []), null);
  assert.equal(pseudoTypo(':hvoer', [])?.fixed, ':hover');
  assert.equal(pseudoTypo(':focus-visble', [])?.fixed, ':focus-visible');
  assert.equal(pseudoTypo(':not(:hvoer)', [])?.fixed, ':not(:hover)');
  assert.equal(pseudoTypo('::placholder', [])?.fixed, '::placeholder');
  // Far enough from every pseudo-class that nothing is suggested.
  assert.equal(pseudoTypo(':xyzzy', []), null);

  const pseudoProblems = componentPseudoKeyProblems({
    button: {
      base: {
        color: 'red',
        hover: {color: 'blue'},
        ':hvoer': {color: 'green'},
        '@dark': {'focus-visible': {color: 'x'}},
      },
    },
  });
  assert.equal(pseudoProblems.length, 3);
  assert.match(pseudoProblems[0].why, /hover holds a block, and a pseudo-class starts with a colon: write it as ':hover'/);
  assert.match(pseudoProblems[1].why, /:hvoer is no pseudo-class a browser knows.*did you mean :hover/);
  assert.match(pseudoProblems[2].why, /focus-visible holds a block.*write it as ':focus-visible'/);
  // Negative control: legitimate pseudo blocks, mode blocks and complex selectors pass.
  assert.deepEqual(componentPseudoKeyProblems({
    button: {base: {
      color: 'red',
      ':hover': {color: 'x'},
      '@dark': {color: 'y', ':focus-visible': {z: 1}},
      ':where(.astryx-app-shell [role="main"])': {a: 1},
    }},
  }), []);

  // A tokens-map key one typo from a design token is that token misspelled.
  const known = ['--color-accent', '--spacing-4', '--duration-fast'];
  const typoed = sourceTokenKeyProblems({'--spacign-4': '1rem'}, known, new Set());
  assert.equal(typoed.length, 1);
  assert.match(typoed[0].why, /"--spacign-4" is not a design token.*did you mean --spacing-4\? A custom property of the theme's own goes in localTokens/);
  // A private variable Core sets itself is refused.
  const priv = sourceTokenKeyProblems({'--_my-own': '3px'}, known, new Set());
  assert.equal(priv.length, 1);
  assert.match(priv[0].why, /--_my-own is a private variable \(--_\*\), which Core sets itself.*remove it/);
  // Negative controls: exact design tokens, the theme's own helpers a var()
  // reads, names near nothing, and undefined values all pass.
  assert.deepEqual(sourceTokenKeyProblems({'--color-accent': '#fff'}, known, new Set()), []);
  assert.deepEqual(sourceTokenKeyProblems({'--spacign-4': undefined}, known, new Set()), []);
  assert.deepEqual(sourceTokenKeyProblems({'--my-own-helper': '4px'}, known, new Set()), []);
  assert.deepEqual(sourceTokenKeyProblems({'--spacign-4': '1rem'}, known, new Set(['--spacign-4'])), []);
  // collectVarReads walks strings, arrays and nested blocks.
  const reads = collectVarReads({a: 'var(--x-1)', b: ['var(--x-2)', {c: '1px var( --x-3 )'}], d: {'@dark': {e: 'var(--x-4)'}}});
  assert.deepEqual([...reads].sort(), ['--x-1', '--x-2', '--x-3', '--x-4']);

  // The pinned target tables load: component keys, element-set variables,
  // CSS and vendor properties.
  const tables = editorTargetTables();
  assert.ok(tables.keys.has('card') && tables.keys.has('calendar-day'), 'target keys load');
  assert.ok(tables.elementVars.has('--spinner-color'), 'element-set vars load');
  assert.ok(tables.cssProperties.has('color') && tables.cssProperties.has('background-color'));
  assert.ok(tables.vendorProperties.has('-webkit-line-clamp'));

  // componentBlockShapeProblems: null blocks, non-block entries, unknown components.
  const shape = componentBlockShapeProblems({
    card: null,
    badge: {base: null},
    kard: {base: {color: 'red'}},
    paper: 4,
  });
  assert.equal(shape.length, 4);
  assert.match(shape[0].why, /card holds null, which the build cannot read as a part's style keys: give it style keys, such as card: \{base: \{…\}\}, or remove it/);
  assert.match(shape[1].why, /base holds null, which the build cannot read as a block: give it properties, such as base: \{color: …\}, or remove it/);
  assert.match(shape[2].why, /kard is no component Core themes, so the build writes nothing for it; did you mean card\?/);
  assert.match(shape[3].why, /paper holds 4, which the build cannot read as a part's style keys/);
  // Negative control: valid component entries pass.
  assert.deepEqual(componentBlockShapeProblems({card: {base: {color: 'red'}, 'variant:x': {color: 'blue'}}}), []);

  // componentStyleKeyProblems: vendor properties, non-CSS keys, empty keys,
  // capitals in custom properties, selector lists, unclosed selectors,
  // blocks where none nest, shadowed element variables.
  const style = componentStyleKeyProblems({
    card: {base: {
      webkitLineClamp: '2',
      '-webkit-line-clmp': '2',
      backgroudColor: 'red',
      '--myValue': '4px',
      '': 'red',
      ':hover, :focus': {color: 'red'},
      ':nth-child(2n': {color: 'red'},
      ':focus': {'@dark': {color: 'red'}},
      '--spinner-color': 'red',
    }},
  });
  const whys = style.map(p => p.why);
  assert.equal(style.length, 9, whys.join('\n'));
  assert.ok(whys.some(w => /webkitLineClamp builds webkit-line-clamp, with no leading dash.*write '-webkit-line-clamp'/.test(w)), 'vendor dash');
  assert.ok(whys.some(w => /-webkit-line-clmp is no vendor property a browser knows.*did you mean '-webkit-line-clamp'/.test(w)), 'vendor typo');
  assert.ok(whys.some(w => /backgroudColor is not a CSS property.*did you mean backgroundColor/.test(w)), 'property typo');
  assert.ok(whys.some(w => /--myValue has capitals.*custom properties are case-sensitive/.test(w)), 'capitals');
  assert.ok(whys.some(w => /an empty key holds a value/.test(w)), 'empty key');
  assert.ok(whys.some(w => /:hover, :focus is a selector list.*give each its own key/.test(w)), 'selector list');
  assert.ok(whys.some(w => /:nth-child\(2n leaves a parenthesis open.*did you mean ':nth-child\(2n\)'/.test(w)), 'unclosed paren');
  assert.ok(whys.some(w => /@dark holds a block, but a pseudo key holds properties only/.test(w)), 'block in pseudo');
  assert.ok(whys.some(w => /--spinner-color is a variable Spinner sets on its own element, so a value on card never reaches it/.test(w)), 'shadowed on other part');
  // Negative controls: valid properties, custom properties, pseudo and mode
  // blocks, the variable on its own part, and null unsets all pass.
  assert.deepEqual(componentStyleKeyProblems({
    card: {base: {
      color: 'red',
      '-webkit-line-clamp': '2',
      '--my-value': '4px',
      ':hover': {color: 'x'},
      '@dark': {color: 'y'},
      backgroundColor: null,
    }},
    spinner: {base: {'--spinner-color': 'red'}},
  }), [], 'valid blocks pass');

  // pseudoSelectorProblem units.
  assert.equal(pseudoSelectorProblem(':hover'), null);
  assert.equal(pseudoSelectorProblem(':where(.x [role="main"])'), null);
  assert.equal(pseudoSelectorProblem(':is(a, b)'), null);
  assert.match(pseudoSelectorProblem(':hover, :focus') ?? '', /selector list/);
  assert.match(pseudoSelectorProblem(':nth-child(2n') ?? '', /leaves a parenthesis open/);

  // sourceTokenKeyProblems shadowed part variables: a name one typo from an
  // element-set variable is that variable misspelled; in localTokens only
  // the exact name.
  const shadowed = sourceTokenKeyProblems({'--spinner-colr': 'red'}, [], new Set());
  assert.equal(shadowed.length, 1);
  assert.match(shadowed[0].why, /"--spinner-colr" is not a design token; did you mean --spinner-color\? --spinner-color is a variable Spinner sets on its own element, so a value in the page's tokens never reaches it/);
  const exact = sourceTokenKeyProblems({'--spinner-color': 'red'}, [], new Set());
  assert.equal(exact.length, 1);
  assert.match(exact[0].why, /^--spinner-color is a variable Spinner sets on its own element/);
  const local = sourceTokenKeyProblems({'--spinner-color': 'red'}, [], new Set(), 'localTokens', {designMap: false});
  assert.equal(local.length, 1);
  assert.match(local[0].why, /never reaches it/);
  assert.deepEqual(sourceTokenKeyProblems({'--spinner-colr': 'red'}, [], new Set(), 'localTokens', {designMap: false}), [],
    'localTokens exact match only');
  // Negative: variables no component sets on its element pass.
  assert.deepEqual(sourceTokenKeyProblems({'--link-hover-color': 'red'}, [], new Set()), []);

  // sourceTokenValueProblems: non-text values, pairs, and invalid values.
  const tokenTypes = {'--spacing-2': 'size', '--spacing-4': 'size', '--color-accent': 'color', '--duration-fast': 'time', '--duration-medium': 'time'};
  const variableKinds = {'--spacing-2': 'length', '--spacing-4': 'length', '--duration-fast': 'time', '--duration-medium': 'time'};
  const validators = {editorValueProblem, editorColorValueProblem, editorVariableProblem};
  const context = {knownTokens: Object.keys(tokenTypes), tokenTypes, variableKinds, reads: new Set(), validators, file: 'min.theme.ts'};
  const values = sourceTokenValueProblems({
    '--spacing-4': 8,
    '--color-accent': ['#fff'],
    '--duration-fast': {ms: 8},
    '--my-helper': 'var(--nowhere)',
  }, context);
  assert.equal(values.length, 4, values.map(v => v.why).join('\n'));
  assert.match(values[0].why, /gives --spacing-4 the value 8, which is not text: a token value is a CSS value in quotes \(such as '8px'\)/);
  assert.match(values[1].why, /a \[light, dark\] pair holds exactly two values in quotes, and this holds 1/);
  assert.match(values[2].why, /gives --duration-fast an object \(\{"ms":8\}\)/);
  assert.match(values[3].why, /passes its value on to what reads it/);
  // A [light, dark] pair on a size is refused; on a color it passes.
  const pair = sourceTokenValueProblems({'--spacing-4': ['8px', '9px']}, context);
  assert.equal(pair.length, 1);
  assert.match(pair[0].why, /only colors differ by mode/);
  assert.deepEqual(sourceTokenValueProblems({'--color-accent': ['#fff', '#000']}, context), []);
  // Negative controls: valid values pass.
  assert.deepEqual(sourceTokenValueProblems({
    '--spacing-4': 'calc(var(--spacing-2) * 2)',
    '--color-accent': '#fff',
    '--duration-fast': 'var(--duration-medium)',
    '--my-helper': '4px',
  }, context), []);
});

test('theme editor settings compile oracle-confirmed visual prop scopes and reject closed invalid values', () => {
  const rows = [];
  const add = (on, when, thing = 'color', value = 'rgb(1 2 3)') => {
    rows.push({source: 'property', on, when, thing, value});
  };

  for (const value of ['none', 'low', 'med', 'high']) {
    add('button', `elevation:${value}`, 'box-shadow', '0 1px 2px rgb(1 2 3)');
  }
  add('chat-composer-drawer', 'collapsed:collapsed', 'background-color');
  for (const value of ['fill', 'fit']) add('grid', `columns:${value}`, 'gap', '4px');
  // The fixed editor cannot enumerate this reflected prop, so its values are open.
  for (const value of ['horizontal', 'vertical', 'bogus']) add('resize-handle', `direction:${value}`, 'width', '2px');
  add('selectable-card', 'selected:true', 'border-radius', '4px');
  for (const on of ['step-label', 'step-indicator']) {
    // Disabled is reflected but unenumerated in the fixed oracle, including non-boolean text.
    for (const value of ['true', 'false', 'bogus']) add(on, `disabled:${value}`);
  }
  for (const value of ['body', 'large', 'label', 'supporting', 'code', 'display-1', 'display-2', 'display-3', 'inherit']) {
    add('timestamp', `type:${value}`);
  }
  for (const value of ['primary', 'secondary', 'disabled', 'placeholder', 'accent', 'inherit']) {
    add('timestamp', `color:${value}`);
  }
  for (const value of ['relative', 'relative_short', 'auto', 'date', 'date_long', 'date_weekday', 'date_time', 'time', 'system_date', 'system_date_time', 'system_time', 'unix_seconds']) {
    add('timestamp', `format:${value}`);
  }
  for (const [prop, values] of [['labelPosition', ['start', 'end']], ['labelSpacing', ['hug', 'spread']]]) {
    for (const value of values) add('switch-field', `${prop}:${value}`, 'gap', '4px');
  }

  // Narrowly oracle-verified state axes. Calendar day writes marker as a
  // literal state key in the fixed build even though its runtime value is
  // today-only; that mismatch is pinned oracle behavior, not corrected here.
  const addState = (on, state, thing, value) => {
    rows.push({source: 'property', on, state, thing, value});
  };
  for (const state of ['marker', 'hover', 'active', 'focus', 'focus-visible', 'focus-within']) {
    addState('calendar-day', state, 'opacity', '0.5');
  }
  // Oracle-probed paintedTogether compounds. The fixed 0.7.17 CLI accepts
  // interaction states together on interactive parts, deduplicates repeated
  // pieces, and canonicalizes their order (for example active+hover writes as
  // hover+active). Calendar marked pieces are accepted only when they occur
  // in one rendered Core condition; these rows cover both maximal groups.
  for (const state of [
    'hover+active', 'focus+focus-visible', 'focus', 'focus-within', 'pressed+pressed', 'disabled+pressed',
    // partState() canonicalization is case/dash-insensitive and also reads
    // prop/ARIA spellings; these all compile to canonical Button states.
    'active+HOVER', 'FocusVisible+focus', 'aria-pressed+DISABLED',
  ]) {
    addState('button', state, 'box-shadow', 'none');
  }
  for (const state of [
    'hover+active', 'focus+focus-visible', 'selected+disabled', 'selected+in-range', 'today+marker',
    'disabled+in-range', 'disabled+marker', 'selected+disabled+in-range+focus-visible',
    'today+disabled+marker+hover+active+focus+focus-visible+focus-within',
  ]) {
    addState('calendar-day', state, 'opacity', '0.5');
  }
  for (const on of ['step-label', 'step-indicator']) {
    for (const state of ['hover', 'focus-within']) addState(on, state, 'color', 'rgb(1 2 3)');
  }
  for (const state of ['hover', 'focus-within']) addState('chat-composer-drawer', state, 'background-color', 'rgb(1 2 3)');
  for (const on of ['clickable-card', 'selectable-card']) {
    for (const state of ['hover', 'focus', 'focus-visible', 'focus-within', 'disabled']) {
      addState(on, state, 'box-shadow', 'none');
    }
    // Bare active is rejected as a no-effect press state on cards, but the
    // same piece is accepted inside paintedTogether compounds. The six-state
    // row is the oracle-verified maximal COMMON_STATES combination.
    for (const state of ['hover+active', 'focus+focus-visible', 'hover+active+hover', 'hover+active+focus+focus-visible+focus-within+disabled']) {
      addState(on, state, 'border-width', '1px');
    }
  }
  // The rest of this matrix is likewise oracle-probed rather than inferred
  // from the census: every pair and triple of the sixteen probed parts was
  // checked with the pinned 0.7.17 theme-edit API (1222 single/pair/triple
  // cases total). These rows pin representative accepted boundaries and the
  // exact stateSlot split of reflected keys from chained pseudo selectors.
  for (const state of ['hover+active', 'focus+focus-visible', 'highlighted+disabled+hover', 'selected+current+focus-visible', 'selected+disabled+active']) {
    addState('item', state, 'gap', '4px');
  }
  for (const state of ['hover+active', 'focus+focus-visible', 'hover+active+focus+focus-visible+focus-within+disabled']) {
    addState('dropdown-menu-item', state, 'padding', '4px');
  }
  for (const state of ['isPressed+expanded', 'isPressed+disabled+focus-visible', 'is-pressed+EXPANDED', 'hover+active', 'focus+focus-visible']) {
    addState('toggle-button', state, 'box-shadow', 'none');
  }
  for (const state of ['selected+disabled+focus+focus-visible', 'hover+active']) {
    addState('segmented-control-item', state, 'gap', '4px');
  }
  addState('switch', 'checked+disabled', 'opacity', '0.5');
  for (const state of ['hover', 'focus-within', 'disabled']) addState('switch-thumb', state, 'width', '4px');
  for (const state of ['mode+selected+disabled+hover+active', 'focus+focus-visible']) {
    addState('top-nav-item', state, 'gap', '4px');
  }
  for (const state of ['selected+disabled+focus+focus-visible', 'hover+active']) {
    addState('side-nav-item', state, 'gap', '4px');
  }
  for (const state of ['focus', 'focus-within', 'expanded', 'hover+active', 'focus+focus-visible', 'disabled+hover', 'focus+focus-visible+expanded']) {
    addState('toast-close', state, 'width', '4px');
  }

  const compiled = compileSettingsRows(rows);
  const moduleText = [...compiled.files.values()][0];
  for (const row of rows) {
    if (row.when) assert.ok(moduleText.includes(JSON.stringify(row.when)), `${row.when} should compile`);
  }
  assert.ok(moduleText.includes('"elevation:low"'), 'button elevation compiles');
  assert.ok(moduleText.includes('"type:inherit"'), 'timestamp inherited type compiles');
  assert.ok(moduleText.includes('"marker": {'), 'calendar-day marker state compiles as a style key');
  assert.ok(moduleText.includes('":hover": {'), 'oracle-verified hover states compile as pseudo rules');
  assert.ok(moduleText.includes('":is(:disabled,[aria-disabled=\\"true\\"])": {'), 'interactive card disabled compiles to the fixed ARIA selector');
  assert.ok(moduleText.includes('":hover:active": {'), 'paintedTogether hover+active compiles as chained interaction pseudos');
  assert.ok(moduleText.includes('":focus:focus-visible": {'), 'paintedTogether focus+focus-visible compiles as chained interaction pseudos');
  // The fixed compiler splits mixed marked+interaction states: marked pieces
  // form the component scope key and interaction pieces stay inside it. This
  // matches the pinned CLI output for calendar-day selected+disabled+focus,
  // whose generated object is {"selected+disabled": {":focus": ...}}.
  assert.ok(moduleText.includes('"selected+disabled+in-range": {'), 'calendar marked pieces compile together as one scope key');
  const selectedScope = moduleText.indexOf('"selected+disabled+in-range": {');
  assert.ok(selectedScope >= 0 && moduleText.slice(selectedScope, selectedScope + 240).includes('":focus-visible": {'), 'interaction pieces compile inside the marked calendar scope');
  assert.ok(moduleText.includes('"today+disabled+marker": {'), 'the other maximal calendar marked group compiles');
  assert.ok(moduleText.includes('":hover:active:focus:focus-visible:focus-within:is(:disabled,[aria-disabled=\\"true\\"])": {'), 'the maximal oracle card state combination compiles in canonical order');
  assert.ok(moduleText.includes('is([aria-current]:not([aria-current=\\"false\\"]))'), 'item current compiles as the fixed aria-current pseudo selector');
  assert.ok(moduleText.includes('"isPressed:true": {'), 'toggle-button isPressed compiles as a boolean reflected state key');
  assert.ok(moduleText.includes('is([aria-expanded=\\"true\\"])'), 'toggle-button and toast expanded compile as aria-expanded pseudo selectors');
  assert.ok(moduleText.includes('"checked+disabled": {'), 'switch checked+disabled compiles as one reflected state scope');
  assert.ok(moduleText.includes('"mode+selected": {'), 'top-nav mode+selected compiles as one reflected state scope');
  const topNavScope = moduleText.indexOf('"mode+selected": {');
  assert.ok(topNavScope >= 0 && moduleText.slice(topNavScope, topNavScope + 280).includes('":hover:active:is(:disabled,[aria-disabled=\\"true\\"])": {'), 'top-nav interaction and common disabled pieces compile inside its reflected scope');

  const invalid = [
    ['button', 'elevation:bogus'],
    ['chat-composer-drawer', 'collapsed:true'],
    ['chat-composer-drawer', 'collapsed:false'],
    ['grid', 'columns:1'],
    ['metadata-list', 'columns:1'],
    ['selectable-card', 'selected:false'],
    ['selectable-card', 'selected:selected'],
    ['timestamp', 'type:bogus'],
    ['timestamp', 'color:bogus'],
    ['timestamp', 'format:bogus'],
    ['switch-field', 'labelPosition:bogus'],
    ['switch-field', 'labelSpacing:bogus'],
    // The generated census exposes Text's broader type union on Heading, but
    // the fixed settings oracle renders and accepts only the three display types.
    ['heading', 'type:body'],
    ['heading', 'type:large'],
    ['heading', 'type:label'],
    ['heading', 'type:supporting'],
    ['heading', 'type:code'],
    ['heading', 'type:inherit'],
  ];
  for (const [on, when] of invalid) {
    const problem = settingsCompileProblem([{source: 'property', on, when, thing: 'color', value: 'rgb(1 2 3)'}]);
    // The fixed editor's wording: `<part> has no <prop> "<value>". <prop> is one of: …`.
    const [prop, value] = when.split(':');
    assert.ok(problem?.includes(`${on} has no ${prop} "${value}". ${prop} is one of: `), `${when} should reject, got: ${problem}`);
  }

  const invalidStates = [
    // The fixed oracle rules these out even though the same words exist as
    // visual props or Core uses press behavior implemented outside :active.
    ['selectable-card', 'selected', 'box-shadow', 'none'],
    ['clickable-card', 'selected', 'box-shadow', 'none'],
    ['selectable-card', 'active', 'box-shadow', 'none'],
    ['clickable-card', 'active', 'box-shadow', 'none'],
    ['step-label', 'disabled', 'color', 'rgb(1 2 3)'],
    ['step-indicator', 'disabled', 'color', 'rgb(1 2 3)'],
    ['step-label', 'focus', 'color', 'rgb(1 2 3)'],
    ['step-indicator', 'focus-visible', 'color', 'rgb(1 2 3)'],
    ['step-label', 'selected+hover', 'color', 'rgb(1 2 3)'],
    ['step-indicator', 'selected+focus-within', 'color', 'rgb(1 2 3)'],
    ['chat-composer-drawer', 'collapsed', 'background-color', 'rgb(1 2 3)'],
    ['chat-composer-drawer', 'focus', 'background-color', 'rgb(1 2 3)'],
    ['chat-composer-drawer', 'active', 'background-color', 'rgb(1 2 3)'],
    ['chat-composer-drawer', 'disabled', 'background-color', 'rgb(1 2 3)'],
    ['chat-composer-drawer', 'hover+focus-within', 'background-color', 'rgb(1 2 3)'],
    ['step-label', 'focus+focus-visible', 'color', 'rgb(1 2 3)'],
    ['chat-composer-drawer', 'focus+focus-visible', 'background-color', 'rgb(1 2 3)'],
    // Direct oracle probe: `experimental theme editor set oracle box-shadow
    // none --on button --state disabled+expanded --json` exits 1 with
    // ERR_THEME_UNKNOWN_STATE and "Core never paints button disabled and
    // expanded at once...". The same rejection covers adding pressed because
    // disabled and expanded still cannot be painted together.
    ['button', 'disabled+expanded', 'box-shadow', 'none'],
    ['button', 'disabled+pressed+expanded', 'box-shadow', 'none'],
    // Calendar-day marked states must be co-painted by one census condition.
    // These cross the two maximal accepted groups (today+disabled+marker and
    // selected+disabled+in-range), so the fixed oracle rejects them.
    ['calendar-day', 'selected+today', 'opacity', '0.5'],
    ['calendar-day', 'selected+in-range+marker', 'opacity', '0.5'],
    ['calendar-day', 'today+disabled+in-range', 'opacity', '0.5'],
    // Repetition is canonicalized before validation: active+active collapses
    // to bare active, which is the oracle-verified no-effect card press state.
    ['clickable-card', 'active+active', 'box-shadow', 'none'],
    ['selectable-card', 'active+active', 'box-shadow', 'none'],
    // Representative oracle-paintedTogether boundaries outside Calendar and
    // Button. Item's three pairwise incompatibilities also rule out the
    // selected+disabled+current triple even though each selected pair passes.
    ['item', 'highlighted+selected', 'gap', '4px'],
    ['item', 'highlighted+current', 'gap', '4px'],
    ['item', 'disabled+current', 'gap', '4px'],
    ['item', 'selected+disabled+current', 'gap', '4px'],
    // DropdownMenuItem has no own expanded state in the fixed oracle.
    ['dropdown-menu-item', 'expanded', 'padding', '4px'],
    // ToggleButton's grouped condition never compounds; disabled+expanded is
    // impossible there just as on Button, including when isPressed is added.
    ['toggle-button', 'grouped+hover', 'box-shadow', 'none'],
    ['toggle-button', 'disabled+expanded', 'box-shadow', 'none'],
    ['toggle-button', 'isPressed+disabled+expanded', 'box-shadow', 'none'],
    // Switch is covered by its input, so even otherwise valid interaction
    // pieces never paint together with it or each other. SwitchThumb accepts
    // several singles but the oracle rejects every probed pair.
    ['switch', 'checked+hover', 'opacity', '0.5'],
    ['switch', 'hover+active', 'opacity', '0.5'],
    ['switch-thumb', 'checked+disabled', 'width', '4px'],
    ['switch-thumb', 'hover+disabled', 'width', '4px'],
    // ToastClose's bare disabled state has no effect, and disabled+expanded
    // is the oracle-verified marked-state boundary.
    ['toast-close', 'disabled', 'width', '4px'],
    ['toast-close', 'disabled+expanded', 'width', '4px'],
  ];
  for (const [on, state, thing, value] of invalidStates) {
    const problem = settingsCompileProblem([{source: 'property', on, state, thing, value}]);
    if (problem?.includes('Core never paints')) {
      assert.ok(problem.includes(`Core never paints ${on}`) && problem.includes('at once'), `${on} state ${state} should reject as impossible, got: ${problem}`);
    } else if (problem?.includes('never applies')) {
      // Bare no-effect states use the fixed oracle's exact reason: press on a
      // card/step/thumb, focus on a non-focusable part, disabled on a part
      // Core never marks disabled, or pointer/focus states on covered Switch.
      assert.ok(problem.includes(`--state ${state.replace(/^active\+active$/, 'active')} never applies`) || problem.includes('would never apply'), `${on} state ${state} should explain the no-effect rejection, got: ${problem}`);
    } else {
      // States the part does not have at all use the fixed oracle's exact
      // unknown-state wording: the canonical spelling in quotes, the part,
      // and the states a change there can name.
      assert.ok(problem?.includes(`"${state}" is not a state of ${on}. States:`), `${on} state ${state} should reject, got: ${problem}`);
    }
  }
  const markerProblem = settingsCompileProblem([{source: 'property', on: 'calendar-day', when: 'marker:today-in-range', thing: 'color', value: 'rgb(1 2 3)'}]);
  assert.ok(markerProblem?.endsWith('calendar-day has no marker "today-in-range". marker is one of: today-only.'), `calendar marker census value should reject, got: ${markerProblem}`);
});

test('settings compile, adaptation preservation, registration and check run end to end', {timeout: 120_000}, t => {
  const cwd = fixture(t);
  writeSettings(cwd, [
    {source: 'token', thing: '--color-accent', value: '#005fcc'},
    {source: 'token', thing: '--font-family-body', value: 'Inter, sans-serif'},
    {source: 'token', thing: '--spacing-4', value: 'calc(var(--spacing-2) * 2)'},
    {source: 'property', on: 'button', when: 'variant:primary+size:sm', state: 'disabled+pressed', thing: 'background-color', value: '#102030'},
    {source: 'property', on: 'button', when: 'size:sm+variant:primary', state: 'pressed+disabled', thing: 'background-color', value: '#102030'},
    {source: 'property', on: 'button', when: 'elevation:low', thing: 'box-shadow', value: '0 1px 2px rgb(1 2 3)'},
    {source: 'property', on: 'timestamp', when: 'type:code+color:accent', thing: 'color', value: 'rgb(4 5 6)'},
    {source: 'property', on: 'resize-handle', when: 'direction:horizontal', thing: 'width', value: '2px'},
    {source: 'property', on: 'grid', when: 'columns:fit', thing: 'gap', value: '4px'},
    {source: 'property', on: 'calendar-day', state: 'marker', thing: 'opacity', value: '0.5'},
    {source: 'property', on: 'step-label', state: 'hover', thing: 'color', value: 'rgb(7 8 9)'},
    // Reversed compounds exercise oracle partState canonicalization through
    // the real compile/build pipeline: active+hover becomes hover+active;
    // marked CalendarDay pieces become the scope key around focus-visible;
    // Card disabled and ToastClose expanded use their fixed pseudo forms.
    {source: 'property', on: 'button', state: 'active+hover', thing: 'box-shadow', value: 'none'},
    {source: 'property', on: 'calendar-day', state: 'focus-visible+selected+disabled', thing: 'opacity', value: '0.6'},
    {source: 'property', on: 'clickable-card', state: 'disabled+focus-within+focus-visible+focus+active+hover', thing: 'border-width', value: '1px'},
    {source: 'property', on: 'toast-close', state: 'expanded+focus-visible+focus', thing: 'width', value: '5px'},
  ]);

  const first = sync(cwd, ['--compile', '--from-settings', '--register', '--json']);
  assert.equal(first.status, 0, first.stderr || first.stdout);
  const firstOutput = JSON.parse(first.stdout);
  assert.equal(firstOutput.upToDate, true);
  assert.equal(firstOutput.registry, 'src/syntrofic-themes.js');
  for (const file of [
    'themes/min/min.settings.ts',
    'themes/min/min.theme.ts',
    'themes/min/min.css',
    'themes/min/min.js',
    'src/themes/min/min.css',
    'src/themes/min/min.js',
    'src/syntrofic-themes.js',
  ]) {
    assert.ok(fs.existsSync(path.join(cwd, file)), file);
  }
  const generatedSettings = fs.readFileSync(path.join(cwd, 'themes/min/min.settings.ts'), 'utf8');
  assert.match(generatedSettings, /adaptations:\s*\{rules:/);
  assert.match(generatedSettings, /--font-family-body/);

  fs.writeFileSync(path.join(cwd, 'themes/min/min.theme.ts'), `// The initial Syntrofic theme source. Edit this file to override settings.
import {defineTheme} from '@syntrofic/core/theme';
import {minSettings} from './min.settings';

export const minTheme = defineTheme({
  extends: minSettings,
  name: "min",
  adaptations: {
    widthBreakpoints: {sm: 600},
    rules: [{
      when: {width: {from: 'sm', below: 'lg'}, pointer: 'fine', contrast: 'more', motion: 'no-preference'},
      value: {
        tokens: {'--color-accent': '#ff0000'},
        components: {button: {base: {paddingInline: '12px'}}},
      },
    }],
  },
});
export {colorModes} from './min.settings';
`);

  const second = sync(cwd, ['--compile', '--from-settings', '--register', '--json']);
  assert.equal(second.status, 0, second.stderr || second.stdout);
  const css = fs.readFileSync(path.join(cwd, 'themes/min/min.css'), 'utf8');
  assert.ok(css.includes('@media (width >= 600px) and (width < 1024px) and (pointer: fine) and (prefers-contrast: more) and (prefers-reduced-motion: no-preference)'));
  assert.ok(css.includes('padding-inline: 12px;'));
  const compound = '.astryx-button[data-size="sm"][data-variant="primary"]:is(:disabled,[aria-disabled="true"]):is([aria-pressed="true"])';
  assert.equal(css.split(compound).length - 1, 1, 'equivalent compound when/state rows compile to one canonical rule');
  assert.ok(css.includes('background-color: #102030;'));
  assert.ok(css.includes('.astryx-button[data-elevation="low"]'), 'button elevation compiles to its reflected attribute');
  assert.ok(css.includes('.astryx-timestamp[data-color="accent"][data-type="code"]'), 'timestamp type/color conditions compile in canonical order');
  assert.ok(css.includes('.astryx-resize-handle[data-direction="horizontal"]'), 'open resize direction compiles');
  assert.ok(css.includes('.astryx-grid[data-columns="fit"]'), 'grid columns fit compiles');
  assert.ok(css.includes('.astryx-calendar-day[data-marker="marker"]'), 'calendar marker state compiles to the fixed literal attribute');
  assert.ok(css.includes('.astryx-step-label:hover'), 'step label hover compiles to its pseudo state');
  assert.ok(css.includes('.astryx-button:hover:active'), 'reversed active+hover canonicalizes to the paintedTogether hover+active selector');
  assert.ok(css.includes('.astryx-calendar-day[data-selected="selected"][data-disabled="disabled"]:focus-visible'), 'mixed calendar marked and interaction states split into scope attributes plus pseudo');
  assert.ok(css.includes('.astryx-clickable-card:hover:active:focus:focus-visible:focus-within'), 'the maximal oracle card interaction combination reaches built CSS');
  assert.ok(css.includes('.astryx-toast-close:focus:focus-visible:is([aria-expanded="true"])'), 'toast focus states and aria-expanded chain in canonical order');
  const built = fs.readFileSync(path.join(cwd, 'themes/min/min.js'), 'utf8');
  assert.match(built, /"__adaptationRules": \[/);
  assert.match(built, /prefers-reduced-motion: no-preference/);
  const registry = fs.readFileSync(path.join(cwd, 'src/syntrofic-themes.js'), 'utf8');
  assert.match(registry, /minTheme/);

  const check = sync(cwd, ['--compile', '--from-settings', '--register', '--check', '--json']);
  assert.equal(check.status, 0, check.stderr || check.stdout);
  assert.deepEqual(JSON.parse(check.stdout).changes, []);
  assert.equal(JSON.parse(check.stdout).upToDate, true);

  const rows = JSON.parse(fs.readFileSync(path.join(cwd, 'themes/min/min.settings.json'), 'utf8')).settings;
  rows[2].value = 'calc(var(--spacign-2) * 2)';
  writeSettings(cwd, rows);
  const unresolved = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(unresolved.status, 1);
  assert.match(unresolved.stderr, /--spacign-2 is not a design token, so var\(--spacign-2\) would read nothing\./);

  rows[2].value = 'calc(var(--duration-fast) + 1px)';
  writeSettings(cwd, rows);
  const invalidMath = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(invalidMath.status, 1);
  assert.match(invalidMath.stderr, /--duration-fast sits where a size goes, and --duration-fast is a time/);

  rows[2].value = 'calc(var(--spacing-2) * 2)';
  writeSettings(cwd, rows);
  const themeFile = path.join(cwd, 'themes/min/min.theme.ts');
  fs.writeFileSync(themeFile, fs.readFileSync(themeFile, 'utf8').replace('  extends: minSettings,\n', ''));
  const unchained = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(unchained.status, 1);
  assert.match(unchained.stderr, /no longer extends minSettings, so settings cannot take effect/);

  fs.writeFileSync(themeFile, `import {defineTheme} from '@syntrofic/core/theme';\nimport {minSettings} from './min.settings';\nexport const minTheme = defineTheme({\n  extends: minSettings,\n  name: 'min',\n  tokens: {\n});\n`);
  const unparsed = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(unparsed.status, 1);
  assert.match(unparsed.stderr, /min\.theme\.ts does not parse \(line 7\): Expected `,` or `}` but found `\)`/);

  // A misspelled defineTheme field is refused with its line and the field it
  // is near, before anything is written.
  fs.writeFileSync(themeFile, `import {defineTheme} from '@syntrofic/core/theme';
import {minSettings} from './min.settings';
export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  token: {'--color-accent': '#fff'},
});
`);
  const misspelled = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(misspelled.status, 1);
  assert.match(misspelled.stderr, /min\.theme\.ts \(line 6\): token is no field defineTheme takes, so the build reads nothing from it; did you mean tokens\?/);

  // A pseudo-class key one typo from one browsers know is refused with a
  // suggestion, and a bare pseudo name holding a block names its colon.
  fs.writeFileSync(themeFile, `import {defineTheme} from '@syntrofic/core/theme';
import {minSettings} from './min.settings';
export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  components: {button: {base: {':hvoer': {color: 'red'}}}},
});
`);
  const pseudoTypoFailure = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(pseudoTypoFailure.status, 1);
  assert.match(pseudoTypoFailure.stderr, /:hvoer is no pseudo-class a browser knows.*did you mean :hover/);

  fs.writeFileSync(themeFile, `import {defineTheme} from '@syntrofic/core/theme';
import {minSettings} from './min.settings';
export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  components: {button: {base: {hover: {color: 'red'}}}},
});
`);
  const barePseudo = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(barePseudo.status, 1);
  assert.match(barePseudo.stderr, /hover holds a block, and a pseudo-class starts with a colon: write it as ':hover'/);

  // Negative control: legitimate pseudo blocks, mode blocks and state keys compile clean.
  fs.writeFileSync(themeFile, `import {defineTheme} from '@syntrofic/core/theme';
import {minSettings} from './min.settings';
export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  components: {button: {base: {
    ':hover': {color: 'red'},
    ':where(.astryx-app-shell [role="main"])': {color: 'blue'},
    '@dark': {color: 'green', ':focus-visible': {color: 'pink'}},
  }}},
});
export {colorModes} from './min.settings';
`);
  const cleanCompile = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(cleanCompile.status, 0, cleanCompile.stderr || cleanCompile.stdout);

  // A null block in a components map is refused with the fixed wording,
  // because the build cannot read null as a block of style keys.
  fs.writeFileSync(themeFile, `import {defineTheme} from '@syntrofic/core/theme';
import {minSettings} from './min.settings';
export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  components: {card: {base: null}},
});
`);
  const nullBlock = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(nullBlock.status, 1);
  assert.match(nullBlock.stderr, /base holds null, which the build cannot read as a block: give it properties, such as base: \{color: …\}, or remove it/);

  // A vendor property written without its leading dash is no property a
  // browser reads once built.
  fs.writeFileSync(themeFile, `import {defineTheme} from '@syntrofic/core/theme';
import {minSettings} from './min.settings';
export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  components: {card: {base: {webkitLineClamp: '2'}}},
});
`);
  const vendor = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(vendor.status, 1);
  assert.match(vendor.stderr, /webkitLineClamp builds webkit-line-clamp, with no leading dash.*write '-webkit-line-clamp'/);

  // A variable Spinner sets on its own element never reaches the component
  // from the page's tokens; the refusal points at the part.
  fs.writeFileSync(themeFile, `import {defineTheme} from '@syntrofic/core/theme';
import {minSettings} from './min.settings';
export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  tokens: {'--spinner-color': 'red'},
});
`);
  const shadowed = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(shadowed.status, 1);
  assert.match(shadowed.stderr, /--spinner-color is a variable Spinner sets on its own element, so a value in the page's tokens never reaches it: set it on the part, components: \{spinner/);

  // A token value that is no text is refused before anything is written.
  fs.writeFileSync(themeFile, `import {defineTheme} from '@syntrofic/core/theme';
import {minSettings} from './min.settings';
export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  tokens: {'--spacing-4': 8},
});
`);
  const numberValue = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(numberValue.status, 1);
  assert.match(numberValue.stderr, /gives --spacing-4 the value 8, which is not text/);

  // readsOther: the file exports the theme under another name, so the build
  // reads no theme; the refusal names both exports.
  // The theme is exported under a non-binding name only.
  fs.writeFileSync(themeFile, `import {defineTheme} from '@syntrofic/core/theme';
import {minSettings} from './min.settings';
export const otherTheme = defineTheme({
  extends: minSettings,
  name: 'min',
});
`);
  const wrongExport = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(wrongExport.status, 1);
  assert.match(wrongExport.stderr, /a build of min\.theme\.ts reads its export minTheme \(no theme\), not otherTheme, the theme named 'min': export the theme as minTheme, or move otherTheme to a file of its own/);


  // A theme that extends the settings but then replaces their tokens or
  // components wholesale (mutating the defined theme's result) loses what
  // the settings set: the compile refuses it and names the count, like the
  // fixed editor's themeSourceProblem.
  fs.writeFileSync(themeFile, `import {defineTheme} from '@syntrofic/core/theme';
import {minSettings} from './min.settings';
export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
});
minTheme.tokens = {'--color-accent': '#fff'};
export {colorModes} from './min.settings';
`);
  const tokensReplaced = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(tokensReplaced.status, 1);
  assert.match(tokensReplaced.stderr, /replaces the tokens of minSettings: 2 of the 3 tokens the settings set \(--font-family-body, --spacing-4\) do not reach the theme it exports/);
  assert.match(tokensReplaced.stderr, /Give your own tokens inside defineTheme/);

  fs.writeFileSync(themeFile, `import {defineTheme} from '@syntrofic/core/theme';
import {minSettings} from './min.settings';
export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
});
minTheme.components = {};
export {colorModes} from './min.settings';
`);
  const componentsReplaced = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(componentsReplaced.status, 1);
  assert.match(componentsReplaced.stderr, /replaces the components of minSettings: \d+ of the \d+ components the settings set \(button[^)]*\) do not reach the theme it exports/);

  // Negative control: the author's own tokens and components inside
  // defineTheme are added to the settings', so the compile accepts them.
  fs.writeFileSync(themeFile, `import {defineTheme} from '@syntrofic/core/theme';
import {minSettings} from './min.settings';
export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  tokens: {'--spacing-4': '20px'},
  components: {button: {base: {color: 'red'}}},
});
export {colorModes} from './min.settings';
`);
  const merged = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(merged.status, 0, merged.stderr || merged.stdout);

  // A tokens-map key one typo from a design token is refused with the token
  // it is near, and a private --_* variable is refused as Core's own.
  fs.writeFileSync(themeFile, `import {defineTheme} from '@syntrofic/core/theme';
import {minSettings} from './min.settings';
export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  tokens: {'--spacign-4': '20px', '--_my-own': '3px'},
});
export {colorModes} from './min.settings';
`);
  const tokenTypo = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(tokenTypo.status, 1);
  assert.match(tokenTypo.stderr, /--spacign-4.{1,3}is not a design token, so the build writes a custom property nothing reads; did you mean --spacing-4\? A custom property of the theme's own goes in localTokens/);

  // A surface's tokens are scanned too: the same typo in onDark is refused
  // with its surface named.
  fs.writeFileSync(themeFile, `import {defineTheme} from '@syntrofic/core/theme';
import {minSettings} from './min.settings';
export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  onDark: {tokens: {'--spacign-4': '20px'}},
});
export {colorModes} from './min.settings';
`);
  const surfaceTypo = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(surfaceTypo.status, 1);
  assert.match(surfaceTypo.stderr, /did you mean --spacing-4\? A custom property of the theme's own goes in localTokens \(onDark\.tokens\)/);

  // Negative control: the settings' own machine-written surface tokens pass
  // the surface scan, and valid surface tokens compile.
  fs.writeFileSync(themeFile, `import {defineTheme} from '@syntrofic/core/theme';
import {minSettings} from './min.settings';
export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  onDark: {tokens: {'--color-accent': '#fff'}},
});
export {colorModes} from './min.settings';
`);
  const surfacePass = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(surfacePass.status, 0, surfacePass.stderr || surfacePass.stdout);

  // Negative control: the theme's own helper variables a var() reads are no
  // typos, and a spread of a defined theme's tokens carries Core's copies
  // without a refusal.
  fs.writeFileSync(themeFile, `import {defineTheme} from '@syntrofic/core/theme';
import {minSettings} from './min.settings';
const base = defineTheme({name: 'min-base', motion: {tempo: 1}, tokens: {'--color-accent': '#005fcc'}});
export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  tokens: {
    ...base.tokens,
    '--my-page-helper': '4px',
    '--spacing-4': 'var(--my-page-helper)',
  },
});
export {colorModes} from './min.settings';
`);
  const helperPass = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(helperPass.status, 0, helperPass.stderr || helperPass.stdout);

  // An explicit spacing token in the author's own source is an anchor the
  // spacing dial works around: the dial keeps it out of the generated
  // settings, so the author's value wins (Astryx 0.7.17 keptTokens).
  fs.writeFileSync(path.join(cwd, 'themes/min/min.settings.json'), JSON.stringify({
    like: 'none', mode: 'both',
    settings: [
      {source: 'dial', thing: 'spacing', value: 'spacious'},
      {source: 'token', thing: '--color-accent', value: '#005fcc'},
    ],
  }, null, 2));
  fs.writeFileSync(themeFile, `import {defineTheme} from '@syntrofic/core/theme';
import {minSettings} from './min.settings';
export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  tokens: {'--spacing-4': '20px'},
});
export {colorModes} from './min.settings';
`);
  const anchored = sync(cwd, ['--compile', '--from-settings', '--json']);
  assert.equal(anchored.status, 0, anchored.stderr || anchored.stdout);
  const settingsOut = fs.readFileSync(path.join(cwd, 'themes/min/min.settings.ts'), 'utf8');
  assert.ok(!settingsOut.includes('"--spacing-4"'), 'the dial does not write the anchored step');
  assert.ok(settingsOut.includes('"--spacing-3"'), 'the dial still writes the steps around the anchor');
});

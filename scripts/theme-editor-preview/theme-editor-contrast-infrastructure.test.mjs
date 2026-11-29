// Copyright (c) Meta Platforms, Inc. and affiliates.

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  conditionFromCompound,
  createSemanticRuleIndex,
  extractVueCensus,
  makeCensusCompiler,
  parseCssRules,
} from '../theme-editor-contrast-census.mjs';
import {
  compareCompiledArtifacts,
  descriptorFromCompiledModule,
  resolveFlatTokens,
  resolveThemeDescriptorModes,
  tokensCausedByTheme,
} from '../theme-editor-contrast-tokens.mjs';
import {
  analyzeVueThemeContrast,
  componentStyleValue,
} from '../theme-editor-contrast.mjs';
import {contrastRatio, parseContrastColor, compositeOver} from '../theme-editor-contrast-color.mjs';
import {catalogRenderJobProblems, catalogRenderJobs, catalogSummary, loadSheetCatalog} from '../theme-editor-contrast-catalog.mjs';
import {gradientStops, measurePairContrast} from '../theme-editor-contrast-pairs.mjs';

const buttonCss = '.astryx-card{background-color:var(--color-background-card);border-radius:var(--radius-container)}' +
  '.astryx-button{color:var(--color-text-primary);background-color:var(--color-neutral)}' +
  '.astryx-button[data-variant=primary]{color:var(--color-on-accent);background-color:var(--color-accent)}';
const buttonHtml = '<div class="astryx-card" data-variant="default"><button class="astryx-button" data-variant="primary">Save</button></div>';
const buttonCensus = () => extractVueCensus({html: buttonHtml, css: buttonCss, targetNames: ['card', 'button']});

test('contrast color arithmetic parses, composites, and measures WCAG ratios', () => {
  assert.deepEqual(parseContrastColor('#000000'), {r: 0, g: 0, b: 0, a: 1});
  assert.equal(contrastRatio('#000000', '#ffffff'), 21);
  const over = compositeOver({r: 255, g: 255, b: 255, a: 0.5}, {r: 0, g: 0, b: 0, a: 1});
  assert.equal(Math.round(over.r), 128);
  assert.equal(contrastRatio('rgba(255 255 255 / 0)', '#000000'), 1);
});

test('catalog metadata adapter flattens the Vue preview sheet into census render jobs', () => {
  const sheet = loadSheetCatalog();
  const jobs = catalogRenderJobs(sheet);
  assert.equal(sheet.version, '0.7.17');
  assert.equal(jobs.length > 600, true);
  assert.equal(jobs.some(job => job.name === 'Tooltip' && job.open === true), true, 'overlay open flags reach the census renderer');
  assert.equal(jobs.some(job => job.name === 'Selector' && job.onlyOpen === true && job.openable === true), true, 'openable overlay flags reach the census renderer');
  assert.deepEqual(catalogRenderJobProblems(jobs), []);
  const summary = catalogSummary(sheet);
  assert.equal(summary.renderJobs, jobs.length);
  assert.equal(summary.problems.length, 0);
});

test('semantic CSS rule extraction reads Vue selectors, attributes, pseudos, and at-rules', () => {
  const rules = parseCssRules('@media (hover:hover){.astryx-button[data-variant=primary]:hover{color:red},.astryx-button:focus-visible{outline-color:blue}}');
  assert.equal(rules.length, 2);
  assert.equal(conditionFromCompound('.astryx-button[data-variant=primary]:hover'), 'variant=primary :hover');
  const index = createSemanticRuleIndex('@media (hover:hover){.astryx-button[data-variant=primary]:hover{color:var(--color-accent)}}');
  assert.equal(index.get('astryx-button')?.[0]?.prop, 'color');
  assert.equal(index.get('astryx-button')?.[0]?.cond, 'variant=primary :hover');
});

test('Vue census extraction produces fixed PartData shape and variant-aware text pairs', () => {
  const census = buttonCensus();
  assert.equal(census.rendered, 2);
  assert.deepEqual(census.map.card.contains, ['button']);
  assert.deepEqual(census.pairs, [{
    text: 'button',
    fg: {target: 'button', tokens: ['--color-on-accent'], raw: null},
    bg: {target: 'button', tokens: ['--color-accent'], raw: null},
    sample: 'Save',
    within: ['card'],
    when: 'variant:primary',
  }]);

  // The primary rule beats the base rule on this element in the cascade, as
  // StyleX's merge keeps only the variant's atomic class: the base paint is no
  // declaration this element draws with.
  const compiler = makeCensusCompiler(census);
  assert.deepEqual(compiler.partReads('button', 'background'), [
    {token: '--color-accent', props: ['background-color'], when: ['variant=primary']},
  ]);
  assert.deepEqual(compiler.partReads('button', 'text').map(read => read.token), ['--color-on-accent']);
  assert.equal(compiler.groupOfProp('background-color'), 'background');
  assert.equal(compiler.groupOfToken('--color-on-accent'), 'text');
  assert.equal(compiler.variantValues('button').get('variant').has('primary'), true);
});

test('census conditions keep only visual props a person can act on', () => {
  const census = {
    rendered: 1,
    pairs: [],
    map: {
      button: {
        own: {'background-color': {tokens: {'--color-accent': ['variant=primary,size=md,elevation=none']}}},
        at: {'background-color': {
          'variant=primary,size=md,elevation=none': 'var(--color-accent)',
          'variant=destructive,size=md,elevation=none': 'var(--color-error)',
          'variant=primary,size=sm,elevation=none': 'var(--color-accent)',
        }},
        inside: {},
        attrs: {variant: ['primary', 'destructive'], size: ['md', 'sm'], elevation: ['none']},
        contains: [],
        tags: [],
      },
    },
  };
  const target = {get: key => key === 'button' ? {props: ['variant', 'size', 'elevation'], states: []} : undefined};
  const compiler = makeCensusCompiler(census, {target});
  assert.deepEqual(compiler.partReads('button', 'background'), [
    {token: '--color-accent', props: ['background-color'], when: ['variant=primary']},
  ]);
});

test('semantic selector matching keeps shared input box overrides component-scoped', () => {
  const css = '.astryx-field-input__box{background-color:var(--color-background-surface)}' +
    '.astryx-complex-selector--secondary.astryx-field-input__box{background-color:var(--color-neutral)}' +
    '.astryx-text-input__input{color:var(--color-text-primary)}';
  const html = '<div class="astryx-text-input astryx-field-input__box"><input class="astryx-text-input__input" value="Jordan"></div>';
  const census = extractVueCensus({html, css, targetNames: ['text-input']});
  assert.deepEqual(census.map['text-input'].own['background-color'].tokens, {
    '--color-background-surface': ['always'],
  });
  assert.equal(census.pairs[0].bg.tokens[0], '--color-background-surface');
});

test('exact public token names govern custom-property expansion and syntax token parts', () => {
  const css = '.astryx-popover{--_pad:var(--spacing-4);padding:var(--_pad);width:var(--astryx-layer-inset)}' +
    '.astryx-token-keyword{color:var(--color-syntax-keyword)}';
  const html = '<div class="astryx-popover"><code><span class="astryx-token-keyword">const</span></code></div>';
  const census = extractVueCensus({
    html,
    css,
    targetNames: ['popover'],
    tokenNames: ['--spacing-4', '--color-syntax-keyword'],
  });
  assert.deepEqual(census.map.popover.own.padding.tokens, {'--spacing-4': ['always']});
  assert.deepEqual(census.map.popover.own.width.tokens, {});
  assert.equal(census.map['token-keyword'].own.color.tokens['--color-syntax-keyword'][0], 'always');
});

test('compiled descriptor extraction resolves light-dark and var chains without writing artifacts', () => {
  const source = `// Generated by Syntrofic theme editor compile. Do not edit.
export const probeTheme = {
  name: 'probe',
  __built: true,
  tokens: {
    "--color-accent": "light-dark(#1b1b1b, #f1f1f1)",
    "--color-text-accent": "var(--color-accent)",
    "--spacing-4": ["12px", "14px"]
  }
};
export const colorModes = ["light","dark"];
`;
  const theme = descriptorFromCompiledModule(source);
  assert.equal(theme.name, 'probe');
  const resolved = resolveThemeDescriptorModes(theme);
  assert.equal(resolved.light['--color-accent'], '#1b1b1b');
  assert.equal(resolved.dark['--color-text-accent'], '#f1f1f1');
  assert.equal(resolved.dark['--spacing-4'], '14px');

  const before = resolveFlatTokens({'--color-accent': '#111111'}, 'light');
  const after = resolveFlatTokens({'--color-accent': '#eeeeee'}, 'light');
  assert.deepEqual(compareCompiledArtifacts({light: before}, {light: after}).modes.light, [
    {token: '--color-accent', before: '#111111', after: '#eeeeee'},
  ]);
  assert.deepEqual(tokensCausedByTheme({light: after}, {light: before}), {light: {'--color-accent': '#eeeeee'}});
});

test('whole-theme pair contrast matches the fixed editor problem and fix line shape', () => {
  const census = buttonCensus();
  const base = {
    light: {'--color-on-accent': '#ffffff', '--color-accent': '#333333', '--color-background-body': '#ffffff'},
    dark: {'--color-on-accent': '#000000', '--color-accent': '#dddddd', '--color-background-body': '#000000'},
  };
  const now = {
    light: {...base.light, '--color-accent': '#eeeeee'},
    dark: {...base.dark, '--color-accent': '#eeeeee'},
  };
  const result = analyzeVueThemeContrast({
    slug: 'probe', census, resolved: now, baseResolved: base,
    theme: {components: {}}, baseTheme: {components: {}}, modes: ['light', 'dark'],
  });
  assert.equal(result.openProblems.length, 1);
  // The fixed editor's shape: the census pair is named by its part alone
  // (variant-scoped pairs are separate rows), and the fix scopes `--when` in
  // the settings vocabulary (`variant:primary`).
  assert.equal(
    result.openProblems[0].problem,
    'text in button ("Save") is 1.16:1 in light (--color-on-accent on button\'s #eeeeee); text needs 4.5:1',
  );
  assert.equal(
    result.openProblems[0].fix,
    "syntrofic theme editor set probe --color-on-accent '#000000' --on button --when variant:primary --mode light",
  );
  assert.equal(result.changedTokens.light[0].token, '--color-accent');
});

test('component overrides are the painted values consulted before census token reads', () => {
  assert.equal(componentStyleValue({button: {'variant:primary': {backgroundColor: '#eeeeee'}}}, 'button', 'background-color', {when: 'variant=primary'}), '#eeeeee');
  assert.equal(componentStyleValue({button: {base: {color: {light: '#111111', dark: '#eeeeee'}}}}, 'button', 'color', {mode: 'dark'}), '#eeeeee');

  const census = buttonCensus();
  const tokens = {
    light: {'--color-on-accent': '#ffffff', '--color-accent': '#333333', '--color-background-body': '#ffffff'},
    dark: {'--color-on-accent': '#000000', '--color-accent': '#dddddd', '--color-background-body': '#000000'},
  };
  const result = analyzeVueThemeContrast({
    slug: 'probe', census, resolved: tokens, baseResolved: tokens,
    theme: {components: {button: {'variant:primary': {backgroundColor: '#eeeeee'}}}},
    baseTheme: {components: {}}, modes: ['light'],
  });
  assert.equal(result.openProblems.length, 1);
  assert.match(result.openProblems[0].problem, /button's #eeeeee/);
  assert.equal(result.openProblems[0].fix.includes('--mode'), false);
});

test('gradient stop reading and low-level pair measurement keep unchecked colors explicit', () => {
  assert.deepEqual(gradientStops('linear-gradient(to right, #000000 0%, #ffffff 100%)'), ['#000000', '#ffffff']);
  const pair = {
    text: 'button',
    fg: {target: 'button', tokens: ['--color-on-accent'], raw: null},
    bg: {target: 'button', tokens: [], raw: 'linear-gradient(to right, #eeeeee 0%, #ffffff 100%)'},
    sample: 'Save',
  };
  const result = measurePairContrast({pairs: [pair]}, {partReads: () => []},
    (_pair, side) => side === 'fg' ? '#ffffff' : 'linear-gradient(to right, #eeeeee 0%, #ffffff 100%)',
    (_pair, side) => side === 'fg' ? '#ffffff' : '#333333',
    ['light'], {page: () => '#ffffff'});
  assert.equal(result.problems.length, 1);
  assert.match(result.problems[0].bg, /gradient where the text sits/);
});

test('multi-layer, conic, image, nested-color and oracle-case gradient measurement is exact', () => {
  // Direct oracle matrix regressions. A shorthand's final solid layer is a
  // stop; image/nested unrecognized layers make the whole value unchecked;
  // and the fixed oracle's gradient grammar is case-sensitive here.
  assert.deepEqual(
    gradientStops('linear-gradient(red, blue), #ffffff'),
    ['red', 'blue', '#ffffff'],
  );
  assert.deepEqual(
    gradientStops('conic-gradient(from 90deg, red 0%, white 50%, blue 100%)'),
    ['red', 'white', 'blue'],
  );
  assert.deepEqual(
    gradientStops('linear-gradient(color-mix(in srgb, red, blue), light-dark(white, white))'),
    ['color-mix(in srgb, red, blue)', 'light-dark(white, white)'],
  );
  assert.equal(gradientStops('url(x.png), linear-gradient(red, blue)'), null);
  assert.equal(gradientStops('image(linear-gradient(red, blue))'), null);
  assert.equal(gradientStops('LINEAR-gradient(#ffffff, #000000)'), null);

  const measure = bg => {
    const pair = {
      text: 'button', sample: 'Save',
      fg: {target: 'button', tokens: ['--color-text-primary'], raw: null},
      bg: {target: 'button', tokens: [], raw: bg},
    };
    return measurePairContrast({pairs: [pair]}, {partReads: () => []},
      (_pair, side) => side === 'fg' ? 'notacolor' : bg,
      () => '#ffffff',
      ['light'], {page: () => '#ffffff'});
  };
  // Once the background is unchecked as a whole, the foreground is never
  // reached: upstream reports the background alone, not both sides.
  assert.deepEqual(measure('image(linear-gradient(red, blue))').unchecked, ['image(linear-gradient(red, blue))']);
  assert.deepEqual(measure('LINEAR-gradient(#ffffff, #000000)').unchecked, ['LINEAR-gradient(#ffffff, #000000)']);
});

test('track contrast reports progress fills below 3:1 with a scoped repair line', () => {
  const css = '.astryx-progress-bar-track{background-color:var(--color-track)}.astryx-progress-bar-fill{background-color:var(--color-accent)}';
  const html = '<div class="astryx-progress-bar"><div class="astryx-progress-bar-track"><div class="astryx-progress-bar-fill"></div></div></div>';
  const census = extractVueCensus({html, css, targetNames: ['progress-bar', 'progress-bar-track', 'progress-bar-fill']});
  const base = {light: {'--color-track': '#dddddd', '--color-accent': '#333333', '--color-background-body': '#ffffff'}};
  const now = {light: {...base.light, '--color-accent': '#e0e0e0'}};
  const result = analyzeVueThemeContrast({
    slug: 'probe', census, resolved: now, baseResolved: base,
    theme: {components: {}}, baseTheme: {components: {}}, modes: ['light'],
    targetMeta: {'progress-bar-track': {component: 'ProgressBar'}, 'progress-bar-fill': {component: 'ProgressBar'}},
  });
  assert.equal(result.openProblems.length, 1);
  // Oracle-exact: a fill inside its track is read against the track alone
  // (no 'and no better on the page'), and the repair is the nearest color
  // that reaches 3:1, not plain black.
  assert.equal(
    result.openProblems[0].problem,
    'the progress-bar-fill (#e0e0e0) is 1.03:1 on the progress-bar-track (#dddddd) in light; a value drawn on a track needs 3:1 to be read',
  );
  assert.equal(
    result.openProblems[0].fix,
    "syntrofic theme editor set probe background-color '#7d7d7d' --on progress-bar-fill",
  );
});

test('floating edge family reports oracle-exact problem and fix', async () => {
  const {floatingEdgeProblems} = await import('../theme-editor-contrast-families.mjs');
  const scope = {
    C: {MAP: {popover: {at: {'background-color': {always: 'var(--color-background-body)'}, 'border-style': {always: 'none'}, 'box-shadow': {always: 'none'}}, own: {}, inside: {}, attrs: {}, contains: [], tags: []}}},
    target: {has: () => true, get: () => ({component: 'Popover'})},
    data: {name: 'probe', settings: []},
    res: {light: {'--color-background-body': '#ffffff'}},
    base: {light: {'--color-background-body': '#ffffff'}},
  };
  const rows = floatingEdgeProblems(scope);
  assert.equal(rows.length, 1);
  assert.equal(
    rows[0].text,
    'the popover (#ffffff) is 1.00:1 on the page (#ffffff) in light, with no border or shadow: a panel floating over the page has no edge to be seen by',
  );
  assert.equal(rows[0].fix, "syntrofic theme editor set probe border '1px solid var(--color-border)' --on popover");
});

test('placeholder family reports base-caused note and theme-caused repair', async () => {
  const {placeholderProblems} = await import('../theme-editor-contrast-families.mjs');
  const base = {
    C: {MAP: {skeleton: {own: {}, inside: {}, attrs: {}, contains: [], tags: []}}, partReads: () => [{token: '--color-skeleton', props: ['background-color'], when: ['']}]},
    data: {name: 'probe', settings: []},
  };
  // Base-caused: same tokens in theme and base produce the note with null fix.
  const same = placeholderProblems({
    ...base,
    res: {light: {'--color-skeleton': '#f8f8f8', '--color-background-body': '#ffffff', '--color-background-surface': '#ffffff'}},
    base: {light: {'--color-skeleton': '#f8f8f8', '--color-background-body': '#ffffff', '--color-background-surface': '#ffffff'}},
  });
  assert.equal(same.length, 1);
  assert.equal(same[0].fix, null);
  assert.match(same[0].text, /^the base theme's loading placeholder \(skeleton, --color-skeleton #f8f8f8\) is [\d.]+:1 on the page or a surface in light at its brightest, so it barely shows; the base theme draws it so$/);
  // Theme-caused: nearest OKLab step repair on the token.
  const own = placeholderProblems({
    ...base,
    res: {light: {'--color-skeleton': '#f8f8f8', '--color-background-body': '#ffffff', '--color-background-surface': '#ffffff'}},
    base: {light: {'--color-skeleton': '#cccccc', '--color-background-body': '#ffffff', '--color-background-surface': '#ffffff'}},
  });
  assert.equal(own.length, 1);
  assert.match(own[0].text, /^the loading placeholder \(skeleton, --color-skeleton #f8f8f8\) is [\d.]+:1 on the page or a surface in light at its brightest; a placeholder needs 1.2:1 to show$/);
  assert.match(own[0].fix, /^syntrofic theme editor set probe --color-skeleton '#[0-9a-f]{6}'$/);
});

test('button style family measures soft and outline primary text', async () => {
  const {buttonStyleProblems} = await import('../theme-editor-contrast-families.mjs');
  const scope = {
    C: {MAP: {}},
    target: {has: () => true, get: () => undefined},
    data: {name: 'probe', settings: [{source: 'dial', thing: 'buttons', value: 'soft'}]},
    res: {light: {'--color-background-body': '#ffffff', '--color-background-surface': '#ffffff', '--color-accent-muted': '#eeeeee', '--color-text-accent': '#efefef'}},
  };
  const rows = buttonStyleProblems(scope);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].text, 'text in button (variant primary, buttons soft) is 1.01:1 in light (#efefef on #eeeeee); text needs 4.5:1');
  assert.match(rows[0].fix, /^syntrofic theme editor set probe color '#[0-9a-f]{6}' --on button --when variant:primary$/);
});

test('scoped text family measures state-scoped fills with exact text', async () => {
  const {scopedTextProblems} = await import('../theme-editor-contrast-families.mjs');
  const scope = {
    C: {
      MAP: {item: {own: {}, inside: {}, attrs: {}, contains: [], tags: []}},
      partReads: (t, g) => g === 'background' ? [{token: '--color-neutral', props: ['background-color'], when: ['']}] : [{token: '--color-text-primary', props: ['color'], when: ['']}],
    },
    target: {has: () => true, get: () => ({component: 'List', states: ['selected']})},
    data: {name: 'probe', settings: [{source: 'property', thing: 'background-color', value: '#eeeeee', on: 'item', state: 'selected'}]},
    res: {light: {'--color-background-body': '#ffffff', '--color-neutral': '#eeeeee', '--color-text-primary': '#efefef'}},
  };
  const {problems} = scopedTextProblems(scope);
  assert.equal(problems.length, 1);
  assert.match(problems[0].text, /^text in item \(selected\) is [\d.]+:1 in light \(#efefef on item's #eeeeee there\); text needs 4\.5:1$/);
  assert.match(problems[0].fix, /^syntrofic theme editor set probe --color-text-primary '#[0-9a-f]{6}' --on item --state selected$/);
});

test('destructive lookalike note joins its two fix lines', async () => {
  const {destructiveLookalike} = await import('../theme-editor-contrast-families.mjs');
  const rows = destructiveLookalike({
    data: {name: 'probe'},
    res: {light: {'--color-background-body': '#ffffff'}},
    findPair: () => ({fg: {target: 'button', tokens: []}, bg: {target: 'button', tokens: []}}),
    readFill: () => '#cc4400',
  });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].note, true);
  assert.equal(
    rows[0].text,
    "the destructive button (#cc4400) looks like the primary button (#cc4400) in light, so Delete and Save read alike; to draw it in the theme's danger color: syntrofic theme editor set probe background-color 'var(--color-error)' --on button --when variant:destructive && syntrofic theme editor set probe color 'var(--color-on-error)' --on button --when variant:destructive",
  );
  assert.equal(rows[0].fix, null);

  const bothModes = {
    light: {'--color-background-body': '#ffffff'},
    dark: {'--color-background-body': '#111111'},
  };
  const pair = variant => ({variant, fg: {target: 'button', tokens: []}, bg: {target: 'button', tokens: []}});
  const fillByMode = (q, mode) => q.variant === 'primary'
    ? (mode === 'light' ? '#ff0000' : '#222222')
    : (mode === 'light' ? '#00ff00' : '#222222');
  assert.deepEqual(destructiveLookalike({
    data: {name: 'probe', mode: 'light-only'},
    res: bothModes,
    findPair: pair,
    readFill: fillByMode,
  }), []);
  const darkRows = destructiveLookalike({
    data: {name: 'probe'},
    res: bothModes,
    findPair: pair,
    readFill: fillByMode,
  });
  assert.match(darkRows[0]?.text ?? '', / in dark, /);
});

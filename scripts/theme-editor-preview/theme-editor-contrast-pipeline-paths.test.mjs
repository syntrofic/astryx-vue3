// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Dedicated pipeline-path tests: media-pair measurement and fix lines,
 * header-region pairs, whole-theme token consolidation, leaked-button family,
 * multi-target extraction, mediaSides regression and before/after filtering.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {applyVueRuntimePaint, extractVueCensus, mergeOverlayCensus} from '../theme-editor-contrast-census.mjs';
import {analyzeVueThemeContrast, loadOracleComponentDocs} from '../theme-editor-contrast.mjs';
import {wrapsOneControl} from '../theme-editor-contrast-tables.mjs';

/** Analyze with light-only tokens and empty component tables. */
function analyze(census, now, base, extra = {}) {
  return analyzeVueThemeContrast({
    slug: 'probe',
    census,
    resolved: now,
    baseResolved: base,
    theme: {components: {}},
    baseTheme: {components: {}},
    modes: ['light'],
    ...extra,
  });
}


test('native input extraction reads value and ::placeholder paint as separate text pairs', () => {
  const css = '.astryx-text-input{background-color:var(--color-background-surface)}' +
    '.astryx-text-input__input{color:var(--color-text-primary)}' +
    '.astryx-text-input__input::placeholder{color:var(--color-text-secondary)}';
  const html = '<div class="astryx-text-input"><input class="astryx-text-input__input" value="Jordan" placeholder="Your name"></div>';
  const census = extractVueCensus({html, css, targetNames: ['text-input']});
  assert.deepEqual(census.pairs.map(pair => [pair.sample, pair.fg.tokens, pair.bg.tokens]), [
    ['Jordan', ['--color-text-primary'], ['--color-background-surface']],
    ['Your name', ['--color-text-secondary'], ['--color-background-surface']],
  ]);

  const empty = extractVueCensus({
    html: '<div class="astryx-text-input"><input class="astryx-text-input__input" placeholder="Your name"></div>',
    css, targetNames: ['text-input'],
  });
  assert.deepEqual(empty.pairs.map(pair => pair.sample), ['Your name']);
});

test('repeats, line parts and hidden-input attribution match the fixed census machinery', () => {
  const repeated = extractVueCensus({
    html: '<div class="astryx-stack"><span class="astryx-stack-item"></span><span class="astryx-stack-item"></span></div>',
    css: '.astryx-stack{display:flex}.astryx-stack-item{display:block}',
    targetNames: ['stack', 'stack-item'],
  });
  assert.deepEqual(repeated.map.stack.repeats, ['stack-item']);

  const divider = extractVueCensus({
    html: '<div class="astryx-divider"><i class="astryx-divider__line"></i></div>',
    css: '.astryx-divider__line{background-color:var(--color-border);height:var(--border-width)}',
    targetNames: ['divider'],
  });
  assert.deepEqual(divider.map.divider.line, ['background-color', 'height']);
  assert.deepEqual(divider.map.divider.own['background-color'].tokens['--color-border'], ['always']);

  const hidden = extractVueCensus({
    html: '<div class="astryx-checkbox-input"><span><input class="astryx-checkbox-input__input"><span class="astryx-checkbox-indicator"></span></span></div>',
    css: '.astryx-checkbox-input__input{position:absolute;opacity:0}.astryx-checkbox-indicator{background-color:var(--color-accent)}',
    targetNames: ['checkbox-input', 'checkbox-indicator'],
  });
  assert.equal(hidden.map['checkbox-indicator'].underInput, 'checkbox-input');

  // Ancestor modifier rules are conditional in Vue's semantic CSS port: they
  // must not make every input look hidden when the rightmost compound itself
  // is unconditional.
  const conditional = extractVueCensus({
    html: '<div class="astryx-tokenizer"><span><input class="astryx-base-typeahead__input"><span class="astryx-token"></span></span></div>',
    css: '.astryx-tokenizer--at-max .astryx-base-typeahead__input{position:absolute;opacity:0}',
    targetNames: ['tokenizer', 'token'],
  });
  assert.equal(conditional.map.token.underInput, undefined);
});

test('private custom properties resolve to public theme tokens in pairs and census reads', () => {
  const census = extractVueCensus({
    html: '<button class="astryx-button">Save</button>',
    css: '.astryx-button{--_button-fill:var(--color-accent);background-color:var(--_button-fill);color:var(--color-on-accent)}',
    targetNames: ['button'],
  });
  assert.deepEqual(census.pairs[0].bg.tokens, ['--color-accent']);
  assert.deepEqual(Object.keys(census.map.button.own['background-color'].tokens), ['--color-accent']);
  assert.equal(census.map.button.at['background-color'].always, 'var(--color-accent)');
  // Fixed census values are the oracle's flat list shape; the authored
  // private expression is kept while `at` and token reads resolve it.
  assert.deepEqual(census.map.button.own['background-color'].values, ['var(--_button-fill)']);
});

test('runtime paint pass adds indicator rings and state inline paint from Vue sources', () => {
  const targetRows = [
    {key: 'checkbox-indicator', component: 'CheckboxInput', states: ['checked']},
    {key: 'radio-indicator', component: 'RadioList', states: ['checked']},
    {key: 'table-row', component: 'Table', states: ['selected']},
  ];
  const sources = [
    {path: 'packages/core/src/components/CheckboxInput/CheckboxInput.vue', text: 'useIndicatorFocusRing(indicatorEl)'},
    {path: 'packages/core/src/components/RadioList/RadioListItem.vue', text: 'useIndicatorFocusRing(indicatorEl)'},
    {path: 'packages/core/src/components/Table/plugins/selection.ts', text: "const SELECTED_BG = 'var(--color-accent-muted)'; const row = {'data-selected': 'selected', style: {backgroundColor: SELECTED_BG}};"},
  ];
  const map = {};
  const result = applyVueRuntimePaint({map}, {sources, targetRows});
  assert.deepEqual(result.indicators, ['checkbox-indicator', 'radio-indicator']);
  assert.deepEqual(map['checkbox-indicator'].inline[''], {
    'outline-width': '--focus-outline-width',
    'outline-style': '--focus-outline-style',
    'outline-color': '--focus-outline-color',
  });
  assert.deepEqual(map['table-row'].inline.selected, {'background-color': '--color-accent-muted'});
  assert.deepEqual(map['table-row'].own['background-color'].tokens['--color-accent-muted'], ['selected=selected']);
});

test('open-layer merge adds layer-only parts and their pairs without repainting resting parts', () => {
  const base = {
    map: {card: {own: {}}, button: {own: {}}},
    pairs: [{text: 'button', fg: {target: 'button'}, bg: {target: 'card'}, sample: 'Open'}],
  };
  const layers = {
    map: {tooltip: {own: {}}, button: {own: {'background-color': {tokens: {'--color-accent': []}}}}},
    pairs: [
      {text: 'tooltip', fg: {target: 'tooltip'}, bg: {target: 'tooltip'}, sample: 'Tip'},
      {text: 'button', fg: {target: 'button'}, bg: {target: 'tooltip'}, sample: 'In tip'},
      {text: 'button', fg: {target: 'button'}, bg: {target: 'card'}, sample: 'Overlay variant'},
    ],
  };
  const merged = mergeOverlayCensus(base, layers);
  assert.deepEqual(merged.layerParts, ['tooltip']);
  assert.equal(Boolean(base.map.tooltip), true);
  assert.equal(base.map.button.own['background-color'], undefined, 'existing resting parts keep their own reads');
  assert.deepEqual(base.pairs.slice(1), layers.pairs.slice(0, 2));
});


test('wrapsOneControl reads the pinned component docs with the fixed form-control rule', () => {
  const docs = loadOracleComponentDocs();
  assert.equal(Object.keys(docs).length > 200, true);
  assert.equal(wrapsOneControl('checkbox-input', {component: 'CheckboxInput'}, docs), true);
  assert.equal(wrapsOneControl('text-input', {component: 'TextInput'}, docs), true);
  assert.equal(wrapsOneControl('switch', {component: 'Switch'}, docs), true);
  // RadioList/InputGroup hold controls of their own through children, and a
  // button group is an action container: none is one wrapped control.
  assert.equal(wrapsOneControl('radio-list', {component: 'RadioList'}, docs), false);
  assert.equal(wrapsOneControl('input-group', {component: 'InputGroup'}, docs), false);
  assert.equal(wrapsOneControl('button-group', {component: 'ButtonGroup'}, docs), false);
});

test('media surface extraction records sorted mediaSides and inside on-dark/on-light reads', () => {
  const css = '.astryx-toast{background-color:var(--color-background-inverted)}' +
    '.astryx-button{color:var(--color-text-primary);background-color:var(--color-neutral)}';
  const html = '<div class="astryx-toast"><div data-astryx-media="dark"><button class="astryx-button">Close</button></div></div>';
  const census = extractVueCensus({html, css, targetNames: ['toast', 'button']});
  assert.equal(census.map.toast.media, true);
  assert.deepEqual(census.map.toast.mediaSides, ['dark']);
  assert.deepEqual(census.map.toast.contains, ['button']);
  // Both scheme tokens are inside reads, as the fixed census records them.
  assert.deepEqual(census.map.toast.inside['--color-on-dark'], ['color']);
});

test('multi-target elements credit every carried target with declarations, tags and containment', () => {
  const css = '.astryx-app-shell-sidenav{background-color:var(--color-background-surface)}' +
    '.astryx-layout-panel{background-color:var(--color-background-surface)}' +
    '.astryx-item{color:var(--color-text-primary)}';
  const html = '<div class="astryx-layout-panel astryx-app-shell-sidenav"><div class="astryx-item">Home</div></div>';
  const census = extractVueCensus({html, css, targetNames: ['layout-panel', 'app-shell-sidenav', 'item']});
  // Both carried targets own the element's declarations and contain the item.
  for (const name of ['layout-panel', 'app-shell-sidenav']) {
    assert.equal(Boolean(census.map[name]), true, `${name} present`);
    assert.deepEqual(census.map[name].tags, ['div']);
    assert.deepEqual(census.map[name].contains, ['item']);
    assert.equal(Object.keys(census.map[name].own['background-color']?.tokens ?? {}).length > 0, true);
  }
  // The pair's within names the containing parts through the multi-target block.
  const pair = census.pairs.find(p => p.text === 'item');
  assert.equal(Boolean(pair), true);
  assert.deepEqual([...pair.within].sort(), ['app-shell-sidenav', 'layout-panel']);
});

test('media pairs measure text drawn in the surface scheme with on-dark tokens and scoped fixes', () => {
  const css = '.astryx-toast{background-color:var(--color-background-inverted)}' +
    '.astryx-button{color:var(--color-text-primary);background-color:var(--color-neutral)}';
  const html = '<div class="astryx-toast"><div data-astryx-media="dark"><button class="astryx-button">Close</button></div></div>';
  const census = extractVueCensus({html, css, targetNames: ['toast', 'button']});
  // Resting scheme: dark text on the button's light gray reads fine. In the
  // toast's dark media surface the text token is --color-on-dark, here a
  // mid-gray that fails on the button's fill measured in the dark scheme.
  // (Themes carry both halves of their colors in every mode analysis.)
  const light = {
    '--color-text-primary': '#222222',
    '--color-neutral': '#eeeeee',
    '--color-on-dark': '#f5f5f5',
    '--color-on-light': '#111111',
    '--color-background-inverted': '#333333',
    '--color-background-body': '#ffffff',
  };
  const dark = {
    '--color-text-primary': '#eeeeee',
    '--color-neutral': '#444444',
    '--color-on-dark': '#555555',
    '--color-on-light': '#111111',
    '--color-background-inverted': '#dddddd',
    '--color-background-body': '#111111',
  };
  // The base reads fine in both schemes, so the measured failure is caused by
  // the theme (the measurement skips what the base already failed).
  const baseDark = {...dark, '--color-on-dark': '#f5f5f5'};
  const result = analyze(census, {light, dark}, {light, dark: baseDark}, {modes: ['light', 'dark']});
  const media = result.openProblems.find(({problem}) => problem.includes('draws it in its dark scheme'));
  assert.equal(Boolean(media), true, `a media problem among: ${result.problems.join(' | ')}`);
  // The measurement names the media scheme rather than the page mode, and the
  // pair text names the surface the text is drawn on.
  assert.match(media.problem, /^text in button on toast \("Close"\) is [\d.]+:1 in dark \(toast draws it in its dark scheme\) /);
  // The fix repaints the text color of the part inside the surface, in the
  // scheme the surface draws.
  assert.match(media.fix, /^syntrofic theme editor set probe color '#[0-9a-f]{6}' --on button --mode dark$/);
});

test('header region pairs are measured over the header ground and fixed on the region', () => {
  // The nav item's own fill is translucent, so the header's ground shows
  // through it: the pair over the header region is the one that is measured
  // (an opaque inner fill makes the header behind it irrelevant).
  const css = '.astryx-app-shell-header{background-color:var(--color-background-header);color:var(--color-text-primary)}' +
    '.astryx-top-nav-item{color:var(--color-text-primary);background-color:rgba(255 255 255 / 0.08)}' +
    '.astryx-top-nav{color:var(--color-text-primary)}';
  const html = '<div class="astryx-app-shell-header">Title<nav class="astryx-top-nav"><div class="astryx-top-nav-item">Home</div></nav></div>';
  const census = extractVueCensus({
    html, css,
    targetNames: ['app-shell-header', 'top-nav', 'top-nav-item'],
  });
  assert.deepEqual(census.map['app-shell-header'].contains.sort(), ['top-nav', 'top-nav-item']);
  const base = {
    '--color-text-primary': '#222222',
    '--color-background-header': '#ffffff',
    '--color-background-body': '#ffffff',
  };
  // The header alone turns dark: text on nav items still reads the header's
  // ground, and the pair over the header is the one that fails.
  const now = {...base, '--color-background-header': '#224444'};
  const result = analyze(census, {light: now}, {light: base}, {
    targetMeta: [
      {key: 'app-shell-header', component: 'AppShell', props: [], states: []},
      {key: 'top-nav', component: 'TopNav', props: [], states: []},
      {key: 'top-nav-item', component: 'TopNav', props: [], states: []},
    ],
  });
  const header = result.openProblems.find(({problem}) => problem.includes('top-nav-item in the app-shell-header'));
  assert.equal(Boolean(header), true, `a header-region problem among: ${result.problems.join(' | ')}`);
  // Oracle-shaped: the translucent inner fill is named, over the header's ground.
  assert.match(header.problem, /on top-nav-item's rgba\(255 255 255 \/ 0\.08\) over app-shell-header's #224444/);
  // The fix scopes the text token to the header region, not the item.
  assert.match(header.fix, /--on app-shell-header/);
});

test('whole-theme token consolidation repairs across every ground the token sits on', () => {
  // Two parts read --color-text-secondary on different fills of the same
  // lightness; a theme-wide token write is repaired once, on the nearest
  // reading that passes on every ground.
  const css = '.astryx-card{background-color:var(--color-background-card)}' +
    '.astryx-note{background-color:var(--color-background-note)}' +
    '.astryx-caption{color:var(--color-text-secondary)}';
  const html = '<div class="astryx-card"><span class="astryx-caption">In card</span></div>' +
    '<div class="astryx-note"><span class="astryx-caption">In note</span></div>';
  const census = extractVueCensus({html, css, targetNames: ['card', 'note', 'caption']});
  const base = {
    '--color-text-secondary': '#777777',
    '--color-background-card': '#ffffff',
    '--color-background-note': '#f7f7f7',
    '--color-background-body': '#ffffff',
  };
  const now = {...base, '--color-text-secondary': '#f0f0f0'};
  const settings = [{source: 'token', thing: '--color-text-secondary', value: '#f0f0f0'}];
  const result = analyze(census, {light: now}, {light: base}, {settings});
  assert.equal(result.openProblems.length >= 2, true, `both grounds fail: ${result.problems.join(' | ')}`);
  const fixes = new Set(result.openProblems.map(({fix}) => fix).filter(Boolean));
  // One consolidation fix: the token itself, no --on, nearest reading passing everywhere.
  const whole = [...fixes].find(fix => fix.includes('--color-text-secondary') && !fix.includes('--on'));
  assert.equal(Boolean(whole), true, `a whole-theme fix among: ${[...fixes].join(' | ')}`);
  assert.match(whole, /^syntrofic theme editor set probe --color-text-secondary '#[0-9a-f]{6}'$/);
  // The repair must read at 4.5:1 on both grounds.
  const hexVal = /'#[0-9a-f]{6}'/.exec(whole)[0].slice(1, -1);
  return import('../theme-editor-contrast-color.mjs').then(({contrastRatio}) => {
    for (const ground of ['#ffffff', '#f7f7f7']) {
      assert.equal(contrastRatio(hexVal, ground) >= 4.5, true, `${hexVal} on ${ground}`);
    }
  });
});

test('leaked button family reports the close button painted by a theme-wide button color', async () => {
  const {leakedButtonProblems} = await import('../theme-editor-contrast-families.mjs');
  const {normalizeTargetMeta} = await import('../theme-editor-contrast-tables.mjs');
  const scope = {
    C: {
      MAP: {
        toast: {
          own: {}, at: {}, inside: {}, attrs: {type: ['error']}, tags: [],
          contains: ['button'], holdsVariants: {button: ['ghost']},
        },
      },
      partReads: target => target === 'toast'
        ? [{token: '--color-background-error-inverted', props: ['background-color'], when: ['type=error']}, {token: '--color-background-inverted', props: ['background-color'], when: ['']}]
        : [],
    },
    target: normalizeTargetMeta([{key: 'toast', component: 'Toast', props: ['type'], states: []}, {key: 'button', component: 'Button', props: ['variant'], states: []}]),
    data: {name: 'probe', settings: [{source: 'property', thing: 'color', value: '#dddddd', on: 'button'}]},
    res: {
      light: {'--color-background-inverted': '#333333', '--color-background-error-inverted': '#661111', '--color-background-body': '#ffffff', '--color-background-surface': '#ffffff'},
      dark: {'--color-background-inverted': '#dddddd', '--color-background-error-inverted': '#cc5555', '--color-background-body': '#111111', '--color-background-surface': '#181818'},
    },
    base: {light: {}, dark: {}},
    autoMediaPart: target => target === 'toast',
    autoMediaSide: () => 'dark',
    describe: x => `color ${x.value} on ${x.on}`,
  };
  const rows = leakedButtonProblems(scope);
  assert.equal(rows.length >= 1, true, 'a leaked-button problem');
  assert.match(rows[0].text, /^your button color \(color #dddddd on button\) also paints the close button in toast/);
  assert.match(rows[0].text, /an icon needs 3:1/);
  if (rows[0].fix) {
    assert.match(rows[0].fix, /^syntrofic theme editor set probe color '#[0-9a-f]{6}' --on button --mode light$/);
  }
});

test('before/after filtering reports only newly caused problems and keeps check notes out of newProblems', () => {
  const css = '.astryx-card{background-color:var(--color-background-card)}' +
    '.astryx-button{color:var(--color-on-accent);background-color:var(--color-accent)}';
  const html = '<div class="astryx-card"><button class="astryx-button">Save</button></div>';
  const census = extractVueCensus({html, css, targetNames: ['card', 'button']});
  const base = {
    light: {'--color-on-accent': '#ffffff', '--color-accent': '#333333', '--color-background-card': '#ffffff', '--color-background-body': '#ffffff'},
  };
  // Before the edit the accent is already too light: the same problem exists.
  const beforeTokens = {...base.light, '--color-accent': '#eeeeee'};
  const afterTokens = {...base.light, '--color-accent': '#f2f2f2'};
  const beforeSettings = [{source: 'token', thing: '--color-accent', value: '#eeeeee'}];
  const afterSettings = [{source: 'token', thing: '--color-accent', value: '#f2f2f2'}];
  const result = analyze(census, {light: afterTokens}, base, {
    settings: afterSettings,
    beforeSettings,
    beforeResolved: {light: beforeTokens},
  });
  // The problem exists in both runs — the key names it whatever its ratio —
  // so the ratio-only move is no new problem.
  assert.equal(result.colorProblems.length, 1);
  assert.equal(result.newColorProblems.length, 0);
  assert.equal(typeof result.problemKeys[0], 'string');

  // A problem absent before is newly caused.
  const introduced = analyze(census, {light: afterTokens}, base, {
    settings: afterSettings,
    beforeSettings: [],
    beforeResolved: base,
  });
  assert.equal(introduced.colorProblems.length, 1);
  assert.equal(introduced.newColorProblems.length, 1);

  // Without before inputs the new list is the full list.
  const plain = analyze(census, {light: afterTokens}, base, {settings: afterSettings});
  assert.equal(plain.newColorProblems.length, plain.colorProblems.length);

  // A scoped setting the editor cannot measure is a check note upstream:
  // it stays visible in the full list here, but it is never a newProblem,
  // even on a first build with no before state.
  const notedSettings = [
    ...afterSettings,
    {source: 'property', thing: 'color', value: 'var(--missing-hover-color)', on: 'button', state: 'hover'},
  ];
  const noted = analyze(census, {light: afterTokens}, base, {settings: notedSettings});
  assert.equal(noted.colorProblems.some(({problem}) => problem.startsWith('not checked: text contrast')), true,
    `a not-checked note among: ${noted.problems.join(' | ')}`);
  assert.equal(noted.newColorProblems.some(({problem}) => problem.startsWith('not checked')), false);
  assert.equal(noted.newColorProblems.length, noted.colorProblems.filter(({problem}) => !problem.startsWith('not checked')).length);
});

test('base component state resolution reads nested when/state blocks and pseudo selectors', async () => {
  const {baseComponentValue} = await import('../theme-editor-contrast-tables.mjs');
  const components = {
    item: {
      base: {color: '#111111'},
      selected: {color: '#222222', ':hover': {color: '#333333'}},
      'variant:nav': {backgroundColor: '#444444'},
    },
  };
  // Declared states key the block directly (selected is a runtime state).
  assert.equal(
    baseComponentValue(components, 'item', 'color', {state: 'selected', states: ['selected'], stateValues: {selected: 'selected'}}),
    '#222222',
  );
  // A pseudo state nested inside the state block.
  assert.equal(
    baseComponentValue(components, 'item', 'color', {state: 'selected+hover', states: ['selected'], stateValues: {selected: 'selected'}}),
    '#333333',
  );
  // No base fallback for a when the base does not paint: null, not the base block.
  assert.equal(baseComponentValue(components, 'item', 'color', {when: 'variant:other'}), null);
  assert.equal(baseComponentValue(components, 'item', 'backgroundColor', {when: 'variant:nav'}), '#444444');
  // State values spell the census value into the key (toggle-button isPressed:true).
  const toggle = {toggle: {'isPressed:true': {backgroundColor: '#555555'}}};
  assert.equal(
    baseComponentValue(toggle, 'toggle', 'backgroundColor', {state: 'isPressed', states: ['isPressed'], stateValues: {isPressed: 'true'}}),
    '#555555',
  );
});

test('familyRampNeutral grows grays from the theme secondary text and honors a neutral dial', async () => {
  const {familyRampNeutral} = await import('../theme-editor-contrast.mjs');
  // Without palette tools the ramp is null — the shade-search fallback applies.
  assert.equal(familyRampNeutral({settings: [], base: {light: {}, dark: {}}, tools: null}), null);
  const tools = {
    generateTonalPalette(input) {
      assert.equal(input.families[0].kind, 'neutral');
      return {palette: {neutral: {light: {50: '#f0f0f0'}, dark: {50: '#111111'}}}};
    },
    grownGrays(seed, mode) {
      assert.equal(seed, '#6b7280');
      return mode === 'light' ? {50: '#eeeeee'} : {50: '#121212'};
    },
  };
  // Grown path: theme setting wins; the base fills the other mode.
  const ramp = familyRampNeutral({
    settings: [{source: 'token', thing: '--color-text-secondary', value: '#6b7280'}],
    base: {light: {}, dark: {}},
    tools,
  });
  assert.deepEqual(ramp, {light: {50: '#eeeeee'}, dark: {50: '#121212'}});
  // Dial path: the palette's own neutral family.
  const dialed = familyRampNeutral({
    settings: [{source: 'dial', thing: 'neutral', value: '#6b7280'}],
    base: {light: {}, dark: {}},
    tools,
  });
  assert.deepEqual(dialed, {light: {50: '#f0f0f0'}, dark: {50: '#111111'}});
});

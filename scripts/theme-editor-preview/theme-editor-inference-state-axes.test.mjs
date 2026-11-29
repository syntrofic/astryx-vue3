import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {compileEditorSettings} from '../theme-editor-settings.mjs';

// These expectations come from a fixed Astryx 0.7.17 census-backed oracle
// probe: partStates/settableStates plus checkSetting opacity probes for the
// 21 direct parts not covered by theme-editor-oracle-states.test.mjs. The
// probe compared every single, pair and triple state combination (1293 cases)
// after implementation; this file pins representative write shapes and the
// boundary cases that make the census semantics non-intuitive.

function compileRows(rows) {
  return compileEditorSettings({
    slug: 'inferstates',
    binding: 'inferstatesTheme',
    folder: '/tmp/inferstates',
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

function compileProblem(row) {
  try {
    compileRows([row]);
  } catch (error) {
    return error.message;
  }
  return null;
}

function compiledComponents(row) {
  const source = [...compileRows([row]).files.values()][0];
  const body = source.slice(
    source.indexOf('defineTheme(') + 'defineTheme('.length,
    source.indexOf(');\nexport const colorModes'),
  );
  return JSON.parse(JSON.stringify(vm.runInNewContext(`(${body})`).components));
}

const paint = (on, state, value = '0.5') => ({
  source: 'property', on, state, thing: 'opacity', value,
});

test('census state axes write reflected calendar, disclosure, step, toolbar and nav keys', () => {
  assert.deepEqual(compiledComponents(paint('calendar-range', 'start'))['calendar-range'], {
    start: {opacity: '0.5'},
  });
  assert.deepEqual(compiledComponents(paint('collapsible', 'divided')).collapsible, {
    divided: {opacity: '0.5'},
  });
  assert.deepEqual(compiledComponents(paint('collapsible-content', 'open'))['collapsible-content'], {
    open: {opacity: '0.5'},
  });
  assert.deepEqual(compiledComponents(paint('step', 'selected')).step, {
    selected: {opacity: '0.5'},
  });
  assert.deepEqual(compiledComponents(paint('toolbar', 'size')).toolbar, {
    size: {opacity: '0.5'},
  });
  assert.deepEqual(compiledComponents(paint('top-nav', 'mode'))['top-nav'], {
    mode: {opacity: '0.5'},
  });
  assert.deepEqual(compiledComponents(paint('selector-indicator-icon', 'state'))['selector-indicator-icon'], {
    state: {opacity: '0.5'},
  });
});

test('census marked pieces do not combine unless one Core condition paints them together', () => {
  assert.match(
    compileProblem(paint('calendar-range', 'start+end')),
    /Core never paints calendar-range start and end at once/,
  );
  assert.match(
    compileProblem(paint('collapsible', 'divided+hover')),
    /Core never paints collapsible divided and hover at once/,
  );
  assert.match(
    compileProblem(paint('step', 'selected+hover')),
    /Core never paints step selected and hover at once/,
  );
  assert.match(
    compileProblem(paint('toolbar', 'size+focus-within')),
    /Core never paints toolbar size and focus-within at once/,
  );
  assert.match(
    compileProblem(paint('top-nav', 'mode+hover')),
    /Core never paints top-nav mode and hover at once/,
  );
  assert.match(
    compileProblem(paint('date-input-toggle-icon', 'state+hover')),
    /Core never paints date-input-toggle-icon state and hover at once/,
  );
});

test('token and outline interaction compounds bypass bare-state no-effect verdicts exactly as oracle does', () => {
  assert.match(
    compileProblem(paint('outline-item', 'disabled')),
    /outline-item is never marked disabled/,
  );
  const outline = compiledComponents(paint('outline-item', 'disabled+hover'))['outline-item'];
  assert.deepEqual(outline, {
    base: {
      ':hover:is(:disabled,[aria-disabled="true"])': {opacity: '0.5'},
    },
  });

  const activeOutline = compiledComponents(paint('outline-item', 'active+focus'))['outline-item'];
  assert.deepEqual(activeOutline, {
    active: {
      ':focus': {opacity: '0.5'},
    },
  });

  const token = compiledComponents(paint('token', 'disabled+hover+focus')).token;
  assert.deepEqual(token, {
    disabled: {
      ':hover:focus': {opacity: '0.5'},
    },
  });
});

test('tree-list chevron keeps its census-only state+disabled co-occurrence and interaction compounds', () => {
  assert.match(
    compileProblem(paint('tree-list-chevron', 'disabled')),
    /tree-list-chevron is never marked disabled/,
  );
  assert.match(
    compileProblem(paint('tree-list-chevron', 'focus')),
    /tree-list-chevron never takes focus itself/,
  );

  // Both bare disabled and bare focus are no-effect singles, but the fixed
  // compound path accepts them when the census co-paints the marked pieces.
  assert.deepEqual(compiledComponents(paint('tree-list-chevron', 'state+disabled+hover'))['tree-list-chevron'], {
    state: {
      ':hover:is(:disabled,[aria-disabled="true"])': {opacity: '0.5'},
    },
  });
  assert.deepEqual(compiledComponents(paint('tree-list-chevron', 'state+focus'))['tree-list-chevron'], {
    state: {
      ':focus': {opacity: '0.5'},
    },
  });
});

test('census single-state refusals use the fixed no-effect families', () => {
  assert.match(
    compileProblem(paint('calendar-range', 'focus-visible')),
    /calendar-range never takes focus itself/,
  );
  assert.match(
    compileProblem(paint('calendar-range', 'focus-within')),
    /nothing inside calendar-range takes focus/,
  );
  assert.match(
    compileProblem(paint('calendar-range-preview', 'active')),
    /calendar-range-preview has no styles of its own/,
  );
  assert.match(
    compileProblem(paint('slider-control', 'active')),
    /Core never styles slider-control while it is pressed/,
  );
  assert.match(
    compileProblem(paint('top-nav-mega-menu-item', 'disabled')),
    /top-nav-mega-menu-item has no styles of its own/,
  );
  assert.match(
    compileProblem(paint('toolbar', 'disabled')),
    /toolbar is never marked disabled/,
  );
});

test('oracle four-plus-state powerset boundaries keep maximal write shapes and paintedTogether refusals', () => {
  const inputRow = {
    source: 'property', on: 'text-input', state: 'readonly+hover+active+focus-within',
    thing: 'background-color', value: 'rgb(4 5 6)',
  };
  assert.deepEqual(compiledComponents(inputRow)['text-input'], {
    readonly: {
      ':hover:active:focus-within': {backgroundColor: 'rgb(4 5 6)'},
    },
  });
  assert.match(
    compileProblem({
      source: 'property', on: 'text-input', state: 'disabled+readonly+hover+active+focus+focus-visible+focus-within',
      thing: 'background-color', value: 'rgb(4 5 6)',
    }),
    /Core never paints text-input disabled and readonly and hover and active and focus and focus-visible and focus-within at once/,
  );

  const sliderRow = {
    source: 'property', on: 'slider-thumb', state: 'disabled+hover+active+focus+focus-visible+focus-within',
    thing: 'background-color', value: 'rgb(4 5 6)',
  };
  assert.deepEqual(compiledComponents(sliderRow)['slider-thumb'], {
    disabled: {
      ':hover:active:focus:focus-visible:focus-within': {backgroundColor: 'rgb(4 5 6)'},
    },
  });
  assert.match(
    compileProblem(paint('switch-thumb', 'checked+hover+focus-within+disabled')),
    /Core never paints switch-thumb checked and hover and focus-within and disabled at once/,
  );
});

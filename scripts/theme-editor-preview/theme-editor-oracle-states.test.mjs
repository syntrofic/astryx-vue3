import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {compileEditorSettings} from '../theme-editor-settings.mjs';

function compileRows(rows) {
  return compileEditorSettings({
    slug: 'oraclestates',
    binding: 'oraclestatesTheme',
    folder: '/tmp/oraclestates',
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
  // vm objects are cross-realm; JSON cloning gives them this realm's Object
  // prototype so assert.deepEqual compares structure rather than identity.
  return JSON.parse(JSON.stringify(vm.runInNewContext(`(${body})`).components));
}

const paint = (on, state, thing = 'background-color') => ({
  source: 'property', on, state, thing, value: thing === 'color' ? 'rgb(1 2 3)' : 'rgb(4 5 6)',
});

test('oracle input state axes write reflected keys and chained pseudos in fixed order', () => {
  const components = compiledComponents(paint('text-input', 'focus-within+hover+readonly'));
  assert.deepEqual(components['text-input'], {
    readonly: {
      ':hover:focus-within': {backgroundColor: 'rgb(4 5 6)'},
    },
  });

  assert.match(
    compileProblem(paint('text-input', 'disabled+readonly')),
    /Core never paints text-input disabled and readonly at once/,
  );
  assert.match(
    compileProblem(paint('text-input', 'focus')),
    /text-input shows focus on its box, around the field itself, so focus never applies there; focus-within does/,
  );
  assert.match(
    compileProblem(paint('selector', 'disabled+expanded')),
    /Core never paints selector disabled and expanded at once/,
  );
  assert.match(
    compileProblem(paint('complex-selector', 'hover+focus-within')),
    /Core never paints complex-selector hover and focus-within at once/,
  );
});

test('inputs group states use group-union validation and member-specific write shapes', () => {
  // No single input paints disabled+readonly together, but the fixed group
  // rule only requires each piece to occur somewhere in the inputs group.
  const components = compiledComponents(paint('inputs', 'disabled+readonly'));
  assert.deepEqual(components['text-input'], {
    'disabled+readonly': {backgroundColor: 'rgb(4 5 6)'},
  });
  assert.deepEqual(components['date-input'], {
    disabled: {
      ':readonly': {backgroundColor: 'rgb(4 5 6)'},
    },
  });
  assert.equal(components['date-time-input'], undefined);
  assert.deepEqual(components['date-time-input-date-segment'], {
    base: {
      ':is(:disabled,[aria-disabled="true"],:has(:is(input,button,select,textarea):is(:disabled,[aria-disabled="true"]))):readonly': {
        backgroundColor: 'rgb(4 5 6)',
      },
    },
  });

  assert.match(
    compileProblem(paint('inputs', 'focus')),
    /inputs shows focus on its box, around the field itself, so focus never applies there; focus-within does/,
  );
  assert.match(
    compileProblem(paint('inputs', 'readonly+bogus')),
    /"readonly\+bogus" is not a state of any member of the inputs group/,
  );
});

test('input member state rows auto-spread unless only, with origin-part canonicalization', () => {
  const spread = compiledComponents(paint('text-input', 'hover+readonly'));
  assert.deepEqual(spread['text-input'], {
    readonly: {
      ':hover': {backgroundColor: 'rgb(4 5 6)'},
    },
  });
  assert.deepEqual(spread['date-input'], {
    base: {
      ':readonly:hover': {backgroundColor: 'rgb(4 5 6)'},
    },
  });
  assert.ok(spread['text-area'] && spread['complex-selector'] && spread.tokenizer);
  assert.equal(spread.selector, undefined);
  assert.equal(spread['multi-selector'], undefined);

  const only = compiledComponents({...paint('text-input', 'hover+readonly'), only: true});
  assert.deepEqual(Object.keys(only), ['text-input']);
});

test('checks group compounds bypass single-state no-effect rules exactly as oracle does', () => {
  assert.match(
    compileProblem(paint('checks', 'hover')),
    /checkbox-indicator, radio-indicator are drawn under an invisible input/,
  );
  const components = compiledComponents(paint('checks', 'hover+checked'));
  for (const target of ['checkbox-indicator', 'radio-indicator']) {
    assert.deepEqual(components[target], {
      checked: {
        ':hover': {backgroundColor: 'rgb(4 5 6)'},
      },
    });
  }

  const both = compiledComponents({...paint('checkbox-indicator', 'checked+disabled'), only: true});
  assert.deepEqual(both['checkbox-indicator'], {
    'checked+disabled': {backgroundColor: 'rgb(4 5 6)'},
  });
  assert.match(
    compileProblem(paint('dropdown-menu-radio', 'checked+disabled')),
    /Core never paints dropdown-menu-radio checked and disabled at once/,
  );
});

test('option and table state axes preserve oracle marked-piece boundaries', () => {
  const option = compiledComponents(paint('selector-option-row', 'selected+disabled'));
  assert.deepEqual(option['selector-option-row'], {
    'selected+disabled': {backgroundColor: 'rgb(4 5 6)'},
  });
  assert.match(
    compileProblem(paint('selector-option-row', 'highlighted+selected')),
    /Core never paints selector-option-row highlighted and selected at once/,
  );

  const row = compiledComponents(paint('table-row', 'striped+hover'));
  assert.deepEqual(row['table-row'], {
    striped: {
      ':hover': {backgroundColor: 'rgb(4 5 6)'},
    },
  });
  assert.match(
    compileProblem(paint('table-row', 'selected+hover')),
    /Core never paints table-row selected and hover at once/,
  );
});

test('navigation and control axes cover keyed ARIA collisions and interaction-only compounds', () => {
  const tab = compiledComponents(paint('tab', 'disabled+selected', 'color'));
  assert.deepEqual(tab.tab, {
    selected: {
      ':is(:disabled,[aria-disabled="true"])': {color: 'rgb(1 2 3)'},
    },
  });

  const pagination = compiledComponents(paint('pagination-item', 'expanded+first+hover'));
  assert.deepEqual(pagination['pagination-item'], {
    first: {
      ':hover:is([aria-expanded="true"])': {backgroundColor: 'rgb(4 5 6)'},
    },
  });
  assert.match(
    compileProblem(paint('pagination-item', 'disabled+first')),
    /Core never paints pagination-item first and disabled at once/,
  );

  // PaginationDot's active is a reflected current-page state, not the
  // pressed-pseudo state, so it is written as a key even beside hover.
  const dot = compiledComponents(paint('pagination-dot', 'active+hover'));
  assert.deepEqual(dot['pagination-dot'], {
    active: {
      ':hover': {backgroundColor: 'rgb(4 5 6)'},
    },
  });

  assert.match(
    compileProblem(paint('banner-close', 'disabled')),
    /banner-close is never marked disabled/,
  );
  assert.match(
    compileProblem(paint('banner-close', 'disabled+expanded')),
    /Core never paints banner-close disabled and expanded at once/,
  );

  assert.match(
    compileProblem(paint('slider-thumb', 'focus')),
    /slider-thumb never takes focus itself/,
  );
  const slider = compiledComponents(paint('slider-thumb', 'active+focus+focus-visible'));
  assert.deepEqual(slider['slider-thumb'], {
    base: {
      ':active:focus:focus-visible': {backgroundColor: 'rgb(4 5 6)'},
    },
  });

  const trigger = compiledComponents(paint('collapsible-trigger', 'disabled+open+hover'));
  assert.deepEqual(trigger['collapsible-trigger'], {
    'open+disabled': {
      ':hover': {backgroundColor: 'rgb(4 5 6)'},
    },
  });
});

test('containers and menus accept oracle group compounds while rejecting inactive singles', () => {
  assert.match(
    compileProblem(paint('containers', 'active')),
    /Core never styles containers while it is pressed/,
  );
  const containers = compiledComponents(paint('containers', 'active+hover'));
  for (const target of ['card', 'dialog', 'drawer', 'popover', 'hover-card', 'bottom-sheet', 'selectable-card', 'clickable-card']) {
    assert.deepEqual(containers[target], {
      base: {
        ':active:hover': {backgroundColor: 'rgb(4 5 6)'},
      },
    });
  }

  assert.match(
    compileProblem(paint('menus', 'active')),
    /Core never styles menus while it is pressed/,
  );
  const menus = compiledComponents(paint('menus', 'focus-visible+disabled'));
  for (const target of ['dropdown-menu', 'context-menu']) {
    assert.deepEqual(menus[target], {
      base: {
        ':focus-visible:is(:disabled,[aria-disabled="true"])': {backgroundColor: 'rgb(4 5 6)'},
      },
    });
  }
  for (const target of ['selector-popup', 'multi-selector-popup', 'typeahead-dropdown']) {
    assert.deepEqual(menus[target], {
      base: {
        ':focus-visible:is(:disabled,[aria-disabled="true"],:has(:is(input,button,select,textarea):is(:disabled,[aria-disabled="true"])))': {
          backgroundColor: 'rgb(4 5 6)',
        },
      },
    });
  }
  assert.match(
    compileProblem(paint('menus', 'expanded')),
    /"expanded" is not a state of any member of the menus group/,
  );
});

test('oracle check-only state reachability and no-effect property edges use exact member wording', () => {
  const row = (on, state, thing, value, extra = {}) => ({
    source: 'property', on, state, thing, value, ...extra,
  });

  assert.match(
    compileProblem(row('radio-indicator', 'hover', 'opacity', '0.5')),
    /checkbox-indicator, radio-indicator are drawn under an invisible input[\s\S]*inside checkbox-input, item, where hover lands/,
  );
  assert.match(
    compileProblem(row('radio-indicator', 'hover', 'opacity', '0.5', {only: true})),
    /radio-indicator is drawn under an invisible input[\s\S]*inside item, where hover lands/,
  );
  // Border radius and rest background-color are the two check-indicator
  // properties Core does not draw alike, so even a row without only reaches
  // just the named member in the fixed partsOf() reading.
  assert.match(
    compileProblem(row('checkbox-indicator', 'hover', 'border-radius', '2px')),
    /checkbox-indicator is drawn under an invisible input[\s\S]*inside checkbox-input, where hover lands/,
  );
  assert.match(
    compileProblem(row('radio-indicator', 'hover', 'background-color', 'rgb(4 5 6)')),
    /radio-indicator is drawn under an invisible input[\s\S]*inside item, where hover lands/,
  );

  assert.match(
    compileProblem(row('checkbox-indicator', undefined, 'outline-offset', '1px')),
    /checkbox-indicator draws no outline \(Core sets its outline to none\), so outline-offset never shows there/,
  );
  assert.match(
    compileProblem(row('radio-indicator', undefined, 'outline-color', 'rgb(4 5 6)', {only: true})),
    /Core paints radio-indicator's outline-color as an inline style from --focus-outline-color, which no theme rule can replace; set --focus-outline-color on radio-indicator instead/,
  );
  assert.match(
    compileProblem(row('date-time-input', undefined, 'border-width', '2px', {only: true})),
    /date-time-input draws no border of its own; its edges are the borders of date-time-input-date-segment and date-time-input-time-segment, so set border-width on those parts/,
  );
});

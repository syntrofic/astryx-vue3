import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {compileEditorSettings} from '../theme-editor-settings.mjs';

// Fixed-oracle 0.7.17 probes for explicit input/container/check group scope.
// They pin the two compile-side behaviors implemented here: group token
// acceptance follows whether family members read the token in the requested
// scope, and checks are not spacing-dial targets merely because they are an
// AUTO_SPREAD family.

function compileRows(rows) {
  return compileEditorSettings({
    slug: 'infergroups',
    binding: 'infergroupsTheme',
    folder: '/tmp/infergroups',
    settings: {like: 'none', mode: 'both', settings: rows},
    needsSource: false,
    tokenDefaults: {'--spacing-2': ''},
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

test('explicit inputs accepts scoped spacing tokens read by family members', () => {
  const row = {source: 'token', thing: '--spacing-2', value: '5px', on: 'inputs', when: 'status:error'};
  assert.equal(compileProblem(row), null);
  const components = compiledComponents(row);
  for (const part of [
    'text-input', 'text-area', 'number-input', 'date-input', 'time-input',
    'date-time-input', 'date-range-input', 'selector', 'multi-selector',
    'complex-selector', 'typeahead', 'tokenizer',
  ]) {
    assert.deepEqual(components[part], {'status:error': {'--spacing-2': '5px'}});
  }
});

test('explicit inputs accepts overlapping size and status scopes for spacing tokens', () => {
  const row = {
    source: 'token', thing: '--spacing-2', value: '5px', on: 'inputs', when: 'size:sm+status:error',
  };
  assert.equal(compileProblem(row), null);
  assert.equal(compiledComponents(row)['text-input']['size:sm+status:error']['--spacing-2'], '5px');
});

test('checks are refused as spacing-dial targets even in a visual scope', () => {
  for (const on of ['checks', 'checkbox-indicator']) {
    assert.match(
      compileProblem({source: 'dial', thing: 'spacing', value: 'tight', on, ...(on === 'checks' ? {when: 'size:sm'} : {})}),
      /reads no spacing or control size/,
    );
  }
});

test('group state spelling preserves oracle piece order and duplicates while rejecting noncanonical words', () => {
  const containers = compiledComponents({
    source: 'property', thing: 'background-color', value: '#fff', on: 'containers', state: 'hover+hover',
  });
  assert.deepEqual(containers.card, {
    base: {':hover:hover': {backgroundColor: '#fff'}},
  });
  const focus = compiledComponents({
    source: 'property', thing: 'background-color', value: '#fff', on: 'containers', state: 'focus_visible',
  });
  assert.deepEqual(focus.card, {
    base: {':focus-visible': {backgroundColor: '#fff'}},
  });
  const inputs = compiledComponents({
    source: 'property', thing: 'background-color', value: '#fff', on: 'inputs', state: 'READONLY+disabled',
  });
  assert.deepEqual(inputs['text-input'], {
    'readonly+disabled': {backgroundColor: '#fff'},
  });
  assert.match(
    compileProblem({source: 'property', thing: 'background-color', value: '#fff', on: 'inputs', state: 'read-only+disabled'}),
    /"read-only\+disabled" is not a state of any member of the inputs group/,
  );
});

test('checks corners validate once at the row origin and write member-specific state slots', () => {
  const corners = compiledComponents({source: 'dial', thing: 'corners', value: 'round', on: 'checks', state: 'hover+checked'});
  assert.deepEqual(corners, {
    'checkbox-indicator': {
      checked: {
        ':hover': {borderRadius: '10px'},
      },
    },
  });
  assert.match(
    compileProblem({source: 'dial', thing: 'corners', value: 'round', on: 'checks', state: 'hover'}),
    /checkbox-indicator, radio-indicator are drawn under an invisible input/,
  );
  assert.match(
    compileProblem({source: 'dial', thing: 'corners', value: 'round', on: 'radio-indicator', state: 'checked+hover'}),
    /Core never paints radio-indicator checked and hover at once/,
  );
});

test('check paint AUTO_SPREAD validates radio-indicator compounds on the radio origin', () => {
  assert.match(
    compileProblem({source: 'property', thing: 'opacity', value: '0.5', on: 'radio-indicator', state: 'checked+disabled+hover'}),
    /Core never paints radio-indicator checked and disabled and hover at once/,
  );
});

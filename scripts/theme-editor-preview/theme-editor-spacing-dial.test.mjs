import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canonicalVisualWhen,
  controlSizeCorrections,
  sizeCorrectionScopes,
  sizePx,
  spacingDial,
} from '../theme-editor-spacing-dial.mjs';

const baseSizes = {
  '--size-element-sm': '28px',
  '--size-element-md': '32px',
  '--size-element-lg': '36px',
};
const explicit = entries => new Map(Object.entries(entries).map(([token, light]) => [token, {light}]));

test('spacing size reader follows variables, clamp/min/max and absolute units like the fixed oracle', () => {
  const vars = {'--spacing-1': '0.5rem', '--spacing-2': '1rem'};
  assert.equal(sizePx('var(--spacing-1)', vars), 8);
  assert.equal(sizePx('var(--missing, 2rem)', vars), 32);
  assert.equal(sizePx('clamp(10px, 2rem, 24px)'), 24);
  assert.equal(sizePx('min(2rem, 40px)'), 32);
  assert.equal(sizePx('max(2rem, 40px)'), 40);
  assert.equal(sizePx('calc(1rem + 4px)'), 20);
  assert.equal(sizePx('12pt'), 16);
  assert.equal(sizePx('1in'), 96);
});

test('size correction scopes canonicalize overlapping visual conditions, expand groups and skip states', () => {
  const rows = [
    {source: 'token', thing: '--size-element-sm', value: '25px', on: 'inputs', when: 'status:error+size:sm'},
    {source: 'token', thing: '--size-element-sm', value: '26px', on: 'inputs', when: 'size:sm+status:error'},
    {source: 'token', thing: '--size-element-md', value: '32px', on: 'inputs', when: 'size:sm', state: 'hover'},
    {source: 'token', thing: '--size-element-lg', value: '40px', on: 'inputs'},
  ];
  const scopes = sizeCorrectionScopes(rows, on => on === 'inputs' ? ['text-input', 'selector'] : [on]);
  assert.equal(scopes.size, 2);
  for (const part of ['text-input', 'selector']) {
    assert.deepEqual(scopes.get(`${part}\0size:sm+status:error`), {
      part,
      when: 'size:sm+status:error',
      exact: {'--size-element-sm': '26px'},
    });
  }
  assert.equal(canonicalVisualWhen('variant:primary+size:sm'), 'size:sm+variant:primary');
});

test('scoped control corrections use exact anchors but never generated sibling corrections', () => {
  // Fixed-oracle probe: spacious text-input anchors sm=25px/lg=38px in the
  // resting scope make md 33px; a size:sm sm=30px anchor gives the same md
  // correction, while the generated md itself is not a new anchor.
  const result = controlSizeCorrections(
    1.25,
    baseSizes,
    explicit({}),
    {'--size-element-sm': '30px', '--size-element-lg': '38px'},
    {},
    ' on text-input when size:sm',
  );
  assert.deepEqual(result.sizes, {'--size-element-md': '33px'});
  assert.deepEqual(result.notes, []);
});

test('scoped control corrections report the oracle no-room note with part and scope', () => {
  const result = controlSizeCorrections(
    1.25,
    baseSizes,
    explicit({}),
    {'--size-element-sm': '30px', '--size-element-lg': '30px'},
    {},
    ' on text-input when size:sm',
  );
  assert.deepEqual(result.sizes, {'--size-element-md': '30px'});
  assert.deepEqual(result.notes, [
    '--size-element-md on text-input when size:sm has no room between the exact sizes kept around it, so it takes the size of the one below it',
  ]);
});

test('spacing dial keeps exact whole-theme spacing anchors and reports squeezed steps', () => {
  const result = spacingDial(
    1.25,
    {'--spacing-0': '0rem', '--spacing-1': '0.25rem', '--spacing-2': '0.5rem', '--spacing-3': '0.75rem', '--spacing-4': '1rem'},
    explicit({'--spacing-1': '20px', '--spacing-4': '2px'}),
  );
  assert.equal(result.tokens['--spacing-1'], undefined);
  assert.equal(result.tokens['--spacing-4'], undefined);
  assert(result.notes.some(note => note.startsWith('--spacing-2 has no room between the exact spacing steps kept around it')));
  assert(result.notes.some(note => note.startsWith('--spacing-3 has no room between the exact spacing steps kept around it')));
});

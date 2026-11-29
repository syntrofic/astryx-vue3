import assert from 'node:assert/strict';
import test from 'node:test';
import {componentCornerValue, cornerRadiusAt, cornersDial, cornersPlain} from '../theme-editor-corners-dial.mjs';

const base = {
  '--radius-element': '8px',
  '--radius-inner': '4px',
  '--radius-container': '12px',
  '--radius-page': '28px',
};

test('corners dial canonicalizes fixed-editor CSS number forms and derives oracle radii', () => {
  assert.equal(cornersPlain('1rem'), '16px');
  assert.equal(cornersPlain('.5px'), '0.5px');
  assert.equal(cornersPlain('1e2px'), '100px');
  assert.equal(cornersPlain('16PX'), '16px');
  assert.equal(cornersPlain('Pill'), 'pill');
  assert.equal(cornersPlain('1000px'), 'pill');
  assert.equal(cornersPlain('-1px'), null);
  assert.equal(cornersPlain('calc(1px)'), null);
  assert.equal(cornersPlain('1em'), null);

  assert.deepEqual(cornersDial('1rem', base), {
    '--radius-element': '16px',
    '--radius-inner': '8px',
    '--radius-container': '24px',
    '--radius-page': '56px',
    '--radius-chat': 'var(--radius-container)',
  });
  assert.deepEqual(cornersDial('.5px', base), {
    '--radius-element': '0.5px',
    '--radius-inner': '0px',
    '--radius-container': '1px',
    '--radius-page': '2px',
    '--radius-chat': 'var(--radius-container)',
  });
  assert.deepEqual(cornersDial('1e2px', base), {
    '--radius-element': '100px',
    '--radius-inner': '8px',
    '--radius-container': '36px',
    '--radius-page': '84px',
    '--radius-chat': 'var(--radius-container)',
  });
  assert.deepEqual(cornersDial('Pill', base), {
    '--radius-element': '9999px',
    '--radius-inner': '8px',
    '--radius-container': '36px',
    '--radius-page': '84px',
    '--radius-chat': 'var(--radius-container)',
  });
});

test('corners dial keeps base-theme radius proportions at named rungs', () => {
  const custom = {
    '--radius-element': '8px',
    '--radius-inner': '6px',
    '--radius-container': '20px',
    '--radius-page': '40px',
  };
  assert.deepEqual(cornersDial('small', custom), {
    '--radius-element': '8px',
    '--radius-inner': '6px',
    '--radius-container': '20px',
    '--radius-page': '40px',
    '--radius-chat': 'var(--radius-container)',
  });
  assert.equal(cornerRadiusAt(custom, 'round', '--radius-container'), '40px'.replace('px', '') * 1);
});

test('component corners use the token ratio for rungs and the exact length for sizes', () => {
  assert.equal(componentCornerValue('1rem', base, '--radius-element'), '16px');
  assert.equal(componentCornerValue('Pill', base, '--radius-element'), '9999px');
  assert.equal(componentCornerValue('0.5px', base, '--radius-element'), '0.5px');
  assert.equal(componentCornerValue('round', base, '--radius-inner'), '8px');
  assert.equal(componentCornerValue('round', base, '--radius-container'), '24px');
  assert.equal(componentCornerValue('bogus', base, '--radius-element'), null);
});

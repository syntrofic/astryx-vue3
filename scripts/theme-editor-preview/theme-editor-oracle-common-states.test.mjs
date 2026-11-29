import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {compileEditorSettings} from '../theme-editor-settings.mjs';

// COMMON_STATES-only direct parts probed against pinned Astryx 0.7.17. The
// oracle comparison covered every nonempty combination of all six states for
// each of the 213 parts in this family (13,419 cases); these tests pin the
// archetypes whose compile behavior differs.

function compileRows(rows) {
  return compileEditorSettings({
    slug: 'commonstates',
    binding: 'commonstatesTheme',
    folder: '/tmp/commonstates',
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

const paint = (on, state) => ({
  source: 'property', on, state, thing: 'opacity', value: '0.5',
});

test('noninteractive COMMON_STATES parts accept only oracle-verified singles and no compounds', () => {
  assert.deepEqual(compiledComponents(paint('badge', 'hover')).badge, {
    base: {':hover': {opacity: '0.5'}},
  });
  assert.deepEqual(compiledComponents(paint('app-shell', 'focus-within'))['app-shell'], {
    base: {':focus-within': {opacity: '0.5'}},
  });
  assert.match(
    compileProblem(paint('badge', 'active')),
    /Core never styles badge while it is pressed, so --state active never applies on it/,
  );
  assert.match(
    compileProblem(paint('badge', 'focus-visible')),
    /badge never takes focus itself \(what takes focus is inside it or beside it\), so --state focus-visible never applies on it/,
  );
  assert.match(
    compileProblem(paint('badge', 'disabled')),
    /badge is never marked disabled \(its component takes no disabled prop, and Core never styles it disabled\), so --state disabled never applies on it/,
  );
  assert.match(
    compileProblem(paint('badge', 'hover+active')),
    /Core never paints badge hover and active at once/,
  );
  assert.match(
    compileProblem(paint('badge', 'hover+active+focus+focus-visible+focus-within+disabled')),
    /Core never paints badge hover and active and focus and focus-visible and focus-within and disabled at once/,
  );
});

test('interactive COMMON_STATES parts paint complete interaction powersets including disabled', () => {
  const state = 'hover+active+focus+focus-visible+focus-within+disabled';
  const selector = ':hover:active:focus:focus-visible:focus-within:is(:disabled,[aria-disabled="true"])';
  for (const part of ['card', 'avatar', 'link']) {
    assert.deepEqual(compiledComponents(paint(part, state))[part], {
      base: {[selector]: {opacity: '0.5'}},
    });
  }
  // The compound path deliberately bypasses these single-state no-effect
  // verdicts, exactly as the fixed editor does.
  assert.match(
    compileProblem(paint('card', 'active')),
    /Core never styles card while it is pressed/,
  );
  assert.match(
    compileProblem(paint('avatar', 'disabled')),
    /avatar is never marked disabled/,
  );
});

test('wrapped-control and empty-content COMMON_STATES parts keep their exact oracle selectors and refusals', () => {
  assert.deepEqual(compiledComponents(paint('checkbox-label', 'disabled'))['checkbox-label'], {
    base: {
      ':is(:disabled,[aria-disabled="true"],:has(:is(input,button,select,textarea):is(:disabled,[aria-disabled="true"])))': {
        opacity: '0.5',
      },
    },
  });
  assert.match(
    compileProblem(paint('alert-dialog', 'focus-within')),
    /nothing inside alert-dialog takes focus \(what takes focus sits beside it\), so --state focus-within never applies on it/,
  );
  assert.match(
    compileProblem(paint('input-status-icon', 'hover')),
    /input-status-icon is drawn under an invisible input that takes the pointer and the focus, so --state hover on it would never apply; the input is inside file-input, where hover lands/,
  );
  assert.match(
    compileProblem(paint('avatar-status-dot', 'disabled')),
    /avatar-status-dot has no styles of its own \(its looks come from the parts inside it\), so --state disabled never applies on it/,
  );
});

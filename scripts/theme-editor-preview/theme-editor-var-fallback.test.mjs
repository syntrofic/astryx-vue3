// Oracle-exact diagnostics for a token or property value that is one
// var() with an optional fallback (Astryx 0.7.17 checkTypedValue and
// tokenKindMismatch): a design token of another kind is refused even
// with a valid fallback, and the fallback is recursively checked as a
// value of the token's kind. Every expected string here was captured
// verbatim from the fixed Astryx 0.7.17 CLI running against controlled
// probe themes (the settings-file refusal wrapper is the caller's; the
// inner message is what these validators return).
import assert from 'node:assert/strict';
import test from 'node:test';
import {editorColorValueProblem} from '../theme-editor-css-color.mjs';
import {editorTokenType, editorValueProblem} from '../theme-editor-value-validation.mjs';

const tokenTypes = {
  '--spacing-4': 'size', '--spacing-8': 'size', '--duration-fast': 'time',
  '--color-accent': 'color', '--font-family-body': 'font', '--shadow-low': 'shadow',
  '--ease-standard': 'easing', '--font-weight-bold': 'number', '--text-body-leading': 'number',
  '--focus-outline-style': 'other', '--focus-outline-offset': 'size',
};

test('a whole var() of another kind is refused even with a valid fallback', () => {
  // Captured verbatim from Astryx 0.7.17 (token surface).
  const oracle = new Map([
    ['var(--duration-fast)', '--spacing-4 is a size; --duration-fast is a time.'],
    ['var(--duration-fast, 4px)', '--spacing-4 is a size; --duration-fast is a time.'],
    ['VAR(--duration-fast)', '--spacing-4 is a size; --duration-fast is a time.'],
    ['var( --duration-fast , 4px )', '--spacing-4 is a size; --duration-fast is a time.'],
    ['var(--ease-standard)', '--spacing-4 is a size; --ease-standard is a easing.'],
    ['var(--shadow-low)', '--spacing-4 is a size; --shadow-low is a shadow.'],
  ]);
  for (const [value, expected] of oracle) {
    assert.equal(editorValueProblem('token', '--spacing-4', value, {tokenTypes}), expected, value);
  }
  assert.equal(editorValueProblem('token', '--duration-fast', 'var(--spacing-4)', {tokenTypes}),
    '--duration-fast is a time; --spacing-4 is a size.');
  assert.equal(editorValueProblem('token', '--font-family-body', 'var(--spacing-4)', {tokenTypes}),
    '--font-family-body is a font; --spacing-4 is a size.');
  assert.equal(editorValueProblem('token', '--shadow-low', 'var(--spacing-4)', {tokenTypes}),
    '--shadow-low is a shadow; --spacing-4 is a size.');
  assert.equal(editorValueProblem('token', '--text-body-leading', 'var(--spacing-4)', {tokenTypes}),
    '--text-body-leading is a number; --spacing-4 is a size.');
  // The same kind passes, with or without a fallback.
  assert.equal(editorValueProblem('token', '--spacing-4', 'var(--spacing-8)', {tokenTypes}), null);
  assert.equal(editorValueProblem('token', '--spacing-4', 'var(--spacing-8, 2%)', {tokenTypes}), null);
});

test('a var() fallback is checked as a value of the token kind itself', () => {
  // Captured verbatim from Astryx 0.7.17: a literal that is no value of
  // the kind is named as written against the rich type description.
  const refused = new Map([
    ['var(--my-x, red)', '--spacing-4 is a size; "red" is not one.'],
    ['var(--my-x, 150ms)', '--spacing-4 is a size; "150ms" is not one.'],
    ['var(--my-x, 4)', '--spacing-4 is a size; "4" is not one. Use "4px".'],
    ['var(--my-x, -4px)', '--spacing-4 is a size; "-4px" is not one.'],
    ['var(--my-x, 4px 8px)', '--spacing-4 is a size; "4px 8px" is not one.'],
  ]);
  for (const [value, expected] of refused) {
    assert.equal(editorValueProblem('token', '--spacing-4', value, {tokenTypes}), expected, value);
  }
  for (const accepted of ['var(--my-x, 4px)', 'var(--my-x, 0)', 'var(--my-x, 50%)', 'var(--my-x, calc(100% - 4px))']) {
    assert.equal(editorValueProblem('token', '--spacing-4', accepted, {tokenTypes}), null, accepted);
  }
  // The rich type description differs per kind.
  assert.equal(editorValueProblem('token', '--duration-fast', 'var(--my-x, 4px)', {tokenTypes}),
    '--duration-fast is a time up to 60s; "4px" is not one.');
  assert.equal(editorValueProblem('token', '--duration-fast', 'var(--my-x, 90s)', {tokenTypes}),
    '--duration-fast is a time up to 60s; "90s" is not one.');
  assert.equal(editorValueProblem('token', '--duration-fast', 'var(--my-x, 200ms)', {tokenTypes}), null);
  assert.equal(editorValueProblem('token', '--font-weight-bold', 'var(--my-x, 4px)', {tokenTypes}),
    '--font-weight-bold is a number; "4px" is not one. Use "4".');
  assert.equal(editorValueProblem('token', '--font-weight-bold', 'var(--my-x, 700)', {tokenTypes}), null);
  // A bare word is a valid font family name, as the browser reads it.
  assert.equal(editorValueProblem('token', '--font-family-body', 'var(--my-x, red)', {tokenTypes}), null);
});

test('an empty fallback and nested var() fallbacks follow the oracle recursion', () => {
  assert.equal(editorValueProblem('token', '--spacing-4', 'var(--my-x,)', {tokenTypes}),
    '--spacing-4 is a size; "var(--my-x,)" has an empty fallback, which leaves it with no value when the variable is unset.');
  assert.equal(editorValueProblem('token', '--spacing-4', 'var(--my-x, var(--duration-fast))', {tokenTypes}),
    '--spacing-4 is a size; --duration-fast is a time.');
  assert.equal(editorValueProblem('token', '--spacing-4', 'var(--my-x, var(--spacing-8))', {tokenTypes}), null);
  assert.equal(editorValueProblem('token', '--spacing-4', 'var(--my-x, var(--my-y, 4px))', {tokenTypes}), null);
});

test('color tokens and color properties name the kind in the oracle shape', () => {
  // Captured verbatim from Astryx 0.7.17.
  assert.equal(editorColorValueProblem('--color-accent', 'var(--spacing-4)', {token: true, tokenTypes}),
    '--color-accent is a color; --spacing-4 is a size.');
  assert.equal(editorColorValueProblem('--color-accent', 'var(--spacing-4, red)', {token: true, tokenTypes}),
    '--color-accent is a color; --spacing-4 is a size.');
  assert.equal(editorColorValueProblem('--color-accent', 'var(--my-x, 4px)', {token: true, tokenTypes}),
    '--color-accent is a color; "4px" is not one.');
  assert.equal(editorColorValueProblem('--color-accent', 'var(--my-x, red)', {token: true, tokenTypes}), null);
  assert.equal(editorColorValueProblem('--color-accent', 'var(--my-x, light-dark(red, blue))', {token: true, tokenTypes}), null);
  assert.equal(editorColorValueProblem('--color-accent', 'var(--my-x,)', {token: true, tokenTypes}),
    '--color-accent is a color; "var(--my-x,)" has an empty fallback, which leaves it with no value when the variable is unset.');
  assert.equal(editorColorValueProblem('--color-accent', 'var(--my-x, var(--spacing-4))', {token: true, tokenTypes}),
    '--color-accent is a color; --spacing-4 is a size.');
  // The property surface carries the period checkOne adds (`${mismatch.message}.`)
  // and skips 'other'. (Re-probed against the pinned CLI: an earlier capture
  // without the period was the authored-source propertyValueProblem shape,
  // not the interactive refusal these validators return.)
  assert.equal(editorColorValueProblem('color', 'var(--spacing-4)', {token: false, tokenTypes}),
    'color takes a color; --spacing-4 is a size, so the browser would drop it.');
  assert.equal(editorColorValueProblem('color', 'var(--focus-outline-style)', {token: false, tokenTypes}), null);
});

test('a part property refuses a var() whose kind its grammar drops', () => {
  // Captured verbatim from Astryx 0.7.17 tokenKindMismatch: the takes
  // wording is 'a length' when the grammar takes lengths but not colors,
  // 'a color' when it takes colors but not lengths (font-family takes
  // the bare word red as a family name), and 'takes no <kind>' for
  // keyword-only properties.
  const oracle = new Map([
    [['width', 'var(--duration-fast)'], 'width takes a length; --duration-fast is a time, so the browser would drop it.'],
    [['overflow', 'var(--duration-fast)'], 'overflow takes no time; --duration-fast is a time, so the browser would drop it.'],
    [['overflow', 'var(--spacing-4)'], 'overflow takes no size; --spacing-4 is a size, so the browser would drop it.'],
    [['font-family', 'var(--spacing-4)'], 'font-family takes a color; --spacing-4 is a size, so the browser would drop it.'],
    [['font-family', 'var(--duration-fast)'], 'font-family takes a color; --duration-fast is a time, so the browser would drop it.'],
    [['box-shadow', 'var(--duration-fast)'], 'box-shadow takes no time; --duration-fast is a time, so the browser would drop it.'],
    [['line-height', 'var(--color-accent)'], 'line-height takes a length; --color-accent is a color, so the browser would drop it.'],
    [['opacity', 'var(--duration-fast)'], 'opacity takes no time; --duration-fast is a time, so the browser would drop it.'],
  ]);
  for (const [[prop, value], expected] of oracle) {
    assert.equal(editorValueProblem('property', prop, value, {tokenTypes}), expected, `${prop}: ${value}`);
  }
  // A fitting kind and an 'other' token pass.
  assert.equal(editorValueProblem('property', 'width', 'var(--spacing-4)', {tokenTypes}), null);
  assert.equal(editorValueProblem('property', 'width', 'var(--focus-outline-style)', {tokenTypes}), null);
  assert.equal(editorValueProblem('property', 'font-family', 'var(--font-family-body)', {tokenTypes}), null);
});

test('token kinds match the fixed typeOf on the focus outline pair', () => {
  // Astryx 0.7.17 typeOf: --focus-outline-offset matches the size
  // pattern; --focus-outline-style matches nothing and stays 'other'.
  assert.equal(editorTokenType('--focus-outline-style'), 'other');
  assert.equal(editorTokenType('--focus-outline-offset'), 'size');
});

test('nth pseudo arguments carry the css-tree parse reason verbatim', async () => {
  // Captured verbatim from css-tree 3.2.1 as the pinned build quotes it
  // (Astryx 0.7.17 build/style-keys.mjs pseudoKeyProblem): the microsyntax
  // of An+B and the empty-member and attribute proofs.
  const {pseudoSelectorProblem} = await import('../theme-editor-source-diagnostics.mjs');
  const oracle = new Map([
    [':nth-child(2x)', 'N is expected'],
    [':nth-child(evenn)', 'N is expected'],
    [':nth-child(oddx)', 'N is expected'],
    [':nth-last-child(2x)', 'N is expected'],
    [':nth-child(2.5)', 'Integer is expected'],
    [':nth-child(2n+)', 'Integer is expected'],
    [':nth-child(n+)', 'Integer is expected'],
    [':nth-child(1e2)', 'Integer is expected'],
    [':nth-child(2n+1.5)', 'Integer is expected'],
    [':nth-child( )', '")" is expected'],
    [':nth-child(2 n)', '")" is expected'],
    [':nth-child(2n+1x)', '")" is expected'],
    [':nth-child(nn)', 'HyphenMinus is expected'],
    [':nth-child(2nn)', 'HyphenMinus is expected'],
    [':nth-child(n1)', 'HyphenMinus is expected'],
    [':nth-child(+-2n)', 'Unexpected input'],
    [':nth-child(+)', 'Unexpected input'],
    [':nth-child(-)', 'Unexpected input'],
    [':nth-child(10%)', 'Unexpected input'],
    [':nth-child(2n++1)', 'Number sign is not allowed'],
    [':nth-child(2n+-1)', 'Number sign is not allowed'],
    [':nth-child(2n of)', 'Selector is expected'],
    [':not(2n)', 'Selector is expected'],
    [':is(2n)', 'Selector is expected'],
    [':where(2n)', 'Selector is expected'],
    [':has(2n)', 'Selector is expected'],
    [':host(2n)', 'Selector is expected'],
    [':hover,,', 'Selector is expected'],
    [',,', 'Selector is expected'],
    [',,:hover', 'Selector is expected'],
    [':hover[]', 'Identifier is expected'],
    ['[]', 'Identifier is expected'],
    ['[a=]', 'Identifier is expected'],
  ]);
  for (const [key, reason] of oracle) {
    assert.equal(
      pseudoSelectorProblem(key),
      `${key} is no selector a browser reads (${reason}), so the build writes a rule the browser drops`,
      key,
    );
  }
  // Valid An+B expressions and empty arguments pass, as css-tree parses
  // them; nth-col arguments are raw content there, so nothing is proved.
  for (const key of [
    ':nth-child()', ':nth-child(2n)', ':nth-child(2n+1)', ':nth-child(odd)', ':nth-child(even)',
    ':nth-child(n)', ':nth-child(-n)', ':nth-child(-n+3)', ':nth-child(+2n)', ':nth-child(-2n)',
    ':nth-child(n-3)', ':nth-child(-n-3)', ':nth-child(2n-3)', ':nth-child(2n+ 1)', ':nth-child(2n + 1)',
    ':nth-child(2n of .x)', ':nth-child(2n of .x, .y)', ':nth-col(nn)', ':nth-last-col(2x)',
    ':not()', ':not(.x)', ':has(> .x)', '[a]', '[a=b]', '[a=""]',
  ]) {
    assert.equal(pseudoSelectorProblem(key), null, key);
  }
  // One trailing comma parses; the empty selector is the structural
  // message, as before.
  assert.equal(
    pseudoSelectorProblem(':hover,'),
    ":hover, holds an empty selector, so the browser drops the rule: write ':hover'",
  );
});

test('an unclosed key suggests closing it only when the closed key parses', async () => {
  // Astryx 0.7.17 pseudoKeyProblem: the `did you mean` follows only when
  // the closed selector is one a browser reads, so ':nth-child(even' is
  // suggested closing and ':nth-child(2x', '[' and '[a=' are not.
  const {pseudoSelectorProblem} = await import('../theme-editor-source-diagnostics.mjs');
  assert.match(pseudoSelectorProblem(':nth-child(even'), /did you mean ':nth-child\(even\)'\?/);
  assert.match(pseudoSelectorProblem(':nth-child(2n'), /did you mean ':nth-child\(2n\)'\?/);
  assert.doesNotMatch(pseudoSelectorProblem(':nth-child(2x'), /did you mean/);
  assert.doesNotMatch(pseudoSelectorProblem('['), /did you mean/);
  assert.doesNotMatch(pseudoSelectorProblem('[a='), /did you mean/);
  assert.doesNotMatch(pseudoSelectorProblem(':hover['), /did you mean/);
});

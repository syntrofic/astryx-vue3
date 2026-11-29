import test from 'node:test';
import assert from 'node:assert/strict';
import {editorValueProblem, editorCalcUnitProblem, editorVariableProblem} from '../theme-editor-value-validation.mjs';
import {editorColorValueProblem} from '../theme-editor-css-color.mjs';
import {fontListInputProblem, fontListSetProblem} from '../theme-editor-font-dial.mjs';
import {sourceTokenValueProblems} from '../theme-editor-source-diagnostics.mjs';

const tokenTypes = {
  '--color-accent': 'color',
  '--spacing-4': 'size',
  '--spacing-8': 'size',
  '--font-weight-bold': 'number',
  '--text-body-leading': 'number',
  '--duration-fast': 'time',
  '--ease-standard': 'easing',
  '--font-family-body': 'font',
  '--shadow-low': 'shadow',
};
const valueOptions = {tokenTypes};

test('calc() unit algebra substitutes every var() fallback before judging', () => {
  assert.equal(
    editorValueProblem('token', '--spacing-4', 'calc(var(--x, 8) + 2px)', valueOptions),
    '--spacing-4 is a size; the calc() in "calc(var(--x, 8) + 2px)" cannot be worked out: number + length adds two kinds of value (with each var() at its fallback, as when the variable is unset), so the browser drops the value.',
  );
  assert.equal(
    editorValueProblem('token', '--spacing-4', 'var(--x, calc(8 + 2px))', valueOptions),
    '--spacing-4 is a size; the calc() in "var(--x, calc(8 + 2px))" cannot be worked out: number + length adds two kinds of value (with each var() at its fallback, as when the variable is unset), so the browser drops the value.',
  );
  assert.equal(editorCalcUnitProblem('calc(var(--x, 2px) * 2)'), null);
});

test('inner var() fallbacks are checked as the token type, with the oracle exceptions', () => {
  assert.equal(
    editorValueProblem('token', '--spacing-4', 'calc(var(--x, red) * 2)', valueOptions),
    '--spacing-4 is a size; "red" is not one.',
  );
  assert.equal(
    editorValueProblem('token', '--spacing-4', 'min(1px, var(--x,))', valueOptions),
    '--spacing-4 is a size; the var() in "min(1px, var(--x,))" has an empty fallback, which leaves it with no value when the variable is unset.',
  );
  // A plain number beside multiplication in size math is a multiplier, not a size.
  assert.equal(editorValueProblem('token', '--spacing-4', 'calc(var(--x, 2) * 4px)', valueOptions), null);
  // A color channel is a channel, not a whole color.
  assert.equal(editorColorValueProblem('--color-accent', 'rgb(var(--x, 6px) 0 0)', {token: true, tokenTypes}), null);
});

test('a design token inside a larger value is checked where it sits', () => {
  assert.equal(
    editorValueProblem('token', '--spacing-4', 'calc(var(--duration-fast) + 1px)', valueOptions),
    '--spacing-4 is a size; in "calc(var(--duration-fast) + 1px)", --duration-fast sits where a size goes, and --duration-fast is a time, so the browser would drop the value.',
  );
  assert.equal(
    editorColorValueProblem('--color-accent', 'color-mix(in srgb, var(--spacing-4) 50%, red)', {token: true, tokenTypes}),
    '--color-accent is a color; in "color-mix(in srgb, var(--spacing-4) 50%, red)", --spacing-4 sits where a color goes, and --spacing-4 is a size, so the browser would drop the value.',
  );
  assert.equal(
    editorValueProblem('token', '--shadow-low', '0 1px 2px var(--duration-fast)', valueOptions),
    '--shadow-low is a shadow; in "0 1px 2px var(--duration-fast)", --duration-fast sits where a color goes, and --duration-fast is a time, so the browser would drop the value.',
  );
});

test('compile-path font-family validation is separated from set-path font knowledge', () => {
  // The fixed compile/show path verifies font-family grammar and comma repair,
  // but accepts unknown or weight-like names because they may be real fonts.
  assert.equal(editorValueProblem('token', '--font-family-body', 'Georgia serif', valueOptions),
    '"Georgia serif" names a family that exists nowhere: a comma goes before the generic family serif. Use "Georgia, serif".');
  assert.equal(editorValueProblem('token', '--font-family-body', '600', valueOptions),
    '--font-family-body is a font family list; "600" is not one.');
  assert.equal(editorValueProblem('token', '--font-family-body', 'Inter Bold, sans-serif', valueOptions), null);
  assert.equal(editorValueProblem('token', '--font-family-body', "'sans-serif'", valueOptions), null);

  // The fixed set path does deeper editor-known font validation. This helper
  // carries that behavior without changing compile-path acceptance.
  const problem = fontListInputProblem('Inter Bold, sans-serif');
  assert.equal(problem?.why, 'holds a weight where a family goes, so the browser reads it as a family named that and falls back');
  assert.equal(problem?.families, 'Inter, sans-serif');
  assert.equal(problem?.rung, 'bold');
  assert.equal(fontListInputProblem('Inter 600, sans-serif')?.rung, 'semibold');
  assert.equal(fontListInputProblem('Inter Itallic, sans-serif')?.style, 'italic');
  assert.equal(fontListInputProblem('Georgia Verdana')?.families, 'Georgia, Verdana');
  assert.equal(fontListInputProblem("'sans-serif'")?.why,
    'quotes a generic family, which makes it a family named that, so there is no generic to fall back to');
});

test('the set-path font verdict is the oracle word for word', () => {
  // Every verdict in this test was probed through the fixed CLI's
  // themeEditSet on --font-family-body (Astryx 0.7.17) and is quoted
  // exactly, minus the trailing " Nothing was changed."
  assert.equal(fontListSetProblem('--font-family-body', '700 Inter'),
    '"700 Inter" holds a weight where a family goes, so the browser reads it as a family named that and falls back. --font-family-body takes the families (Inter); a weight is set with headings, font-weight or a --font-weight-* token.');
  assert.equal(fontListSetProblem('--font-family-body', 'bold italic Arial'),
    '"bold italic Arial" holds a weight where a family goes, so the browser reads it as a family named that and falls back. --font-family-body takes the families (Arial); a weight is set with headings, font-weight or a --font-weight-* token.');
  assert.equal(fontListSetProblem('--font-family-body', 'Georgia Verdana'),
    '"Georgia Verdana" names families the editor knows with no comma between them, so the browser reads one family named that, which no system has; a family the editor does not know is kept as written when it is quoted. --font-family-body takes the families (Georgia, Verdana).');
  // A generic is a family the editor knows, so Georgia serif is joined too.
  assert.equal(fontListSetProblem('--font-family-body', 'Georgia serif'),
    '"Georgia serif" names families the editor knows with no comma between them, so the browser reads one family named that, which no system has; a family the editor does not know is kept as written when it is quoted. --font-family-body takes the families (Georgia, serif).');
  assert.equal(fontListSetProblem('--font-family-body', 'Inter, sans serif'),
    '"Inter, sans serif" is near a generic family or font the editor knows; a family the editor does not know is kept as written when it is quoted. --font-family-body takes the families (Inter, sans-serif).');
  assert.equal(fontListSetProblem('--font-family-body', '"serif"'),
    '""serif"" quotes a generic family, which makes it a family named that, so there is no generic to fall back to. --font-family-body takes the families (serif).');
  // A number after a known family is a weight even off the hundreds.
  assert.equal(fontListSetProblem('--font-family-body', 'Inter 650'),
    '"Inter 650" holds a weight where a family goes, so the browser reads it as a family named that and falls back. --font-family-body takes the families (Inter); a weight is set with headings, font-weight or a --font-weight-* token.');
  // A transposed weight word after a known family reads as that weight:
  // two letters swapped cost one edit in the oracle's typo reading.
  assert.equal(fontListSetProblem('--font-family-body', 'Georgia Blod'),
    '"Georgia Blod" holds a weight where a family goes, so the browser reads it as a family named that and falls back. --font-family-body takes the families (Georgia); a weight is set with headings, font-weight or a --font-weight-* token.');
  // What the oracle accepts: a system-family typo may be a real family, an
  // unknown family may end in a weight word, a trailing comma is dropped,
  // and a name spelled in any case is itself.
  assert.equal(fontListSetProblem('--font-family-body', 'Arail'), null);
  assert.equal(fontListSetProblem('--font-family-body', 'Archivo Black'), null);
  assert.equal(fontListSetProblem('--font-family-body', 'Inter,'), null);
  assert.equal(fontListSetProblem('--font-family-body', 'inter'), null);
  assert.equal(fontListSetProblem('--font-family-body', 'Helvetca'), null);
});

test('size tokens whose readers take no percentage refuse one, word for word', () => {
  // Probed through the fixed CLI's themeEditSet (Astryx 0.7.17): the strict
  // reader properties are named in the part-data order the oracle prints.
  assert.equal(editorValueProblem('token', '--border-width', '50%', valueOptions),
    '--border-width is a length with no percentage (border-inline-start-width, border-top-width, border-inline-end-width read it, and take none); "50%" is not one.');
  assert.equal(editorValueProblem('token', '--border-width', 'calc(2px + 1%)', valueOptions),
    '--border-width is a length with no percentage (border-inline-start-width, border-top-width, border-inline-end-width read it, and take none); "calc(2px + 1%)" is not one.');
  assert.equal(editorValueProblem('token', '--border-width', 'calc(50% / 2)', valueOptions),
    '--border-width is a length with no percentage (border-inline-start-width, border-top-width, border-inline-end-width read it, and take none); "calc(50% / 2)" is not one.');
  assert.equal(editorValueProblem('token', '--focus-outline-width', '50%', valueOptions),
    '--focus-outline-width is a length with no percentage (outline-width, outline-offset read it, and take none); "50%" is not one.');
  assert.equal(editorValueProblem('token', '--focus-outline-offset', '50%', valueOptions),
    '--focus-outline-offset is a length with no percentage (outline-offset reads it, and takes none); "50%" is not one.');
  // A line-width keyword is no size, whatever the property grammar reads.
  assert.equal(editorValueProblem('token', '--border-width', 'thin', valueOptions),
    '--border-width is a size; "thin" is not one.');
  // What the oracle accepts: plain lengths, zero, calc of lengths, a var
  // with a length fallback, a percentage on tokens whose readers take one.
  assert.equal(editorValueProblem('token', '--border-width', '2px', valueOptions), null);
  assert.equal(editorValueProblem('token', '--border-width', '0', valueOptions), null);
  assert.equal(editorValueProblem('token', '--border-width', 'calc(2px + 1px)', valueOptions), null);
  assert.equal(editorValueProblem('token', '--border-width', 'var(--spacing-1, 2px)', valueOptions), null);
  assert.equal(editorValueProblem('token', '--radius-element', '50%', valueOptions), null);
});

test('color token verdicts are the oracle word for word', () => {
  // Probed through the fixed CLI's themeEditSet on --color-text-primary
  // (Astryx 0.7.17). The token verdict names no reason inside it.
  const color = value => editorColorValueProblem('--color-text-primary', value,
    {token: true, tokenTypes: {'--spacing-1': 'size', '--color-accent': 'color'}});
  assert.equal(color('not-a-color'), '--color-text-primary is a color; "not-a-color" is not one.');
  // A gradient in a color token is no color either; the "gradients go in
  // background" repair belongs to the part-property set flow, not the token.
  assert.equal(color('linear-gradient(red, blue)'), '--color-text-primary is a color; "linear-gradient(red, blue)" is not one.');
  assert.equal(color('#ff'), '--color-text-primary is a color; "#ff" is not one.');
  assert.equal(color('color-mix(in srgb, red 150%, blue)'), '--color-text-primary is a color; "color-mix(in srgb, red 150%, blue)" is not one.');
  assert.equal(color('color-mix(in srgb, red 0%, blue 0%)'), '--color-text-primary is a color; "color-mix(in srgb, red 0%, blue 0%)" is not one.');
  assert.equal(color('var(--spacing-1)'), '--color-text-primary is a color; --spacing-1 is a size.');
  assert.equal(color('var(--spacing-1, red)'), '--color-text-primary is a color; --spacing-1 is a size.');
  assert.equal(color('light-dark(red)'), '--color-text-primary is a color; "light-dark(red)" is not one.');
  assert.equal(color('light-dark(notacolor, blue)'), '--color-text-primary is a color; "light-dark(notacolor, blue)" is not one.');
  assert.equal(color('color(notaspace 1 1 1)'), '--color-text-primary is a color; "color(notaspace 1 1 1)" is not one.');
  assert.equal(color('rgb(10, 20)'), '--color-text-primary is a color; "rgb(10, 20)" is not one.');
  assert.equal(color('var(--color-accent, 12px)'), '--color-text-primary is a color; "12px" is not one.');
  assert.equal(color('var(--color-accent,)'), '--color-text-primary is a color; "var(--color-accent,)" has an empty fallback, which leaves it with no value when the variable is unset.');
  // What the oracle accepts: channel values the browser clamps, color() in
  // a space CSS knows, a same-kind variable, a well-formed light-dark().
  assert.equal(color('rgb(300, 0, 0)'), null);
  assert.equal(color('color(xyz 1 1 1)'), null);
  assert.equal(color('rgb(255 0 0 / 50%)'), null);
  assert.equal(color('var(--color-accent)'), null);
  assert.equal(color('light-dark(red, blue)'), null);
});

test('multiplied line-height tokens take a unitless number with exact corrections', () => {
  // The unitless value meaning the same height is the fixed refusal's
  // `set` line, which its repair gate keeps (probed through the pinned
  // `set`; oracle-values.generated.json seed cases); Core's own value is
  // no reading of `normal`, so that refusal offers none.
  assert.equal(
    editorValueProblem('token', '--text-body-leading', '1.4em', valueOptions),
    '--text-body-leading takes a number with no unit: Core multiplies it by a text size inside calc() (field heights, dialog headers, code blocks), where "1.4em" is invalid. 1.4 is the same line height as a number. Use "1.4".',
  );
  assert.equal(
    editorValueProblem('token', '--text-body-leading', '140%', valueOptions),
    '--text-body-leading takes a number with no unit: Core multiplies it by a text size inside calc() (field heights, dialog headers, code blocks), where "140%" is invalid. 1.4 is the same line height as a number. Use "1.4".',
  );
  assert.equal(
    editorValueProblem('token', '--text-body-leading', 'normal', valueOptions),
    '--text-body-leading takes a number with no unit: Core multiplies it by a text size inside calc() (field heights, dialog headers, code blocks), where "normal" is invalid. Core\'s own value is 1.4286.',
  );
  assert.equal(editorValueProblem('token', '--text-body-leading', '1.4', valueOptions), null);
  // A var() of a size token inside the calc sits where a number goes:
  // probed through the fixed CLI, which refuses it with the sits-where
  // message its recursive substituted-sample reading produces.
  assert.equal(
    editorValueProblem('token', '--text-body-leading', 'calc(var(--spacing-1))',
      {tokenTypes: {...tokenTypes, '--spacing-1': 'size', '--text-code-leading': 'number'}}),
    '--text-body-leading is a number; in "calc(var(--spacing-1))", --spacing-1 sits where a number goes, and --spacing-1 is a size, so the browser would drop the value.',
  );
  assert.equal(
    editorValueProblem('token', '--text-body-leading', 'calc(var(--text-code-leading))',
      {tokenTypes: {...tokenTypes, '--text-code-leading': 'number'}}),
    null,
  );
});

test('property fallback refusal carries the property css grammar text', () => {
  assert.equal(
    editorValueProblem('property', 'width', 'var(--x, red)'),
    'width takes a value its CSS grammar takes in each var() fallback too (auto | <length-percentage [0,∞]> | min-content | max-content | fit-content | fit-content( <length-percentage [0,∞]> ) | …); "var(--x, red)" is not one.',
  );
  assert.equal(
    editorValueProblem('property', 'padding', 'var(--x, red)'),
    'padding takes a value its CSS grammar takes in each var() fallback too (<\'padding-top\'>{1,4}); "var(--x, red)" is not one.',
  );
  assert.equal(
    editorValueProblem('property', 'font-family', 'var(--x, 600)'),
    'font-family takes a value its CSS grammar takes in each var() fallback too ([ <family-name> | <generic-family> ]#); "var(--x, 600)" is not one.',
  );
  assert.equal(editorValueProblem('property', 'padding', 'var(--x, 1rem)'), null);
});

test('direct and indirect same-scope self-reads are refused', () => {
  assert.equal(
    editorValueProblem('token', '--spacing-4', 'var(--spacing-4)', valueOptions),
    '--spacing-4 would read itself, so it would have no value at all.',
  );
  // The self-read is said once the value reads as the token's kind: an
  // empty fallback is refused first, as the fixed checkTypedValue runs
  // before checkCycle (probed through the pinned `set`).
  assert.equal(
    editorValueProblem('token', '--spacing-4', 'var(--spacing-4,)', valueOptions),
    '--spacing-4 is a size; "var(--spacing-4,)" has an empty fallback, which leaves it with no value when the variable is unset.',
  );
  const problems = sourceTokenValueProblems(
    {'--spacing-4': 'var(--spacing-2)', '--spacing-2': 'var(--spacing-4)'},
    {
      knownTokens: ['--spacing-4', '--spacing-2'],
      tokenTypes,
      variableKinds: {},
      reads: new Set(),
      validators: {editorValueProblem, editorColorValueProblem, editorVariableProblem},
      file: 'probe.theme.ts',
    },
  );
  assert.deepEqual(problems.map(problem => problem.why), [
    '--spacing-4 would read itself through --spacing-2, so it would have no value at all.',
    '--spacing-2 would read itself through --spacing-4, so it would have no value at all.',
  ]);
});

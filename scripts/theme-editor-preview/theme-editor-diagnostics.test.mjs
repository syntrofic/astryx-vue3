// Node-level fixtures for the theme editor source diagnostics that read the
// theme as written: source line numbers, component-block property values,
// and the structural selector checks. Every oracle-quoted string in these
// tests was captured from the fixed Astryx 0.7.17 CLI (its
// api/theme-edit/_edit.mjs editorOwnTokenRefusal and
// api/theme/build/style-keys.mjs pseudoKeyProblem) running against
// controlled probe themes.
import assert from 'node:assert/strict';
import test from 'node:test';
import {editorColorValueProblem} from '../theme-editor-css-color.mjs';
import {editorPropertyRule, editorValueProblem, editorVariableProblem} from '../theme-editor-value-validation.mjs';
import {componentPropertyValueProblems, pseudoSelectorProblem, sourceWriteLines} from '../theme-editor-source-diagnostics.mjs';

test('pseudo key structural problems match the fixed CLI word for word', () => {
  // Captured verbatim from Astryx 0.7.17 pseudoKeyProblem on each key.
  const oracle = new Map([
    ['::before:hover', "::before:hover puts :hover after ::before, which takes no pseudo-class after it, so the browser drops the rule; to style it while the part is :hover, write ':hover::before'"],
    ['::before::after', '::before::after holds two pseudo-elements (::before, ::after), and ::before takes none after it, so the browser drops the rule: give each its own key'],
    [':is(::before)', ':is(::before) puts ::before inside :is(), and a pseudo-element matches no element there, so the rule never applies: write the pseudo-element on its own, after the part'],
    [':not(::before):hover', ':not(::before):hover puts ::before inside :not(), and a pseudo-element matches no element there, so the rule never applies (the browser drops it): write the pseudo-element on its own, after the part'],
    [':HOVER', ":HOVER writes :HOVER in capitals, which a browser reads either way, but Core reads :hover and :active by their lower-case names (a disabled part's hover guard, the press model): write ':hover'"],
    [':hov\\er', ':hov\\er escapes a character in :hov\\er, so the browser reads a pseudo name "hover" it does not know and drops the rule'],
    [':hov\\65 r', ':hov\\65 r escapes a character in :hov\\65 r, so the browser reads a pseudo name "hov65 r" it does not know and drops the rule'],
    [':hover)', ':hover) is no selector a browser reads (Unexpected input), so the build writes a rule the browser drops'],
    [':hover]', ':hover] is no selector a browser reads (Unexpected input), so the build writes a rule the browser drops'],
    [':1abc', ':1abc is no selector a browser reads (Identifier is expected), so the build writes a rule the browser drops'],
    [':hover:', ':hover: is no selector a browser reads (Identifier is expected), so the build writes a rule the browser drops'],
    ['::before:', '::before: is no selector a browser reads (Identifier is expected), so the build writes a rule the browser drops'],
    [':-', ':- is no selector a browser reads (Identifier is expected), so the build writes a rule the browser drops'],
    ['div::before:hover', "div::before:hover puts :hover after ::before, which takes no pseudo-class after it, so the browser drops the rule; to style it while the part is :hover, write 'div:hover::before'"],
    ['.x::selection:focus', ".x::selection:focus puts :focus after ::selection, which takes only :window-inactive after it, so the browser drops the rule; to style it while the part is :focus, write '.x:focus::selection'"],
    ['::before:is(.y)', "::before:is(.y) puts :is(.y) after ::before, which takes no pseudo-class after it, so the browser drops the rule; to style it while the part is :is(.y), write ':is(.y)::before'"],
    [':is(::before, .x)', ':is(::before, .x) puts ::before inside :is(), and a pseudo-element matches no element there, so the rule never applies: write the pseudo-element on its own, after the part'],
    [':is(.x, ::before)', ':is(.x, ::before) puts ::before inside :is(), and a pseudo-element matches no element there, so the rule never applies: write the pseudo-element on its own, after the part'],
    ['::selection:focus', "::selection:focus puts :focus after ::selection, which takes only :window-inactive after it, so the browser drops the rule; to style it while the part is :focus, write ':focus::selection'"],
    [':hover::before', null],
    ['::before', null],
    [':--', null],
    [':--x', null],
    ['::selection:window-inactive', null],
    ['::-webkit-scrollbar:hover', null],
    [':hover::first-letter', null],
    [':not(.a):hover', null],
    ['::part(x):hover', null],
    [':nth-child(2n+1)', null],
    [':hover.x', null],
    ['::file-selector-button:hover', null],
  ]);
  for (const [key, expected] of oracle) {
    assert.equal(pseudoSelectorProblem(key), expected, key);
  }
});

test('sourceWriteLines attributes keys to their written lines, duplicates included', () => {
  const source = `import {defineTheme} from '@syntrofic/core';
import {minSettings} from './min.settings';

export const minTheme = defineTheme({
  extends: minSettings,
  name: 'min',
  components: {
    card: {base: {
      width: 8,
      ':hvoer': {color: 'red'},
    }},
  },
  tokens: {
    '--spacign-4': '8px',
    '--my-helper': 'var(--nowhere)',
  },
  localTokens: {
    '--local-x': '4px',
  },
  onDark: {
    tokens: {'--spacign-8': '8px'},
    components: {card: {base: {color: '#fff'}}},
  },
});
`;
  const writes = sourceWriteLines('min.theme.ts', source);
  assert.equal(writes.lineFor(['tokens', '--spacign-4']), 14);
  assert.equal(writes.lineFor(['tokens', '--my-helper']), 15);
  assert.equal(writes.lineFor(['localTokens', '--local-x']), 18);
  assert.equal(writes.lineFor(['components', 'card', 'base', 'width']), 9);
  assert.equal(writes.lineFor(['components', 'card', 'base', ':hvoer']), 10);
  assert.equal(writes.lineFor(['onDark', 'tokens', '--spacign-8']), 21);
  assert.equal(writes.lineFor(['onDark', 'components', 'card', 'base', 'color']), 22);
  // A missing key falls back to the nearest written ancestor, never to a guess.
  assert.equal(writes.lineFor(['tokens', '--not-there']), 13);
  assert.equal(writes.lineFor(['components', 'card', 'base', 'nonexistent']), 8);
  assert.equal(writes.lineFor(['no-such-root', 'x']), null);
});

function componentContext(overrides = {}) {
  const tokenTypes = {'--spacing-4': 'size', '--color-accent': 'color', '--duration-fast': 'time'};
  const variableKinds = {'--spacing-4': 'length', '--duration-fast': 'time'};
  const validators = {editorValueProblem, editorColorValueProblem, editorVariableProblem, editorPropertyRule};
  return {
    knownTokens: Object.keys(tokenTypes),
    tokenTypes,
    variableKinds,
    reads: new Set(),
    ownText: new Map(),
    validators,
    file: 'min.theme.ts',
    ...overrides,
  };
}

test('component property values are judged as the fixed CLI judges them', () => {
  const context = componentContext();
  const one = components => {
    const problems = componentPropertyValueProblems(components, context);
    assert.equal(problems.length, 1, problems.map(p => p.why).join('\n'));
    return problems[0];
  };
  // A bare number a property does not take (oracle: number width probe).
  assert.equal(
    one({card: {base: {width: 8}}}).why,
    'min.theme.ts gives width the number 8, which the build writes as it is (width: 8) and width does not take, so the browser drops it; write it with a unit, such as \'8px\'',
  );
  // Numbers pass where the property takes one.
  assert.deepEqual(componentPropertyValueProblems({card: {base: {opacity: 0.5}}}, context), []);
  assert.deepEqual(componentPropertyValueProblems({card: {base: {zIndex: 5}}}, context), []);
  // A value that is no text (oracle: bool and array probes).
  assert.equal(
    one({card: {base: {color: true}}}).why,
    "min.theme.ts gives color the value true, which is not text: a part's property is a CSS value in quotes, such as '4px'",
  );
  assert.equal(
    one({card: {base: {color: ['#fff', '#000']}}}).why,
    'min.theme.ts gives color the value ["#fff","#000"], which is not text: a part\'s property is a CSS value in quotes, such as \'4px\'',
  );
  // A var() that reads nothing in the page scope (oracle: var nowhere probe).
  assert.match(one({card: {base: {color: 'var(--nowhere)'}}}).why, /--nowhere is not a design token, so var\(--nowhere\) would read nothing/);
  // Nested blocks judge values with the block path in their context.
  const nested = one({card: {base: {':hover': {width: 8}}}});
  assert.match(nested.why, /gives width the number 8/);
  assert.deepEqual(nested.segments, ['components', 'card', 'base', ':hover']);
  // A custom property in a part block is a token value: no non-text.
  assert.equal(
    one({card: {base: {'--my-var': 8}}}).why,
    "min.theme.ts gives --my-var the value 8, which is not text: a token value is a CSS value in quotes (such as '8').",
  );
  // A custom property pair passes, as custom values do.
  assert.deepEqual(componentPropertyValueProblems({card: {base: {'--my-var': ['#fff', '#000']}}}, context), []);
});

test('component value reads see the page scope, the block chain and the part element', () => {
  // A variable the page scope sets reads in the property.
  const scoped = componentContext({reads: new Set(['--my-helper'])});
  assert.deepEqual(componentPropertyValueProblems({card: {base: {color: 'var(--my-helper)'}}}, scoped), []);
  // A custom property the same block sets reads below it.
  assert.deepEqual(componentPropertyValueProblems({
    card: {base: {'--my-var': '4px', width: 'var(--my-var)'}},
  }, componentContext()), []);
  // An element variable reads on its own component's part, nowhere else.
  assert.deepEqual(componentPropertyValueProblems({spinner: {base: {color: 'var(--spinner-color)'}}}, componentContext()), []);
  const wrong = componentPropertyValueProblems({card: {base: {color: 'var(--spinner-color)'}}}, componentContext());
  assert.equal(wrong.length, 1);
  assert.match(wrong[0].why, /--spinner-color is not a design token/);
});

test('a page variable whose text does not fit the property is refused', () => {
  const context = componentContext({
    reads: new Set(['--my-helper', '--sh', '--p1', '--p2']),
    ownText: new Map([['--my-helper', 'red'], ['--sh', 'red'], ['--p1', 'red'], ['--p2', '4px']]),
  });
  const one = components => {
    const problems = componentPropertyValueProblems(components, context);
    assert.equal(problems.length, 1, problems.map(p => p.why).join('\n'));
    return problems[0];
  };
  // Oracle: var own helper wrong type probe.
  assert.equal(
    one({card: {base: {width: 'var(--my-helper)'}}}).why,
    'width does not take "red", which --my-helper holds (min.theme.ts sets it), so the browser would drop it',
  );
  // Oracle: multi var padding probe — each reference is checked in place.
  assert.equal(
    one({card: {base: {padding: 'var(--p1) var(--p2)'}}}).why,
    'padding does not take "red", which --p1 holds (min.theme.ts sets it), so the browser would drop it',
  );
  // A text the property takes passes, calc and CSS-wide texts included.
  const fine = componentContext({
    reads: new Set(['--sh', '--my-w']),
    ownText: new Map([['--sh', '#fff'], ['--my-w', 'calc(1px + 2px)']]),
  });
  assert.deepEqual(componentPropertyValueProblems({card: {base: {boxShadow: '0 1px 2px var(--sh)'}}}, fine), []);
  assert.deepEqual(componentPropertyValueProblems({card: {base: {width: 'var(--my-w)'}}}, fine), []);
});

test('design token type mismatches inside component values are refused', () => {
  const context = componentContext({reads: new Set(['--spacing-4', '--color-accent'])});
  const one = components => {
    const problems = componentPropertyValueProblems(components, context);
    assert.equal(problems.length, 1, problems.map(p => p.why).join('\n'));
    return problems[0];
  };
  // A size token is no color; a color token is no length.
  assert.match(one({card: {base: {color: 'var(--spacing-4)'}}}).why, /color takes a color; --spacing-4 is a size, so the browser would drop it/);
  assert.match(one({card: {base: {width: 'var(--color-accent)'}}}).why, /width takes a length; --color-accent is a color, so the browser would drop it/);
  // The right kind passes.
  assert.deepEqual(componentPropertyValueProblems({card: {base: {width: 'var(--spacing-4)'}}}, context), []);
  assert.deepEqual(componentPropertyValueProblems({card: {base: {color: 'var(--color-accent)'}}}, context), []);
});

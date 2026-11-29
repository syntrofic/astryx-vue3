import assert from 'node:assert/strict';
import test from 'node:test';
import {
  editorSelectorParseProblem,
  pseudoSelectorProblem,
} from '../theme-editor-source-diagnostics.mjs';

// The css-tree 3.2.1 selectorList parse verdicts the pinned build quotes,
// captured from the oracle's own css-tree (`.p${key}` in the selectorList
// context) and pinned here verbatim: each row is the key and the parse
// error reason css-tree gives, or null when the key parses. The port
// parses with its own branch-by-branch port of css-tree's tokenizer,
// token stream and selector grammar, so no reason is a bounded proof.
const ORACLE_PARSE_VERDICTS = [
  [":nth-child(2n+1)", null],
  [":nth-child(odd)", null],
  [":nth-child(even)", null],
  [":nth-child(ODD)", null],
  [":nth-child(2n+1 of .x)", null],
  [":nth-child(n+)", "Integer is expected"],
  [":nth-child(-n+3)", null],
  [":nth-child(+-n)", "N is expected"],
  [":nth-child(2n+1.5)", "Integer is expected"],
  [":nth-child(foo)", "N is expected"],
  [":nth-child(2x)", "N is expected"],
  [":nth-child(+2n)", null],
  [":nth-child(-2n)", null],
  [":nth-child(n- 1)", null],
  [":nth-child(n +1)", null],
  [":nth-child(n+ 1)", null],
  [":nth-child( n )", null],
  [":nth-child(2 n)", "\")\" is expected"],
  [":nth-child(+ 2n)", "Unexpected input"],
  [":nth-child(- n)", "Unexpected input"],
  [":nth-child(--n)", "N is expected"],
  [":nth-child(+n-1)", null],
  [":nth-child(3.0)", "Integer is expected"],
  [":nth-child(3.)", "\")\" is expected"],
  [":nth-child(.5)", "Integer is expected"],
  [":nth-child(n of)", "Selector is expected"],
  [":nth-child(n of 2n)", "Selector is expected"],
  [":nth-child(even of .a, .b)", null],
  [":nth-child(of)", "N is expected"],
  [":nth-child(-n)", null],
  [":nth-child(n)", null],
  [":nth-child(-n-1)", null],
  [":nth-child(n-1)", null],
  [":nth-child(2n-1)", null],
  [":nth-child(-2n-1)", null],
  [":nth-child(+n)", null],
  [":nth-child(10)", null],
  [":nth-child(+10)", null],
  [":nth-child(-10)", null],
  [":nth-child(n+n)", "Integer is expected"],
  [":nth-child(2nn)", "HyphenMinus is expected"],
  [":nth-child(n-)", "Integer is expected"],
  [":nth-child(+n-)", "Integer is expected"],
  [":nth-child(-n-)", "Integer is expected"],
  ["x:nth-last-of-type(2n)", null],
  [":nth-child(2/**/n)", "\")\" is expected"],
  [":nth-child(2n/**/+1)", null],
  [":nth-child(/*x*/odd)", null],
  [":nth-child(n/**/of/**/.x)", null],
  [":nth-child(+n + 3)", null],
  [":nth-child(n - 3)", null],
  [":nth-child(n + -1)", "Number sign is not allowed"],
  [":nth-child(n - +1)", "Number sign is not allowed"],
  [":nth-child(2e3)", "Integer is expected"],
  [":nth-child(2e+n)", "N is expected"],
  [":nth-child(1e1n)", "N is expected"],
  [":nth-child(2e)", "N is expected"],
  [":nth-child(n-N)", "Integer is expected"],
  [":nth-child(-n- 3)", null],
  [":nth-child(-n + 3)", null],
  [":nth-child(calc(2))", "Unexpected input"],
  [":nth-child(\\6e)", "N is expected"],
  [":nth-child(n\\2d 1)", "HyphenMinus is expected"],
  [":nth-child(+ 3)", "Unexpected input"],
  [":nth-child(3n--1)", "Number sign is not allowed"],
  [":nth-child(3n+-1)", "Number sign is not allowed"],
  [":nth-child(n + +1)", "Number sign is not allowed"],
  [":nth-child(n - -1)", "Number sign is not allowed"],
  [":nth-child(n of of.x)", null],
  [":nth-child(n OF .x)", null],
  [":nth-child(0n)", null],
  [":nth-child(+0n+0)", null],
  [":not(.x)", null],
  [":not()", null],
  [":not( )", "\")\" is expected"],
  [":not(2n)", "Selector is expected"],
  [":not(.x 2n)", "\")\" is expected"],
  [":not(.x)(.y)", "Unexpected input"],
  [":is(div, span)", null],
  [":has(> .x)", null],
  [":where(.x,)", "Selector is expected"],
  [":not(.x,)", "Selector is expected"],
  [":is(::before)", null],
  [":not(*|*)", null],
  [":is(.x .y)", null],
  [":not(.x>.y)", null],
  [":is(.)", "Identifier is expected"],
  [":is(#)", "Name is expected"],
  [":is(..x)", "Identifier is expected"],
  [":not(.x,,.y)", "Selector is expected"],
  [":has(.x,)", "Selector is expected"],
  [":not(*)", null],
  [":not(.x, .y)", null],
  [":is(.x/**/.y)", null],
  ["a:not(.b):hover", null],
  [":where():hover", null],
  [":not(::selection)", null],
  [":is(.x:hover)", null],
  [":-webkit-any(.x, .y)", null],
  [":IS(.x)", null],
  [":NOT(2n)", "Selector is expected"],
  [":matches(.x)", null],
  ["::slotted(*)", null],
  ["::slotted(.x .y)", null],
  ["::slotted(.x, .y)", "\")\" is expected"],
  [":host(.x)", null],
  [":host-context(div)", null],
  [":host(.x, .y)", "\")\" is expected"],
  ["::part(x)", null],
  ["::slotted()", null],
  [":dir(ltr)", null],
  [":dir(ltr rtl)", "\")\" is expected"],
  [":dir(2)", "Identifier is expected"],
  [":lang(en)", null],
  [":lang(\"en\")", null],
  [":lang(en, fr)", null],
  [":lang(5)", "Identifier, string or comma is expected"],
  [":lang()", null],
  [":lang(en-GB)", null],
  [":unknown(x)", null],
  [":unknown(.x,)", null],
  ["::highlight(x)", null],
  ["::view-transition-group(root)", null],
  [")", "Unexpected input"],
  ["]", "Unexpected input"],
  ["}", "Unexpected input"],
  ["(", "Identifier is expected but function found"],
  [":", "Identifier is expected"],
  ["::", "Identifier is expected"],
  [":()", "Identifier is expected"],
  [":.x", "Identifier is expected"],
  [":5", "Identifier is expected"],
  [":#x", "Identifier is expected"],
  ["..x", "Identifier is expected"],
  [".", "Identifier is expected"],
  ["#", "Name is expected"],
  ["#5", null],
  [":hover#", "Name is expected"],
  [">", null],
  ["+", null],
  ["~", null],
  ["/", "Identifier \"deep\" is expected"],
  ["/deep/", null],
  ["/deep/x", null],
  ["x/deep/", null],
  ["&", null],
  ["& .x", null],
  [":hover&", null],
  [":hover5", null],
  [":hover5%", "Unexpected input"],
  [".5", "Percent sign is expected"],
  ["5%", "Unexpected input"],
  ["5", null],
  ["|x", null],
  ["*|x", null],
  ["x|y", null],
  ["x|", "Identifier or asterisk is expected"],
  ["|", "Identifier or asterisk is expected"],
  ["*", null],
  ["**.x", null],
  ["*x", null],
  ["x*", null],
  ["x|*", null],
  ["*|*", null],
  ["x||y", "Identifier or asterisk is expected"],
  ["|*", null],
  ["svg|a", null],
  [".\\31 23", null],
  ["#\\31 23", null],
  ["\\31 123", null],
  ["[]", "Identifier is expected"],
  ["[a]", null],
  ["[a=]", "Identifier is expected"],
  ["[a=b]", null],
  ["[a=b i]", null],
  ["[a=b s]", null],
  ["[a~=b]", null],
  ["[a|=b]", null],
  ["[*=b]", "Vertical line is expected"],
  ["[|a]", null],
  ["[*|a]", null],
  ["[*|]", "Identifier is expected"],
  ["[a i]", null],
  ["[a = ]", "Identifier is expected"],
  ["[a= b c]", null],
  ["[a=\"x\"]", null],
  ["[a^=x]", null],
  ["[a$=x]", null],
  ["[a*=x]", null],
  ["[a!=b]", "Attribute selector (=, ~=, ^=, $=, *=, |=) is expected"],
  ["[@x]", "Identifier is expected"],
  ["[=x]", "Identifier is expected"],
  ["[~=x]", "Identifier is expected"],
  ["[a==x]", "Identifier is expected"],
  ["[a=~=x]", "Identifier is expected"],
  ["[a==]", "Identifier is expected"],
  ["[a!=]", "Attribute selector (=, ~=, ^=, $=, *=, |=) is expected"],
  ["[!a]", "Identifier is expected"],
  ["[a=\"\"]", null],
  ["[a=\"x\"  s]", null],
  ["[a=ident I]", null],
  ["[a=ident flag1 flag2]", "\"]\" is expected"],
  ["[x|]", "Identifier is expected"],
  ["[x|=]", "Identifier is expected"],
  ["[|]", "Identifier is expected"],
  ["[x ]", null],
  ["[ x]", null],
  ["[a=x y]", null],
  [".x ,", null],
  ["*,", null],
  ["*,*", null],
  ["a,,b", "Selector is expected"],
  ["a,,,b", "Selector is expected"],
  [".x/**/.y", null],
  [":hover/**/", null],
  ["/**/:hover", null],
  [":HOVER", null],
  ["::BEFORE", null],
  [":NTH-CHILD(odd)", null],
  ["div:nth-child(2n+1 of li, ul)", null],
  ["ul li a.x#y[z=1]:first-child::first-line", "Identifier is expected"],
  [":hover:hover", null],
  [".x:hover:hover", null],
  ["url(foo)", "Identifier is expected but function found"],
  [":is(url(foo))", "Selector is expected"],
  [":not(url(foo))", "Selector is expected"],
  ["x url(", "Unexpected input"],
  [":is(url(foo)", "Selector is expected"],
];

test('selector parse reasons match css-tree 3.2.1 verbatim across the oracle corpus', () => {
  for (const [key, oracle] of ORACLE_PARSE_VERDICTS) {
    assert.strictEqual(editorSelectorParseProblem(key), oracle, `parse verdict of ${key}`);
  }
});

test('the parse arm writes the oracle message shape around the exact reason', () => {
  // `:not(2n)`: a dimension starts no simple selector inside :not().
  assert.strictEqual(
    pseudoSelectorProblem(':not(2n)'),
    ':not(2n) is no selector a browser reads (Selector is expected), so the build writes a rule the browser drops',
  );
  // `:not(.x 2n)`: the first member reads, then the dimension keeps the
  // parenthesis open in css-tree\'s read.
  assert.strictEqual(
    pseudoSelectorProblem(':not(.x 2n)'),
    ':not(.x 2n) is no selector a browser reads (")" is expected), so the build writes a rule the browser drops',
  );
  // The `of` clause\'s selector list is validated as a selector list.
  assert.strictEqual(
    pseudoSelectorProblem(':nth-child(n of 2n)'),
    ':nth-child(n of 2n) is no selector a browser reads (Selector is expected), so the build writes a rule the browser drops',
  );
  // An attribute operator nothing follows.
  assert.strictEqual(
    pseudoSelectorProblem(':hover[a=]'),
    ':hover[a=] is no selector a browser reads (Identifier is expected), so the build writes a rule the browser drops',
  );
  // A bare number after a combinator reads as a percentage missing its
  // sign (`:hover5` itself is one ident and parses, as the corpus pins).
  assert.strictEqual(
    pseudoSelectorProblem(':hover 5'),
    ':hover 5 is no selector a browser reads (Percent sign is expected), so the build writes a rule the browser drops',
  );
});

test('the tokenizer-level arms read css-tree tokens, not characters', () => {
  // A url() token is one token, commas inside it included, but css-tree
  // takes no url for an attribute value: the exact oracle reason names
  // the function it found where an identifier belongs.
  assert.strictEqual(
    pseudoSelectorProblem(':is([a=url(x,y)])'),
    ':is([a=url(x,y)]) is no selector a browser reads (Identifier is expected but function found), so the build writes a rule the browser drops',
  );
  // An unknown functional pseudo's argument parses as raw content, so a
  // url() with a comma inside it is no list and no error.
  assert.strictEqual(pseudoSelectorProblem(':unknown(url(a,b))'), null);
  // A quote opened inside the key is reported as the oracle reports it.
  assert.match(
    pseudoSelectorProblem(':hover[x="abc') ?? '',
    /^:hover\[x="abc leaves a quote open, so the build writes a selector the browser reads on through the rules after it, and it drops them all$/,
  );
  // An unclosed function parenthesis suggests the closed key only when
  // the closed key itself parses.
  assert.match(
    pseudoSelectorProblem(':not(.x') ?? '',
    /^:not\(\.x leaves a parenthesis open, so .*; did you mean ':not\(\.x\)'\?$/,
  );
});

test('a valid selector list is still the list message, not a parse error', () => {
  assert.strictEqual(
    pseudoSelectorProblem(':hover, :focus'),
    ':hover, :focus is a selector list, and the build puts the part\'s selector before its first member only, so :focus would style every element it matches in the app: give each its own key, \':hover\': {…}, \':focus\': {…}',
  );
  // One trailing comma parses; the members check names the empty member.
  assert.strictEqual(
    pseudoSelectorProblem(':hover,'),
    ':hover, holds an empty selector, so the browser drops the rule: write \':hover\'',
  );
});

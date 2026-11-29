#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Generator: the CSS value verdicts of the pinned Astryx 0.7.17 editor for
// every design token and every CSS property it takes on a part, as the
// `set` command gives them: the first line of a refusal (without "Nothing
// was changed.") and the repair it offers (the value of its first
// suggestion when that is a `set` of the same thing in the same scope).
//
// Each case runs through the fixed themeEditSet in a throwaway project
// whose own theme source does not parse: every check of `set` runs (its
// typed-input reading, checkSetting, vetSuggestions and the repair gate),
// and a value it takes stops at the build's first step with the
// does-not-parse refusal instead of building (seconds per case). That
// refusal is read as "accepted"; a control sample is run again in an
// intact project, built, to prove the two agree.
//
// Families: seed (the probes the value port was first proved on), token
// (each Core token, a value set of its kind and every kind), tokenDeep (one
// token per kind, its grammar edges), property (each of the 556 CSS
// properties the editor takes, its own keywords, typos, CSS-wide keywords,
// numbers, colors, var()/env(), math, unsafe and copy-debris forms) and
// propertyDeep (layered backgrounds, shadows, transitions, animations, grid
// templates, transforms, filters and math edges on their properties).
//
// Usage: node scripts/theme-editor-oracle-values.mjs
// Output: scripts/theme-editor-preview/oracle-values.generated.json
import fs from 'node:fs';
import path from 'node:path';
import {loadOracleModules, makeOracleProject, oracleCommit, oracleFirstLine, oracleVersion, repositoryRoot} from './theme-editor-oracle-harness.mjs';

const out = path.join(repositoryRoot, 'scripts/theme-editor-preview/oracle-values.generated.json');
const PART = 'card';

const modules = await loadOracleModules();
const css = await import(path.join(modules.api, '_css.mjs'));
const {themeEditSet} = await import(path.join(modules.api, 'set/set.mjs'));
const {themeEditNew} = await import(path.join(modules.api, 'new/new.mjs'));

// ---------------------------------------------------------------------------
// Projects: one whose theme source never parses (each accepted value stops
// before the build), one intact for the control sample.
async function probeProject() {
  const cwd = makeOracleProject({bases: ['neutral']});
  await themeEditNew('probe', {cwd, like: 'neutral'});
  const dir = path.join(cwd, 'themes/probe');
  const snapshot = () => new Map(fs.readdirSync(dir).map(name => [name, fs.readFileSync(path.join(dir, name))]));
  return {cwd, dir, snapshot};
}
const broken = await probeProject();
fs.writeFileSync(path.join(broken.dir, 'probe.theme.ts'), 'this is {{{ not a theme source');
const brokenFiles = broken.snapshot();
const intact = await probeProject();
const intactFiles = intact.snapshot();
const restore = (project, files) => {
  for (const name of fs.readdirSync(project.dir)) if (!files.has(name)) fs.rmSync(path.join(project.dir, name), {recursive: true, force: true});
  for (const [name, bytes] of files) fs.writeFileSync(path.join(project.dir, name), bytes);
};
const BROKEN_SOURCE = /^probe\.theme\.ts does not parse \(line 1\)/;

const ctx = await modules.context.context(broken.cwd);
const tokenDefaults = ctx.project.core.tokenDefaults;

/** One `set` through the fixed CLI: accepted, or the refusal's first line and suggestions. */
async function oracleSet(project, files, row) {
  try {
    await themeEditSet('probe', row.thing, row.value, {cwd: project.cwd, ...(row.on ? {on: row.on} : {})});
    restore(project, files);
    return {accepted: true, built: true};
  } catch (error) {
    const message = String(error?.message ?? error);
    if (project === broken && BROKEN_SOURCE.test(message)) return {accepted: true};
    if (!error || error.name !== 'AstryxError') throw error;
    return {
      accepted: false,
      message: oracleFirstLine(message),
      suggestions: (error.suggestions ?? []).map(({name}) => name),
    };
  }
}

/** The repair a refusal offers: its first suggestion's value, when that sets the same thing in the same scope. */
function repairOf(row, suggestions) {
  const line = suggestions[0] ? modules.vet.readSetLine(suggestions[0], 'probe') : null;
  if (!line || line.thing !== row.thing) return null;
  const flags = line.flags ?? {};
  if ((flags.on ?? null) !== (row.on ?? null) || flags.when || flags.state || flags.mode || flags.only) return null;
  return line.value;
}

// ---------------------------------------------------------------------------
// Cases.
const cases = [];
const seen = new Set();
function add(family, source, thing, value) {
  const key = `${source}\0${thing}\0${value}`;
  if (seen.has(key) || typeof value !== 'string' || !value.trim()) return;
  seen.add(key);
  cases.push({family, source, thing, value, ...(source === 'property' ? {on: PART} : {})});
}

// seed: the probes the token and property value port was first proved on.
const SEED = [
  ['--spacing-4', ['calc(1px + 2px)', 'calc(1px + 2)', 'calc(1px + 2s)', 'calc(1px*2)', 'calc(1px * 2px)', 'calc(4px / 2px)', 'calc(4px / 2)',
    'calc(1px+2px)', 'calc(100%-4px)', 'calc(100% - 4px)', 'min(1px + 2)', 'min(1px, 2px)', 'max(1px, 2%)', 'clamp(1px, 2px, 3px)',
    'clamp(1px, 2px, 3s)', 'clamp(none, 2px, none)', 'calc(min(1px, 2px) + 3px)', 'calc(pow(2, 3) * 1px)', 'calc(1px + calc(2px * 2))',
    'pow(2, 3)', 'calc(sqrt(4) * 1px)', 'calc(sin(45deg) * 1px)', 'calc(1px + pow(2, 3))', 'round(1.5px, 1px)', 'round(nearest, 1.5px, 1px)',
    'calc(1px + 2px', 'calc()', 'calc(1px +)', 'min(1px+2px)', 'calc(1rem+2px)', 'calc(1px + 2%)', 'calc(50% / 2)', 'calc(2px + 1%)',
    'calc(10px * calc(2 + 3))', 'calc(-4px + 2px)', 'calc(1e2px + 2px)', 'calc(0.5rem * 1px)', 'calc(1px - -2px)', 'calc(1px -2px)',
    'calc(1px - 2px)', 'calc( 1px + 2px )', 'calc(1px  +  2px)', 'calc(var(--x) + 2px)', 'calc(var(--x, 2px) + 2px)', 'calc(var(--x, 2s) + 2px)',
    'calc(var(--x, 2) + 2px)', 'calc(var(--spacing-8) + 2px)', 'calc(var(--duration-fast) + 2px)', 'min(var(--spacing-8), 10vw)',
    'var(--x, calc(1px + 2s))', 'var(--x, 4px)', 'var(--x, red)', 'var(--x)', 'var(--x,)', 'var(--spacing-8)', 'var(--duration-fast)',
    'var(--spacing-8, 4px)', 'var(--color-accent, 4px)', 'calc(infinity * 1px)', 'calc(1px * infinity)', 'calc(e * 1px)', 'calc(pi * 1px)',
    'calc(1px / 0)', 'calc(100vw - 2 * var(--spacing-8))', 'max(4px, min(10px, 1vw))', 'clamp(4px, 1vw + 2px, 12px)', 'calc(1px * (2 + 3))',
    '1.5px', '+4px', '4.px', '4px 8px', '4']],
  ['--duration-fast', ['calc(100ms + 50ms)', 'min(100ms, 200ms)', 'calc(100ms + 1px)', '100', 'calc(1s * 2)']],
  ['--font-weight-bold', ['calc(600 + 100)', 'min(600, 700)', '600.5', 'calc(600px)', '1001', 'bold']],
  ['--text-body-leading', ['calc(1.4 * 1)', 'calc(1px + 2px)', '1.4em', '140%', 'normal', '1.4', 'calc(1em + 0.4)', 'var(--x, 1.4)']],
];
for (const [thing, values] of SEED) for (const value of values) add('seed', 'token', thing, value);
// The 295-probe end-to-end matrix the value port was first proved on, whole.
const SEED_MATRIX = {
  tokens: {
    "--spacing-4": ["calc(1px + 2px)", "calc(1px + 2)", "calc(1px + 2s)", "calc(1px*2)", "calc(1px * 2px)", "calc(4px / 2px)", "calc(4px / 2)", "calc(1px+2px)", "calc(100%-4px)", "calc(100% - 4px)", "min(1px + 2)", "min(1px, 2px)", "max(1px, 2%)", "clamp(1px, 2px, 3px)", "clamp(1px, 2px, 3s)", "clamp(none, 2px, none)", "calc(min(1px, 2px) + 3px)", "calc(pow(2, 3) * 1px)", "calc(1px + calc(2px * 2))", "pow(2, 3)", "calc(sqrt(4) * 1px)", "calc(sin(45deg) * 1px)", "calc(1px + pow(2, 3))", "round(1.5px, 1px)", "round(nearest, 1.5px, 1px)", "calc(1px + 2px", "calc()", "calc(1px +)", "min(1px+2px)", "calc(1rem+2px)", "calc(1px + 2%)", "calc(50% / 2)", "calc(2px + 1%)", "calc(10px * calc(2 + 3))", "calc(-4px + 2px)", "calc(1e2px + 2px)", "calc(0.5rem * 1px)", "calc(8 + 2px)", "calc(4px/2px)", "calc(10/2)", "calc(10 / 2)", "hypot(3px, 4px)", "abs(-4px)", "sign(-4px)", "calc(atan2(1px, 1px))", "mod(5px, 2px)", "calc(infinity * 1px)", "calc(nan * 1px)", "calc(pi * 1px)", "calc(e * 1px)", "var(--x, 4px)", "var(--x, red)", "var(--x,)", "var(--x)", "var(--spacing-8)", "var(--spacing-8, red)", "calc(var(--x, 4px) + 2px)", "calc(var(--x, 8) + 2px)", "calc(var(--x) + 2px)", "calc(var(--x, var(--y, 4px)) + 1px)", "calc(var(--x, var(--y, red)) + 1px)", "min(var(--x, 1px), 2px)", "env(safe-area-inset-top)", "env(--x, 4px)", "var(--duration-fast)", "var(--duration-fast, 4px)", "calc(var(--duration-fast) + 1px)", "4px!important", "4px; color: red", "calc(1px", "4px\\9"],
    "--duration-fast": ["calc(100ms + 50ms)", "calc(1px + 2px)", "calc(100ms+50ms)", "calc(100ms + 2)", "min(100ms, 200ms)"],
    "--font-weight-bold": ["calc(2 * 3)", "calc(1px + 2px)", "calc(2+3)", "calc(100 / 4)", "pow(2, 3)", "calc(2.5 * 4)"],
    "--text-body-leading": ["calc(2 * 3)", "calc(1px + 2px)", "calc(1.4 * 1)", "1.4", "normal", "1.4em", "140%", "calc(1em + 0.4)"],
  },
  properties: {
    "width": ["4px", "4px 6px", "calc(1px + 2px)", "calc(1px + 2)", "var(--x, red)", "var(--x, 1rem)", "var(--x)", "-4px", "4", "4 px", "min(1px, 2px)", "pow(2, 3)", "calc(pow(2, 3) * 1px)", "env(safe-area-inset-top, 4px)", "anchor-size(width)", "fit-content(10px)", "calc(1px+2px)", "4px!important", "4px !important", "4px; color: red", "4px\\9", "calc(1px", "4px)", "\"4px", "<script>", "/*x*/ 4px", "stretch", "-webkit-fill-available", "contain"],
    "padding-top": ["4px", "4px 6px", "4 6", "4", "-4px", "50%", "thin", "var(--x, red)", "calc(1px + 2)"],
    "aspect-ratio": ["16/9", "16 / 9", "16,9", "16 9", "1,5", "1.5", "auto", "auto 16/9", "16/9 auto", "2,35", "0.75", "1,78"],
    "grid-row": ["2", "2 / 4", "2,4", "2 4", "span 2", "auto", "-1", "0"],
    "z-index": ["10", "1.5", "-1", "auto", "1e2", "calc(2 * 3)", "pow(2, 3)"],
    "line-height": ["1.4", "-1", "normal", "1.4px", "140%", "calc(1.4)"],
    "transition-duration": ["200ms", "200 ms", "-2ms", "1s, 2s", "0.5", "calc(1s + 2s)"],
    "display": ["grid", "banana", "inline-flex", "contents", "nnone"],
    "border-radius": ["4px", "4px 8px", "4px / 8px", "-4px", "50%", "round", "round", "pill", "circle"],
    "overflow": ["hidden", "hidden auto", "banana", "visible scroll"],
    "text-decoration-line": ["underline", "underlined", "underline overline", "none", "spelling-error", "nnone"],
    "cursor": ["pointer", "hand", "banana", "url(x.png), auto"],
    "opacity": ["0.5", "50%", "half", "1.5", "-0.5", "2", "half", "solid"],
    "font-weight": ["bold", "700", "1001", "0", "500px", "blod", "semibold", "semi-bold", "extrabold"],
    "font-size": ["16px", "large", "larger", "math", "16", "-4px"],
    "gap": ["4px", "4px 8px", "-2px", "normal", "4px 8px 12px"],
    "margin-top": ["4px", "auto", "-4px", "anchor-size(width)", "4px 6px"],
    "border-top-width": ["thin", "4px", "-1px", "50%"],
    "outline-style": ["solid", "auto", "hidden", "none", "dashed"],
    "flex-grow": ["1", "1.5", "-1", "0"],
    "animation": ["fade 1s ease-in both", "none", "banana"],
    "filter": ["blur(2px)", "blur(2px) opacity(50%)", "banana", "progid:DXImageTransform.Microsoft.Blur()"],
    "transform": ["translateX(2px) rotate(3deg)", "banana", "none"],
    "position": ["sticky", "banana", "fixed", "absolut", "absolutee"],
    "color": ["red", "banana", "var(--x)", "light-dark(red, blue)"],
    "background": ["red", "linear-gradient(red, blue)", "linear-gradient(red blue)", "url(x.png), red", "4px"],
    "letter-spacing": ["normal", "0.02em", "-0.02em", "4px 6px"],
    "outline-width": ["thin", "4px", "-4px", "50%"],
    "outline-offset": ["4px", "-4px", "50%"],
    "flex-basis": ["content", "auto", "4px", "50%", "-4px"],
    "row-gap": ["normal", "4px", "-4px"],
    "overflow-wrap": ["break-word", "breakword", "break-wor", "anywhere"],
    "flex-wrap": ["nowrap", "no-wrap"],
    "text-transform": ["caps", "uppercase"],
    "content": ["hello"],
    "word-break": ["break-word", "auto-phrase"],
  },
};
for (const [thing, values] of Object.entries(SEED_MATRIX.tokens)) for (const value of values) add('seed', 'token', thing, value);
const SEED_PROPERTIES = {
  width: ['4px', 'calc(1px + 2px)', 'calc(1px + 2)', 'calc(1px+2px)', 'calc(100% - 4px)', 'min(1px, 50%)', 'max(1px 2px)', 'clamp(1px, 2px, 3px)',
    'calc(1px + 2s)', 'auto', 'banana', 'fit-content', 'fit-content(10px)', 'min-content', '-4px', '50%', 'var(--x)', 'var(--x, 4px)',
    'var(--x, red)', 'var(--spacing-4)', 'var(--color-accent)', 'calc(var(--spacing-4) * 2)', 'calc(var(--x, 2s) + 1px)', '4', '0', '4 px',
    'stretch', 'anchor-size(width)', 'calc-size(auto, size + 10px)'],
  'padding-top': ['4px', '-4px', 'auto', '4px 8px', 'var(--spacing-4)', 'calc(1px+2px)', '4px;', '"4px"', '4 px'],
  'aspect-ratio': ['16/9', '16 / 9', 'auto', 'auto 16/9', '1.5', '0', '-1', '16:9', 'calc(16/9)', 'square', 'var(--x)', '16 9'],
  'grid-row': ['1', '1 / 3', 'span 2', 'auto', '1/3', 'span', 'banana', '-1'],
  'z-index': ['1', 'auto', '1.5', '-1', '999999', 'calc(1 + 2)', 'top'],
  'line-height': ['1.4', 'normal', '1.4em', '-1', '140%', 'tall'],
  'transition-duration': ['200ms', '0.2s', '200', '-200ms', '200ms, 100ms', 'fast'],
  display: ['flex', 'grid', 'flexbox', 'inline flex', 'block flow'],
  'border-radius': ['4px', '4px 8px', '4px / 8px', 'round', 'pill', '-4px', '50%', 'var(--radius-element)', 'var(--spacing-4)'],
  overflow: ['hidden', 'clip', 'scroll auto', 'hidden visible hidden'],
  'text-decoration-line': ['underline', 'underline overline', 'none', 'blink', 'underline underline', 'line'],
  cursor: ['pointer', 'hand', 'grab', 'url(x.png), auto'],
  opacity: ['0.5', '50%', '1.5', '-1', 'calc(0.5 + 0.2)', 'half', '.5', '0,5'],
  'font-weight': ['700', 'bold', '1001', '0', 'bolder', '650', '400.5', 'heavy', 'semibold'],
  'font-size': ['16px', 'larger', '-1px', '1rem', 'big', 'medium'],
  gap: ['4px', '4px 8px', 'normal', '-4px', '4px 8px 12px'],
  'margin-top': ['-4px', 'auto', '4px', '4px 8px', 'var(--spacing-4)'],
  'border-top-width': ['thin', '4px', '-1px', '50%'],
  'outline-style': ['auto', 'solid', 'hidden', 'none', 'dashed solid'],
  'flex-grow': ['1', '-1', '1.5', 'auto'],
  animation: ['spin 1s linear infinite', 'none', '1s'],
  filter: ['blur(4px)', 'blur(4px) brightness(1.2)', 'blur(-4px)', 'banana(1)'],
  transform: ['rotate(45deg)', 'translateX(4px) scale(1.2)', 'rotate(45)'],
  position: ['relative', 'absolute', 'sticky', 'fixed', 'absolut'],
  color: ['red', 'banana', 'linear-gradient(red, blue)', 'var(--spacing-4)'],
  background: ['red', 'linear-gradient(red, blue)', 'url(x.png), red', 'banana', '4px'],
  'letter-spacing': ['0.02em', '-0.02em', 'normal', 'wide'],
  'outline-width': ['2px', 'thin', '-2px', '50%'],
  'outline-offset': ['2px', '-2px', 'auto'],
  'flex-basis': ['auto', '100px', 'content', '-1px', '50%'],
  'row-gap': ['4px', 'normal', '-4px'],
  'overflow-wrap': ['anywhere', 'break-word', 'normal', 'break-all'],
  'flex-wrap': ['wrap', 'nowrap'],
  'text-transform': ['uppercase', 'capitalize'],
  content: ['"x"'],
  'word-break': ['break-all', 'break-word'],
};
for (const [thing, values] of Object.entries(SEED_PROPERTIES)) for (const value of values) add('seed', 'property', thing, value);
for (const [thing, values] of Object.entries(SEED_MATRIX.properties)) for (const value of values) add('seed', 'property', thing, value);

// token: every Core token, its own default and a value of every kind.
const TOKEN_VALUES = [
  'banana', 'inherit', 'initial', 'unset', 'var(--x)', 'var(--x, 4px)', 'var(--x, red)', 'var(--x,)', 'var(--nope)', 'var(--spacing-4)',
  'var(--color-accent)', 'var(--duration-fast)', 'var(--font-weight-bold)', 'var(--shadow-low)', '4px', '-4px', '0', '1.4', '50%', '400ms',
  'red', '#ff0000', 'calc(1px + 2px)', 'calc(1px+2px)', 'calc(1px + 2)', '4px;', '4px !important', '"4px"', '4 px', 'NaN', 'none',
  'normal', '0 1px 2px red', 'ease-in-out', 'Inter, sans-serif', 'light-dark(red, blue)', 'env(safe-area-inset-top)', 'min(1px, 2px)',
  'calc(var(--spacing-4) * 2)', 'bold', '1e3', 'solid', '<length>', 'rgb(1 2 3 / 50%)', 'transparent',
];
for (const [token, value] of Object.entries(tokenDefaults)) {
  add('token', 'token', token, String(value));
  for (const v of TOKEN_VALUES) add('token', 'token', token, v);
}

// tokenDeep: one token per kind, its grammar edges.
const TOKEN_DEEP = {
  '--spacing-4': ['0', '0px', '1rem', '1REM', '1.rem', '.5rem', '1e1px', '+1px', '4vh', '4dvh', '4cqi', '4q', '4in', '4pc', '4ch', '4lh',
    '4rlh', '4vmin', '4x', '4pxx', '4 rem', '4,5px', '4.5.5px', 'auto', 'thin', 'medium', 'calc(4)', 'calc(4px)', 'abs(-4px)',
    'sign(-4px)', 'calc(4px * sign(-1))', 'mod(10px, 3px)', 'rem(10px, 3px)', 'hypot(3px, 4px)', 'calc(log(2) * 1px)', 'calc(exp(1) * 1px)',
    'atan2(1px, 1px)', 'calc(atan2(1px, 1px) * 1px)', 'calc(1px + 1deg)', 'calc(1% * 1%)', 'calc((1px + 2px) * 2)', 'calc((1px + 2) * 2)',
    'min()', 'max(1px)', 'clamp(1px, 2px)', 'calc(1px * var(--x, 2))', 'calc(var(--x, 1px) * var(--y, 2px))', 'var(--spacing-8, var(--x, 4px))',
    'var(--x, var(--y, red))', 'var(--x, var(--y,))', 'var( --x )', 'VAR(--x)', 'var(--Spacing-8)', 'var(--spacing-80)', 'var(spacing-8)',
    'var(-spacing-8)', 'var(---spacing-8)', 'env(safe-area-inset-top, 4px)', 'env(banana)', '4px 8px', '1px,2px', '4px,', ',4px', '(4px)',
    "'4px'", '`4px`', '4px\\9', '4px }', '4px <', 'width: 4px', 'padding: 4px', 'spacing-4: 4px', '--spacing-4: 4px', 'dark: 4px',
    'hover: 4px', '４px', 'NaNpx', 'undefined', 'null', '1px/*c*/', 'compact', 'roomy', 'tight', 'more', 'less'],
  '--radius-element': ['4px', '-4px', 'round', 'pill', 'full', '50%', '9999px', 'calc(infinity * 1px)', '4px 8px', '4px / 8px', 'none',
    'var(--radius-container)', 'var(--spacing-4)', 'rounded-md', 'rounded-full', 'sm', 'md', 'lg'],
  '--border-width': ['1px', '0', 'thin', 'thick', '50%', 'calc(1px + 2%)', '-1px', '1', 'hairline', '0.5px'],
  '--focus-outline-offset': ['2px', '-2px', '50%', 'auto', '0'],
  '--focus-outline-width': ['2px', '50%', 'thin', '-2px'],
  '--focus-outline-style': ['solid', 'auto', 'hidden', 'none', 'dashed', 'banana', 'soild', 'double solid'],
  '--size-element-md': ['32px', '2rem', '-32px', 'auto', '50%', 'calc(1rem + 8px)'],
  '--font-weight-bold': ['700', '600', '1', '1000', '0', '-100', '700.5', 'bold', 'bolder', 'semibold', 'heavy', 'black', 'normal',
    'var(--font-weight-normal)', 'calc(500 + 100)', '700px', '7OO', '"700"', '700;', 'medium', 'regular', 'thin', 'light'],
  '--text-body-leading': ['1', '1.5', '0', '-1', '1.5em', '150%', '24px', '1.5rem', 'calc(1.5)', 'calc(var(--text-code-leading))',
    'var(--text-code-leading)', 'var(--spacing-4)', 'tall', '1,5', '1.5.'],
  '--text-display-1-leading': ['1.4em', 'normal', '1.2', '24px', '120%'],
  '--text-heading-1-size': ['2rem', '24px', 'larger', 'x-large', 'xx-large', 'xxx-large', '-1px', 'var(--font-size-2xl)', '200%', 'big'],
  '--font-size-base': ['14px', '0.875rem', '1em', '100%', 'medium', 'small', '-1px', 'calc(1rem - 2px)'],
  '--duration-fast': ['0', '0s', '0ms', '100ms', '0.1s', '.1s', '1s', '60s', '61s', '60000ms', '60001ms', '100', '-100ms', '100MS',
    '100 ms', '100msec', 'fast', 'slow', 'instant', 'calc(100ms * 2)', 'calc(100ms + 1s)', 'calc(100ms * 1ms)', 'var(--duration-slow)',
    'var(--spacing-4)', '100ms 200ms', '100ms, 200ms', 'infinite'],
  '--ease-standard': ['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out', 'step-start', 'step-end', 'steps(4)', 'steps(4, end)',
    'steps(4, jump-none)', 'steps(1, jump-none)', 'steps(0)', 'steps(2.5)', 'cubic-bezier(0.2, 0, 0, 1)', 'cubic-bezier(2, 0, 0, 1)',
    'cubic-bezier(0.2, 0, 0)', 'cubic-bezier(0.2 0 0 1)', 'linear(0, 0.5, 1)', 'linear(0, 0.25 75%, 1)', 'linear()', 'easeInOut',
    'ease-in-out-back', 'spring', 'bounce', '4px', 'var(--ease-exit)', 'var(--duration-fast)', 'ease, linear'],
  '--shadow-low': ['none', '0 1px 2px red', '0 1px 2px 3px red', 'inset 0 1px 2px red', '0 1px 2px red inset', '0 1px -2px red',
    '0 1px 2px red, 0 3px 4px blue', '0 1px 2px red,', 'red', '0 1px', '0', '1px', '0 1px 2px', '0 1px 2px 3px 4px red',
    '0 1px 2px var(--color-shadow)', '0 1px 2px var(--spacing-4)', '0 1px 2px light-dark(red, blue)', 'var(--shadow-med)',
    'var(--shadow-med), 0 1px 2px red', 'shadow-md', 'drop-shadow(0 1px 2px red)', '0 1px 2px rgba(0,0,0,.1)', '0px 1px 2px #0000001a'],
  '--font-family-body': ['Inter, sans-serif', 'Inter', 'sans-serif', '"Inter", sans-serif', "'Inter', sans-serif", 'Georgia serif',
    'sans serif', 'Inter 600, sans-serif', 'Inter, 16px', 'banana', '4px', 'Inter,', ', Inter', '"", serif', 'system-ui', 'ui-sans-serif',
    'math', 'emoji', '"sans-serif"', 'Inter.woff2', 'https://fonts.googleapis.com/css2?family=Inter', 'Inter:wght@400;600', 'var(--font-family-code)',
    'var(--spacing-4)', 'mono', 'system', 'serif, serif', 'Helvetica Neue, Arial', 'Segoe UI, Roboto'],
  '--color-accent': ['red', 'RED', 'rd', 'grsy', 'blu', '#0064e0', '#0064E0', '#06e', '#0064e080', '#0064e', '#gg0000', 'rgb(0 100 224)',
    'rgb(0, 100, 224)', 'rgba(0, 100, 224, 0.5)', 'rgb(0 100)', 'rgb(300, 0, 0)', 'hsl(210 100% 44%)', 'hsl(210, 100%, 44%)', 'hwb(210 0% 12%)',
    'lab(44 10 -60)', 'lch(44 60 270)', 'oklab(0.5 0 -0.1)', 'oklch(0.55 0.2 260)', 'color(display-p3 0 0.4 0.9)', 'color(xyz 1 1 1)',
    'color(banana 1 1 1)', 'color-mix(in srgb, red 50%, blue)', 'color-mix(in oklch, red, blue)', 'color-mix(red, blue)',
    'color-mix(in srgb, red 150%, blue)', 'light-dark(red, blue)', 'light-dark(red)', 'light-dark(red / blue)', 'light-dark(red; blue)',
    'red / blue', 'red, blue', 'red blue', 'transparent', 'currentColor', 'currentcolor', 'Canvas', 'AccentColor', 'inherit',
    'var(--color-info)', 'var(--color-info, red)', 'var(--color-info, 4px)', 'var(--spacing-4)', 'var(--x, red)', 'var(--x,)',
    'rgb(var(--x, 6px) 0 0)', 'color-mix(in srgb, var(--x, 4px) 50%, red)', 'linear-gradient(red, blue)', 'none', '4px',
    'from red', 'rgb(from red r g b)', 'oklch(from var(--color-info) l c h)', 'blue-500', 'bg-blue-500', '#ff000;', '"red"'],
};
for (const [token, values] of Object.entries(TOKEN_DEEP)) for (const v of values) add('tokenDeep', 'token', token, v);

// property: each CSS property the editor takes on a part.
const CSS_WIDE = ['inherit', 'initial', 'unset', 'revert', 'revert-layer', 'INHERIT'];
const GENERIC = [
  'banana', 'auto', 'none', 'normal', '0', '1', '1.5', '-1', '4px', '-4px', '50%', '200ms', '45deg', '2fr', '1.5em', '4 px', '4PX', '400',
  'red', '#ff0000', 'transparent', 'currentColor', 'light-dark(red, blue)', 'linear-gradient(red, blue)', 'url(x.png)',
  'var(--x)', 'var(--x, 4px)', 'var(--x, red)', 'var(--x,)', 'var(--spacing-4)', 'var(--color-accent)', 'var(--duration-fast)',
  'var(--nope)', 'var(spacing-4)', 'env(safe-area-inset-top)', 'calc(1px + 2px)', 'calc(1px+2px)', 'calc(1px + 2)', 'calc(2 * 3)',
  'min(1px, 2%)', '4px;', '4px !important', 'red /* c */', 'calc(1px + 2px', '"4px"', 'width: 4px', 'NaN', '<length>', '4px 8px',
  '1px solid red', 'none, none',
];
const typos = word => {
  if (word.length < 4) return [];
  const mid = Math.floor(word.length / 2);
  const swapped = word.slice(0, mid - 1) + word[mid] + word[mid - 1] + word.slice(mid + 1);
  return [...new Set([word.slice(0, -1), word + word.at(-1), swapped])].filter(t => t !== word);
};
// A CSS property that is also a dial's name (font) is that dial when set
// --on a part, not the property: it has no value verdict of its own here.
const properties = [...css.cssProperties()].sort().filter(property => !modules.tables.DIALS[property]);
for (const property of properties) {
  const keywords = (css.keywordsOf(property) ?? []).filter(k => /^[a-z][a-z0-9-]*$/.test(k));
  for (const keyword of keywords.slice(0, 4)) add('property', 'property', property, keyword);
  if (keywords[0]) {
    for (const typo of typos(keywords[0])) add('property', 'property', property, typo);
    add('property', 'property', property, `${property}: ${keywords[0]}`);
    add('property', 'property', property, keywords[0].toUpperCase());
  }
  for (const value of CSS_WIDE) add('property', 'property', property, value);
  for (const value of GENERIC) add('property', 'property', property, value);
}

// propertyDeep: layered and functional grammars, math edges.
const PROPERTY_DEEP = {
  background: ['url(a.png) no-repeat center / cover, linear-gradient(red, blue)', 'red, blue', 'linear-gradient(red, blue), red',
    'radial-gradient(circle, red, blue)', 'conic-gradient(red, blue)', 'repeating-linear-gradient(45deg, red 0 10px, blue 10px 20px)',
    'linear-gradient(to right, red 0%, blue 100%)', 'linear-gradient(red)', 'linear-gradient(45, red, blue)', 'linear-gradient(red blue)',
    'url(x.png) red', 'none, red', 'center / cover', 'red url(x.png)', 'var(--color-accent)', 'var(--spacing-4)', 'light-dark(red, blue)',
    'color-mix(in srgb, red, blue)', 'image-set("a.png" 1x, "b.png" 2x)', 'element(#x)', 'gradient(red)', 'lineer-gradient(red, blue)'],
  'background-image': ['none', 'url(x.png)', 'url(x.png), url(y.png)', 'linear-gradient(red, blue)', 'red', 'none, url(x.png)', 'url()'],
  'background-color': ['red', 'linear-gradient(red, blue)', 'red, blue', 'var(--spacing-4)', 'var(--x, 4px)', 'grsy', 'rgb(1 2)'],
  'background-position': ['center', 'left top', '10px 20px', 'right 10px bottom 20px', 'center center center', '50% 50%, 0 0'],
  'background-size': ['cover', 'contain', '100% auto', 'auto auto auto', '-10px', '10px 20px, cover'],
  'background-repeat': ['no-repeat', 'repeat-x', 'space round', 'repeat-xy', 'no-repeat, repeat'],
  'box-shadow': ['none', '0 1px 2px red', '0 1px 2px red, 0 3px 4px blue', 'inset 0 0 0 1px red', '0 1px -2px red', '0 1px 2px',
    '0 1px', 'red', '0 1px 2px 3px 4px red', '0 1px 2px red,', 'var(--shadow-low)', 'var(--shadow-low), 0 1px 2px red',
    '0 1px 2px var(--color-shadow)', '0 1px 2px var(--spacing-4)', 'shadow-md', 'none, 0 1px 2px red'],
  'text-shadow': ['none', '0 1px 2px red', '1px 1px red, 2px 2px blue', '0 1px 2px 3px red', 'inset 0 1px red'],
  transition: ['opacity 200ms ease', 'opacity 200ms, transform 300ms', 'all 0.2s', 'none', 'opacity 200', 'opacity fast',
    'all 200ms ease-in-out 50ms', 'opacity 200ms ease 50ms 60ms', 'opacity 200ms allow-discrete', 'width var(--duration-fast) var(--ease-standard)',
    'opacity 200ms,', 'opactiy 200ms', 'opacity -200ms'],
  'transition-property': ['opacity', 'opacity, transform', 'all', 'none', 'none, opacity', 'opactiy', '--x', 'banana'],
  'transition-timing-function': ['ease', 'steps(4, end)', 'cubic-bezier(0.2, 0, 0, 1)', 'cubic-bezier(2, 0, 0, 1)', 'linear(0, 1)', 'ease, linear', 'easeInOut'],
  'transition-delay': ['0s', '-100ms', '100ms, 200ms', '100'],
  animation: ['spin 1s linear infinite', 'spin 1s, fade 2s', 'none', 'spin', '1s spin', 'spin 1s infinite alternate both',
    'spin 1s steps(4) 2', 'spin -1s', 'spin 1s banana', 'spin 1s,'],
  'animation-name': ['spin', 'none', 'spin, fade', '"spin"', 'initial', '1spin'],
  'animation-duration': ['1s', 'auto', '-1s', '1s, 2s', '1'],
  'animation-iteration-count': ['infinite', '2', '-1', '1.5', 'infinite, 2'],
  'animation-timing-function': ['ease', 'steps(2, jump-none)', 'steps(1, jump-none)', 'linear(0, 1)'],
  'grid-template-columns': ['1fr 1fr', 'repeat(3, 1fr)', 'repeat(auto-fill, minmax(100px, 1fr))', 'repeat(auto-fit, minmax(0, 1fr))',
    '[a] 1fr [b] 2fr [c]', 'minmax(100px, 1fr) 2fr', 'subgrid', 'masonry', 'none', '100px auto', 'fit-content(100px) 1fr', 'repeat(3)',
    'repeat(0, 1fr)', '-1fr', '1fr,1fr', 'repeat(3, 1fr', '1 fr', 'minmax(1fr, 100px)', 'repeat(2, [a] 1fr)'],
  'grid-template-rows': ['auto 1fr auto', 'repeat(2, 100px)', 'masonry', 'min-content max-content'],
  'grid-template-areas': ['"a b" "c d"', '"a b" "c"', 'none', '"a . b"', 'a b', '"a b"'],
  'grid-template': ['"a b" 1fr / auto 1fr', 'none', '100px / 1fr 1fr', 'auto-flow / 1fr'],
  grid: ['auto-flow / 1fr 1fr', '"a" 100px / 1fr', 'none', 'auto-flow dense 100px / 1fr'],
  'grid-area': ['1 / 1 / 2 / 3', 'a', 'span 2 / span 3', '1 / 2 / 3 / 4 / 5', 'auto'],
  'grid-column': ['1 / -1', 'span 2', '1 / span 2', 'a / b', '0', 'span 0'],
  'grid-auto-flow': ['row', 'column dense', 'dense', 'row column'],
  'grid-auto-columns': ['100px', 'minmax(100px, auto)', '1fr 2fr', 'auto'],
  transform: ['none', 'rotate(45deg)', 'rotate(0.25turn)', 'translate(10px, 20px)', 'translate(10px 20px)', 'scale(1.2)', 'scale(1.2, 0.8)',
    'translate3d(1px, 2px, 3px)', 'matrix(1, 0, 0, 1, 0, 0)', 'matrix(1, 0, 0, 1)', 'perspective(100px) rotateY(45deg)', 'skew(10deg, 20deg)',
    'rotate(45deg) translateX(10px) scale(1.2)', 'rotate(45deg), scale(1.2)', 'rotate(45)', 'translatex(10px)', 'rotate(calc(45deg * 2))',
    'translateX(var(--spacing-4))', 'translateX(var(--x, 4px))', 'scale(var(--x, 2))', 'rotat(45deg)', 'rotate(45deg'],
  'transform-origin': ['center', 'top left', '50% 50%', '10px 20px 30px', 'center center center center'],
  rotate: ['45deg', 'x 45deg', '1 1 1 45deg', 'none', '45'],
  scale: ['1.2', '1.2 0.8', 'none', '120%', '-1', '1 2 3 4'],
  translate: ['10px', '10px 20px', '10px 20px 30px', 'none', '10px 20px 30%'],
  filter: ['none', 'blur(4px)', 'blur(4px) brightness(1.2) contrast(120%)', 'drop-shadow(0 1px 2px red)', 'grayscale(1)', 'hue-rotate(90deg)',
    'invert(100%)', 'opacity(50%)', 'saturate(2)', 'sepia(1)', 'url(#f)', 'blur(-4px)', 'blur(4)', 'blur(4px), brightness(1)',
    'brightness(-1)', 'blur(var(--spacing-4))', 'blur(var(--x, 4px))', 'blurr(4px)', 'drop-shadow(red)'],
  'backdrop-filter': ['blur(10px)', 'none', 'blur(10px) saturate(1.5)', 'blur(10)', 'glass'],
  'clip-path': ['none', 'circle(50%)', 'inset(10px round 4px)', 'polygon(0 0, 100% 0, 50% 100%)', 'ellipse(50% 25% at 50% 50%)',
    'path("M0 0 L10 10")', 'url(#c)', 'circle()', 'polygon(0 0)', 'margin-box', 'circle(50%) border-box'],
  'mask-image': ['none', 'linear-gradient(black, transparent)', 'url(m.svg)', 'url(m.svg), none'],
  'border-image': ['url(b.png) 30 round', 'none', 'linear-gradient(red, blue) 1', 'url(b.png) 30 / 10px / 5px stretch'],
  border: ['1px solid red', 'none', '1px solid', 'solid', 'red', '1px', '1px solid red blue', 'thin dashed var(--color-border)',
    '1px solid var(--spacing-4)', 'var(--border-width) solid red', 'solid 1px red', '1px soild red', '1px solid rd'],
  'border-color': ['red', 'red blue', 'red blue green yellow', 'red blue green yellow purple', 'linear-gradient(red, blue)', 'var(--spacing-4)'],
  'border-style': ['solid', 'solid dashed', 'soild', 'hidden', 'solid dashed dotted double groove'],
  'border-width': ['1px', 'thin medium thick', '-1px', '1px 2px 3px 4px 5px', '50%'],
  outline: ['2px solid red', 'none', 'auto', '2px auto red', 'red solid 2px', '2px hidden red', '2px solid var(--focus-outline-color)'],
  'font-family': ['Inter, sans-serif', 'Georgia serif', 'sans serif', 'Inter 600, sans-serif', 'mono', 'system', 'rounded', 'segoe', 'courier',
    'comic', 'tahoma', 'serif', 'Mono', '"Inter"',
    'Inter,', 'Inter.woff2', 'Inter:wght@400;600', '4px', 'var(--font-family-code)', 'banana', 'serif', '"serif"', 'Helvetica Neue'],
  'font-variant-numeric': ['tabular-nums', 'tabular-nums slashed-zero', 'tabular-nums proportional-nums', 'normal'],
  'font-feature-settings': ['"liga" 1', '"liga", "kern"', 'normal', 'liga'],
  'font-variation-settings': ['"wght" 600', 'normal', 'wght 600'],
  'letter-spacing': ['0.02em', '-0.02em', 'normal', '2', '1px 2px', 'tight', 'var(--spacing-4)'],
  'line-height': ['1.4', 'normal', '1.4em', '24px', '140%', '-1', 'var(--text-body-leading)', 'calc(1em + 4px)', 'calc(1.4 + 1px)'],
  'font-size': ['16px', 'calc(1rem + 1vw)', 'clamp(1rem, 2vw, 2rem)', 'clamp(1rem, 2vw)', 'min(1rem, 2s)', 'larger', 'xxx-large', 'math'],
  width: ['calc(100% - 2 * var(--spacing-4))', 'calc(100% - var(--x, 4px))', 'calc(100%-4px)', 'calc(100% -4px)', 'calc(100% - 4)',
    'min(100%, 600px)', 'max(50%, 300px, 10vw)', 'clamp(200px, 50%, 600px)', 'clamp(200px, 50%)', 'min(100%,600px)', 'calc(1px * 2 / 4)',
    'calc(10% + 2vw - 1rem)', 'calc((100% - 2rem) / 3)', 'calc(100% / 3 - 1rem)', 'calc(1px / 2px)', 'calc(1px * 2px)', 'calc(1px + 1s)',
    'calc(1px + 1deg)', 'calc(1 + 1)', 'round(up, 10.5px, 1px)', 'round(10.5px)', 'mod(10px, 3px)', 'calc(sin(30deg) * 100px)',
    'calc(infinity * 1px)', 'calc(-infinity * 1px)', 'calc(NaN * 1px)', 'calc(1px * e)', 'calc(  1px+2px  )', 'calc(1px +2px)',
    'calc(1px+ 2px)', 'calc(1px - - 2px)', 'calc(2*3px)', 'calc(2 *3px)', 'min(1px + 2px)', 'min(1px+2px, 3px)', 'max(1px,2px)'],
  margin: ['0 auto', '-4px', '4px 8px 12px 16px', '4px 8px 12px 16px 20px', 'auto auto', 'var(--spacing-4) auto', 'calc(-1 * var(--spacing-4))'],
  padding: ['4px', '4px 8px', '4px 8px 12px 16px', '4px 8px 12px 16px 20px', '-4px', 'auto', '4px;', '4px; margin: 2px', 'var(--spacing-4) var(--spacing-8)',
    'calc(var(--spacing-4) + 2px)', 'var(--color-accent)', 'var(--duration-fast)', 'padding: 4px', 'margin: 4px', '4 8', '4px,8px'],
  inset: ['0', '0 auto', '10px 20px 30px 40px', 'auto', '-10px'],
  'object-position': ['center', 'left top', '50% 50%', 'center center center'],
  'will-change': ['transform', 'transform, opacity', 'auto', 'scroll-position', 'will-change', 'all'],
  'touch-action': ['manipulation', 'pan-x pan-y', 'none', 'pan-x pan-left', 'auto'],
  contain: ['layout paint', 'strict', 'content', 'size layout style paint', 'layout layout'],
  'container-type': ['inline-size', 'size', 'normal', 'block-size'],
  container: ['sidebar / inline-size', 'sidebar', 'none', '/ inline-size'],
  'scroll-snap-type': ['x mandatory', 'both proximity', 'none', 'mandatory x'],
  'text-decoration': ['underline', 'underline dotted red', 'none', 'underline 2px', 'underline red solid 2px', 'blink'],
  'text-underline-offset': ['2px', 'auto', '10%', '-2px'],
  'list-style': ['none', 'disc inside', 'square url(x.png)', 'decimal-leading-zero outside'],
  content: ['"x"', 'none', 'normal', 'counter(x)', '"a" "b"', 'attr(data-x)', 'url(x.png)', 'x', '"x" / "alt"'],
  quotes: ['auto', 'none', '"«" "»"', '"«"'],
  cursor: ['pointer', 'hand', 'url(x.png), auto', 'url(x.png) 4 4, pointer', 'url(x.png)', 'grab', 'grabbing', 'zoom-in', '-webkit-grab'],
  display: ['flex', 'inline-flex', 'grid', 'contents', 'flow-root', 'inline flow-root', 'block flex', 'list-item', 'block list-item', 'table-cell',
    'box', '-webkit-box', 'flexbox', 'inline-box', 'run-in', 'ruby', 'block block'],
  'white-space': ['nowrap', 'pre-wrap', 'break-spaces', 'collapse', 'no-wrap', 'preserve nowrap'],
  'text-wrap': ['balance', 'pretty', 'nowrap', 'wrap balance', 'stable'],
  'overflow-wrap': ['anywhere', 'break-word', 'break-all'],
  'word-wrap': ['break-word', 'anywhere', 'normal'],
  'text-overflow': ['ellipsis', 'clip', '"…"', 'ellipsis ellipsis', 'fade'],
  'line-clamp': ['3', 'none', '3 "…"', '-1'],
  'vertical-align': ['middle', 'baseline', '-2px', '10%', 'center'],
  'z-index': ['1', 'auto', '-1', '1.5', '2147483647', '99999999999', 'calc(1 + 1)', 'var(--x, 10)', 'top'],
  opacity: ['0.5', '50%', '1.5', '-0.5', 'calc(1 - 0.5)', 'var(--x, 0.5)', '.5', '0,5', '05'],
  'aspect-ratio': ['16 / 9', '16/9', '1', 'auto 1 / 1', '1 / 1 auto', '0 / 1', '1 / 0', '-1 / 1', '16:9', 'calc(16 / 9)'],
  order: ['1', '-1', '1.5', 'first', '0'],
  'flex-shrink': ['0', '1', '-1', '0.5'],
  flex: ['1', '1 1 auto', '0 0 100px', 'none', 'auto', '1 1 1 auto', '1px 1'],
  'flex-flow': ['row wrap', 'column', 'wrap row', 'row row'],
  'align-items': ['center', 'flex-start', 'start', 'safe center', 'baseline', 'last baseline', 'middle', 'centre'],
  'justify-content': ['space-between', 'center', 'stretch', 'left', 'space-around space-between', 'between'],
  'place-items': ['center', 'center start', 'center start end'],
  'text-align': ['center', 'start', 'justify', 'middle', 'match-parent'],
  'pointer-events': ['none', 'auto', 'visiblePainted', 'all', 'click'],
  'user-select': ['none', 'text', 'all', 'contain', 'auto'],
  appearance: ['none', 'auto', 'button', 'textfield', 'menulist-button'],
  resize: ['none', 'both', 'vertical', 'block'],
  'accent-color': ['red', 'auto', 'var(--color-accent)', 'banana'],
  'caret-color': ['red', 'auto', 'transparent'],
  fill: ['red', 'none', 'currentColor', 'context-fill', 'url(#g)', 'url(#g) red', 'var(--spacing-4)'],
  stroke: ['red', 'none', 'currentColor', 'url(#g)'],
  'stroke-width': ['2', '2px', '-1', '10%'],
  'stroke-dasharray': ['4 2', '4, 2', 'none', '4px 2px 1px', '-1'],
  'scrollbar-color': ['red blue', 'auto', 'red', 'dark'],
  'scrollbar-width': ['thin', 'none', 'auto', '8px'],
  'color-scheme': ['light dark', 'dark', 'normal', 'only light', 'light only', 'auto'],
  'mix-blend-mode': ['multiply', 'normal', 'plus-lighter', 'plus-darker', 'add'],
  isolation: ['isolate', 'auto'],
  'view-transition-name': ['hero', 'none', 'auto', 'match-element'],
  'transition-behavior': ['allow-discrete', 'normal', 'normal, allow-discrete'],
  'interpolate-size': ['allow-keywords', 'numeric-only'],
  'field-sizing': ['content', 'fixed'],
  'position-area': ['top', 'top left', 'span-all bottom', 'center'],
  'anchor-name': ['--a', 'none', '--a, --b', 'a'],
  'text-box': ['trim-both cap alphabetic', 'normal', 'trim-start'],
  'corner-shape': ['round', 'squircle', 'superellipse(2)', 'bevel notch', 'scoop'],
  zoom: ['1', '150%', 'normal', 'reset', '-1'],
};
for (const [property, values] of Object.entries(PROPERTY_DEEP)) for (const v of values) add('propertyDeep', 'property', property, v);

// types: css-tree's verdict on one value of a CSS type, as the fixed
// editor's matchType gives it (math typed, each var() standing for values).
const TYPES = ['color', 'length', 'length-percentage', 'number', 'integer', 'percentage', 'time', 'angle', 'easing-function'];
const TYPE_VALUES = [...new Set([
  ...TOKEN_DEEP['--color-accent'], ...TOKEN_DEEP['--spacing-4'], ...TOKEN_DEEP['--duration-fast'], ...TOKEN_DEEP['--ease-standard'],
  ...SEED[0][1], '1', '1.5', '-1', '0', '50%', '45deg', '0.25turn', '1e3', 'calc(1 + 2)', 'calc(1% + 1px)', 'calc(1deg * 2)',
  'calc(1s / 2)', 'min(1, 2)', 'round(2.5)', 'calc(2.5)', 'abs(-1)', 'sign(-1px)', 'calc(10 / 3)', 'calc(1 / 0)',
  'rgb(calc(255) 0 0)', 'rgb(calc(255px) 0 0)', 'rgb(var(--x) 0 0)', 'hsl(calc(10deg * 2) 50% 50%)', 'oklch(0.5 calc(0.1 * 2) 120)',
  'color-mix(in srgb, var(--x), red)', 'light-dark(var(--x), red)', 'rgb(1 2 3 / calc(50%))', 'color-mix(in srgb, red calc(50%), blue)',
])];
const types = TYPES.map(type => [type, TYPE_VALUES.filter(value => css.matchType(type, value) != null)]);

// ---------------------------------------------------------------------------
// Run every case; a control sample again in the intact project.
const started = Date.now();
const results = [];
let index = 0;
for (const row of cases) {
  const result = await oracleSet(broken, brokenFiles, row);
  results.push(result);
  if (++index % 2000 === 0) console.log(`${index}/${cases.length} in ${Math.round((Date.now() - started) / 1000)}s`);
}
restore(broken, brokenFiles);
const control = {checked: 0, agreed: 0, built: 0, disagreements: []};
for (let at = 0; at < cases.length; at += 211) {
  const row = cases[at];
  const fresh = await oracleSet(intact, intactFiles, row);
  restore(intact, intactFiles);
  const probed = results[at];
  control.checked++;
  if (fresh.built) control.built++;
  const same = fresh.accepted === probed.accepted &&
    (fresh.accepted || (fresh.message === probed.message && JSON.stringify(fresh.suggestions) === JSON.stringify(probed.suggestions)));
  if (same) control.agreed++;
  else control.disagreements.push({row, probed, fresh});
}
if (control.disagreements.length) {
  console.error(JSON.stringify(control.disagreements, null, 2));
  throw new Error(`${control.disagreements.length} control cases differ between the unbuilt and built projects`);
}

// ---------------------------------------------------------------------------
// Encode: one group per family, source and thing; each case is
// [value, line, repair?] with line 0 for accepted, else the first line with
// "§v" for each "<value>" and "§t" for the thing (round-trip checked).
function encodeLine(line, thing, value) {
  if (line.includes('§')) return line;
  let encoded = line;
  if (value.length >= 2) encoded = encoded.split(`"${value}"`).join('"§v"');
  if (thing.length >= 3) encoded = encoded.split(thing).join('§t');
  return encoded;
}
function decodeLine(line, thing, value) {
  return line.split('§t').join(thing).split('"§v"').join(`"${value}"`);
}
const groups = new Map();
const counts = {cases: cases.length, accepted: 0, refused: 0, repaired: 0};
const families = {};
for (const [at, row] of cases.entries()) {
  const result = results[at];
  const key = `${row.family}\0${row.source}\0${row.thing}`;
  if (!groups.has(key)) groups.set(key, {f: row.family, s: row.source === 'token' ? 0 : 1, thing: row.thing, cases: []});
  families[row.family] = (families[row.family] ?? 0) + 1;
  if (result.accepted) {
    counts.accepted++;
    groups.get(key).cases.push([row.value, 0]);
    continue;
  }
  counts.refused++;
  let line = encodeLine(result.message, row.thing, row.value);
  if (decodeLine(line, row.thing, row.value) !== result.message) line = result.message;
  if (decodeLine(line, row.thing, row.value) !== result.message) throw new Error(`line does not round-trip: ${result.message}`);
  const repair = repairOf(row, result.suggestions);
  if (repair != null) counts.repaired++;
  groups.get(key).cases.push(repair == null ? [row.value, line] : [row.value, line, repair]);
}
const artifact = {
  meta: {
    schema: 'oracle-values-v1',
    oracle: oracleVersion,
    commit: oracleCommit,
    generator: 'scripts/theme-editor-oracle-values.mjs',
    part: PART,
    base: 'neutral',
    ...counts,
    families,
    properties: properties.length,
    control: {checked: control.checked, agreed: control.agreed, built: control.built},
    semantics: {
      groups: 'One group per family f (seed, token, tokenDeep, property, propertyDeep), source s (0 a design token for the whole theme, 1 a CSS property set --on the part meta.part) and thing. Each case is [value, line, repair?].',
      line: '0 when the fixed `set` takes the value (every check before the build passes); else the refusal\'s first line without "Nothing was changed.", with "§t" for the thing and "§v" in "§v" for the value (decode §t first, then "§v").',
      repair: 'The value of the refusal\'s first suggestion as the set command shows it, when that suggestion is a `set probe` of the same thing with the same scope; absent otherwise.',
      control: 'Every 211th case was run again in an intact project (accepted ones built); all agreed with the unbuilt run.',
      tokenDefaults: 'Core 0.7.17 tokenDefaults as the fixed editor reads them (ctx.project.core.tokenDefaults): the token table a replay compiles against.',
      cssProperties: 'The CSS property names the fixed editor takes on a part (cssProperties()).',
      types: 'matchType(type, value) for each listed value: matches[type] lists the values css-tree takes as one value of that type.',
      dials: 'A CSS property that is also a dial (font) is that dial with --on, so it has no property cases.',
    },
  },
  tokenDefaults,
  cssProperties: [...css.cssProperties()].sort(),
  types: {values: TYPE_VALUES, matches: Object.fromEntries(types)},
  groups: [...groups.values()],
};
fs.writeFileSync(out, `${JSON.stringify(artifact)}\n`);
console.log(`wrote ${path.relative(repositoryRoot, out)}: ${counts.cases} cases (${counts.refused} refused, ${counts.repaired} with a repair) in ${Math.round((Date.now() - started) / 1000)}s; control ${control.agreed}/${control.checked} (${control.built} built)`);

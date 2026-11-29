// Direct-value property grammar checks for the Astryx theme editor.
import {createRequire} from 'node:module';
import {analyzeEditorMath, cssLengthUnit, editorMathKindOfValue, editorMathSpacingCorrection} from './theme-editor-calc-validation.mjs';
import {colorAsCssReads, editorFixedOpaqueColor, isColorValue, readColor, splitTop, typoDistance, typoNear, typoOf, typoLimit} from './theme-editor-css-color.mjs';


/**
 * css-tree 3.2.1 and the current specifications' patches
 * (@csstools/css-syntax-patches-for-csstree 1.1.6), the versions the fixed
 * Astryx 0.7.17 CLI pins, resolved from this repository's own
 * dependencies. `lexer` is css-tree's own grammar, as the fixed editor's
 * matchValue and matchType read it; `patchedLexer` carries the patches, as
 * its range reading does.
 */
let cssTreeSupportCache;
function cssTreeSupport() {
  if (cssTreeSupportCache !== undefined) return cssTreeSupportCache;
  try {
    const require = createRequire(import.meta.url);
    const tree = require('css-tree');
    const patches = require('@csstools/css-syntax-patches-for-csstree').next;
    cssTreeSupportCache = {
      tree,
      lexer: tree.lexer,
      patchedLexer: tree.fork(patches).lexer,
      definitionSyntax: tree.definitionSyntax,
    };
  } catch {
    cssTreeSupportCache = null;
  }
  return cssTreeSupportCache;
}

/** The MDN property data css-tree reads, at the version css-tree pins. */
let mdnPropertiesCache;
function editorMdnProperties() {
  mdnPropertiesCache ??= createRequire(createRequire(import.meta.url).resolve('css-tree'))('mdn-data/css/properties.json');
  return mdnPropertiesCache;
}

/**
 * Properties browsers ship that MDN does not list yet (Chrome experiments):
 * a theme may set them on a part; they have no grammar to match. Astryx
 * 0.7.17 NOT_IN_MDN_YET (api/theme-edit/_css.mjs).
 */
const CSS_PROPERTIES_NOT_IN_MDN_YET = [
  'border-shape', 'flex-line-count', 'frame-sizing', 'link-parameters', 'path-length', 'scroll-axis-lock', 'text-fit',
  'timeline-trigger-activation-range', 'timeline-trigger-activation-range-end', 'timeline-trigger-activation-range-start',
  'timeline-trigger-active-range', 'timeline-trigger-active-range-end', 'timeline-trigger-active-range-start',
  'view-transition-scope', 'window-drag',
];

/**
 * The standard CSS property names a theme may set on a part, as Astryx
 * 0.7.17 cssProperties reads them: every unprefixed property css-tree's MDN
 * data lists (one MDN marks obsolete only when the current specifications
 * still define it), and the ones MDN does not list yet.
 */
let cssPropertyNamesCache;
export function editorCssProperties() {
  if (cssPropertyNamesCache) return cssPropertyNamesCache;
  const support = cssTreeSupport();
  if (!support) return (cssPropertyNamesCache = new Set(CSS_PROPERTIES_NOT_IN_MDN_YET));
  const mdn = editorMdnProperties();
  const current = createRequire(import.meta.url)('@csstools/css-syntax-patches-for-csstree').next.properties;
  cssPropertyNamesCache = new Set([
    ...Object.keys(support.lexer.properties).filter(name =>
      !name.startsWith('-') && mdn[name] && (mdn[name].status !== 'obsolete' || name in current)),
    ...CSS_PROPERTIES_NOT_IN_MDN_YET,
  ]);
  return cssPropertyNamesCache;
}

/**
 * A property's initial value as MDN gives it, when that is a CSS value the
 * property takes; null otherwise. Astryx 0.7.17 initialOf.
 */
function editorInitialOf(property) {
  if (!cssTreeSupport()) return null;
  const initial = editorMdnProperties()[property]?.initial;
  if (Array.isArray(initial)) return initial[0] ? editorInitialOf(initial[0]) : null;
  return typeof initial === 'string' && !/^[a-z]+[A-Z]\w*$/.test(initial) && cssTreeValueMatches(property, initial, {range: false})
    ? initial
    : null;
}

/**
 * The word a value is labeled with and the rest (`margin: 8px`, `dark
 * mode: red`, `red state: hover`), or null. Astryx 0.7.17 valueLabel
 * (api/theme-edit/_check.mjs).
 */
export function editorValueLabel(value) {
  const modeLabel = /^\s*\{?\s*["']?(?:(light|dark)[\s_-]*mode|mode[\s_-]*(light|dark))["']?\s*[:=]\s*(.+?)\s*;?\s*\}?\s*$/i.exec(String(value));
  if (modeLabel) return {word: (modeLabel[1] ?? modeLabel[2]).toLowerCase(), rest: modeLabel[3].trim()};
  const trail = /^\s*(.+?)\s+(mode|theme|state|part|on|variant|size|when)\s*[:=]\s*([a-z][a-z0-9:-]*)\s*;?\s*$/i.exec(String(value));
  if (trail && !/[:=]/.test(trail[1])) {
    const flag = trail[2].toLowerCase();
    const word = trail[3].toLowerCase();
    if (/^(?:variant|size|when)$/.test(flag)) {
      return {word: 'when', rest: trail[1].trim(), when: flag === 'when' ? word : `${flag}:${word}`};
    }
    return {word, rest: trail[1].trim()};
  }
  const match = /^\s*\{?\s*["']?([a-zA-Z][a-zA-Z0-9 _-]*?|--[a-z0-9-]+)["']?\s*[:=]\s*(.+?)\s*;?\s*\}?\s*$/.exec(String(value));
  if (!match || /^https?$/i.test(match[1])) return null;
  const word = match[1].trim().replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[\s_]+/g, '-').toLowerCase();
  return {word, rest: match[2].trim().replace(/^"(.*)"\s*,?$/, '$1')};
}

/** Whether a label is the setting's own name. Astryx 0.7.17 ownLabel. */
export const editorOwnLabel = (thing, word) =>
  word === thing ||
  (thing === 'font' && word === 'font-family') ||
  (thing.startsWith('--font-family') && (word === 'font-family' || word === 'font')) ||
  (thing === 'text-size' && word === 'font-size');

/** What a var() or env() may stand for while the rest of a value is matched. */
const VAR_STANDS_FOR = ['0', '1px', '1ms', 'red', 'ease', 'serif', '0 0 red'];

/** var()/env() references as CSS function tokens, with where each starts. */
function cssVarReferences(value) {
  return [...String(value).matchAll(/(?<![\w.-])(?:var|env)\([^()]*(?:\([^()]*\)[^()]*)*\)/gi)]
    .map(match => ({at: match.index, text: match[0]}));
}

/** The grammar of a property in css-tree's data, or null. */
function cssPropertyGrammar(property) {
  const support = cssTreeSupport();
  return support?.lexer.properties[property]?.syntax ?? null;
}

/** A grammar as css-tree prints it, cut at a whole term when it is long. */
function cssGrammarText(syntax) {
  const support = cssTreeSupport();
  if (!support || !syntax) return null;
  const text = support.definitionSyntax.generate(syntax);
  if (text.length <= 120) return text;
  return `${text.slice(0, 120).replace(/\s*\|[^|]*$/, '')} | …`;
}

/** A property grammar without legacy -ms alternatives that accept any word. */
function standardCssSyntax(property) {
  const support = cssTreeSupport();
  const syntax = cssPropertyGrammar(property);
  if (!support || syntax?.type !== 'Group' || syntax.combinator !== '|') return null;
  const kept = syntax.terms.filter(term => !(term.type === 'Type' && /^-ms-/.test(term.name)));
  return kept.length && kept.length < syntax.terms.length
    ? kept.map(term => support.definitionSyntax.generate(term)).join(' | ')
    : null;
}


/** CSS math functions whose insides css-tree's grammar does not check. */
const CSS_MATH_FUNCTIONS = new Set([
  'calc', 'min', 'max', 'clamp', 'round', 'mod', 'rem', 'abs', 'sign',
  'pow', 'sqrt', 'hypot', 'log', 'exp', 'sin', 'cos', 'tan', 'asin',
  'acos', 'atan', 'atan2',
]);

const CSS_UNIT_TYPES = Object.fromEntries(Object.entries({
  length: ['px','em','rem','ex','rex','ch','rch','cap','rcap','ic','ric','lh','rlh','vw','vh','vi','vb','vmin','vmax','svw','svh','svi','svb','svmin','svmax','lvw','lvh','lvi','lvb','lvmin','lvmax','dvw','dvh','dvi','dvb','dvmin','dvmax','cqw','cqh','cqi','cqb','cqmin','cqmax','cm','mm','q','in','pt','pc'],
  time: ['s','ms'], angle: ['deg','grad','rad','turn'], frequency: ['hz','khz'], resolution: ['dpi','dpcm','dppx','x'],
}).flatMap(([type, units]) => units.map(unit => [unit, type])));

const CSS_TYPE_SAMPLES = {
  number: '1', percent: '1%', length: '1px', time: '1s', angle: '1deg',
  frequency: '1hz', resolution: '1dppx',
};

function addCssTypes(a, b) {
  if (a == null || b == null) return null;
  if (a === 'any') return b;
  if (b === 'any') return a;
  if (a === b) return a;
  const bare = type => type.replace(/%$/, '');
  if (a === 'number' || b === 'number') return null;
  if (a === 'percent') return `${bare(b)}%`;
  if (b === 'percent') return `${bare(a)}%`;
  return bare(a) === bare(b) ? `${bare(a)}%` : null;
}

/** The CSS type of a math function, or null when its arithmetic is unsound. */
function cssMathType(fn) {
  const leaf = node => {
    if (node.type === 'Number') return 'number';
    if (node.type === 'Percentage') return 'percent';
    if (node.type === 'Dimension') return CSS_UNIT_TYPES[node.unit.toLowerCase()] ?? null;
    if (node.type === 'Identifier') {
      const word = node.name.toLowerCase();
      if (['e', 'pi', 'infinity', '-infinity', 'nan'].includes(word)) return 'number';
      if (word === 'none' && fn.name.toLowerCase() === 'clamp') return 'any';
      return null;
    }
    if (node.type === 'Function') {
      const name = node.name.toLowerCase();
      if (name === 'var' || name === 'env') return 'any';
      return CSS_MATH_FUNCTIONS.has(name) ? cssMathType(node) : null;
    }
    if (node.type === 'Parentheses') return expression(node.children.toArray());
    return null;
  };
  const expression = nodes => {
    const items = nodes.filter(node => node.type !== 'WhiteSpace');
    if (!items.length) return null;
    const terms = [];
    let current;
    let operator = '';
    for (const node of items) {
      if (node.type === 'Operator') {
        const op = String(node.value).trim();
        if (current === undefined) return null;
        if (op === '+' || op === '-') {
          terms.push(current);
          current = undefined;
        } else operator = op;
        continue;
      }
      const type = leaf(node);
      if (current === undefined) current = type;
      else if (operator === '*') {
        current = current === 'number' ? type
          : type === 'number' ? current
          : current === 'any' || type === 'any' ? 'any' : null;
      } else if (operator === '/') current = type === 'number' || type === 'any' ? current : null;
      else return null;
      operator = '';
      if (current == null) return null;
    }
    if (current === undefined || operator) return null;
    terms.push(current);
    return terms.reduce((a, b) => addCssTypes(a, b));
  };
  const children = fn.children.toArray();
  const name = fn.name.toLowerCase();
  const args = [[]];
  for (const node of children) {
    if (node.type === 'Operator' && String(node.value).trim() === ',') args.push([]);
    else args[args.length - 1].push(node);
  }
  if (name === 'round' && args.length > 1 &&
      args[0].filter(node => node.type !== 'WhiteSpace').length === 1 &&
      ['nearest', 'up', 'down', 'to-zero'].includes(String(args[0].find(node => node.type === 'Identifier')?.name).toLowerCase())) {
    args.shift();
  }
  const types = args.map(expression);
  if (types.some(type => type == null)) return null;
  const isNumber = type => type === 'number' || type === 'any';
  switch (name) {
    case 'pow': return types.length === 2 && types.every(isNumber) ? 'number' : null;
    case 'sqrt': case 'exp': return types.length === 1 && isNumber(types[0]) ? 'number' : null;
    case 'log': return types.length <= 2 && types.every(isNumber) ? 'number' : null;
    case 'sin': case 'cos': case 'tan':
      return types.length === 1 && (isNumber(types[0]) || types[0] === 'angle') ? 'number' : null;
    case 'asin': case 'acos': case 'atan': return types.length === 1 && isNumber(types[0]) ? 'angle' : null;
    case 'atan2': return types.length === 2 && addCssTypes(types[0], types[1]) ? 'angle' : null;
    case 'sign': return types.length === 1 ? 'number' : null;
    case 'abs': case 'calc': return types.length === 1 ? types[0] : null;
    case 'mod': case 'rem': return types.length === 2 ? addCssTypes(types[0], types[1]) : null;
    case 'round': return types.length <= 2 ? types.reduce((a, b) => addCssTypes(a, b)) : null;
    default:
      if (name === 'clamp' && types.length !== 3) return null;
      return types.reduce((a, b) => addCssTypes(a, b));
  }
}

/**
 * A value with each outermost math function replaced by plain values of
 * its type, so the property grammar decides whether that type may stand
 * there. Null when a math function's arithmetic is unsound.
 */
function cssMathAsValues(ast) {
  const support = cssTreeSupport();
  if (!support) return null;
  const found = [];
  let sound = true;
  support.tree.walk(ast, {
    enter(node) {
      if (node.type !== 'Function' || !CSS_MATH_FUNCTIONS.has(node.name.toLowerCase())) return undefined;
      const type = cssMathType(node);
      if (type == null) sound = false;
      else if (type !== 'any') {
        found.push({
          text: support.tree.generate(node),
          samples: type.endsWith('%') ? [CSS_TYPE_SAMPLES[type.slice(0, -1)], '1%'] : [CSS_TYPE_SAMPLES[type] ?? ''],
        });
      }
      return support.tree.walk.skip;
    },
  });
  if (!sound || found.some(item => item.samples.some(sample => !sample))) return null;
  let out = [support.tree.generate(ast)];
  for (const item of found) {
    out = out.flatMap(value => item.samples.map(sample => value.replace(item.text, ` ${sample} `)));
  }
  return out.slice(0, 16);
}

/**
 * Whether css-tree's full property lexer accepts a value, with each var()
 * tried as ordinary values of several kinds. Returns false when css-tree is
 * unavailable; callers then keep the handwritten bounded matcher.
 */
function cssTreeValueMatches(property, value, {range = true} = {}) {
  const support = cssTreeSupport();
  if (!support) return false;
  const {lexer} = support;
  const {parse} = support.tree;
  value = String(value).trim();
  if (!value || /\\[09]\s*$/.test(value)) return false;
  // A color function holding var() is a color whatever the variable holds.
  for (let pass = 0; pass < 4; pass++) {
    const next = value.replace(
      /\b(?:color-mix|light-dark|rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/gi,
      text => (/\bvar\(/i.test(text) ? 'red' : text),
    );
    if (next === value) break;
    value = next;
  }
  const standard = standardCssSyntax(property);
  const refs = cssVarReferences(value);
  const matchAst = ast => standard ? lexer.match(standard, ast) : lexer.matchProperty(property, ast);
  const tryOne = text => {
    try {
      const ast = parse(text, {context: 'value'});
      const plain = cssMathAsValues(ast);
      return plain?.every(sample => {
        try {
          return !matchAst(parse(sample, {context: 'value'})).error;
        } catch {
          return false;
        }
      }) ? ast : null;
    } catch {
      return null;
    }
  };
  if (!refs.length) {
    try {
      return tryOne(value) != null && (!range || !cssTreeBelowRange(property, value));
    } catch {
      return false;
    }
  }
  if (refs.length === 1 && value.trim() === refs[0].text) {
    try {
      return parse(value, {context: 'value'}), true;
    } catch {
      return false;
    }
  }
  const standIn = stands => {
    let out = '';
    let last = 0;
    refs.forEach((reference, index) => {
      out += `${value.slice(last, reference.at)} ${stands[index]} `;
      last = reference.at + reference.text.length;
    });
    return out + value.slice(last);
  };
  const fill = stands => {
    if (stands.length === refs.length) {
      const text = standIn(stands);
      return tryOne(text) != null && (!range || !cssTreeBelowRange(property, text));
    }
    return VAR_STANDS_FOR.some(stand => fill([...stands, stand]));
  };
  if (refs.length > 3) {
    return VAR_STANDS_FOR.some(stand => {
      const text = standIn(refs.map(() => stand));
      return tryOne(text) != null && (!range || !cssTreeBelowRange(property, text));
    });
  }
  return fill([]);
}

/**
 * Whether css-tree's lexer accepts a value as one value of a CSS type
 * (`time`, `easing-function`, `length-percentage`, `number`, `color`),
 * never a list, with each math function typed and each var() tried as
 * ordinary values of several kinds. Astryx 0.7.17 matchType
 * (api/theme-edit/_css.mjs). Returns false when css-tree is unavailable.
 */
function cssTreeTypeMatches(type, value) {
  const support = cssTreeSupport();
  if (!support) return false;
  const {lexer} = support;
  const {parse} = support.tree;
  value = String(value).trim();
  if (!value || /\\[09]\s*$/.test(value)) return false;
  for (let pass = 0; pass < 4; pass++) {
    const next = value.replace(
      /\b(?:color-mix|light-dark|rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/gi,
      text => (/\bvar\(/i.test(text) ? 'red' : text),
    );
    if (next === value) break;
    value = next;
  }
  const refs = cssVarReferences(value);
  const tryOne = text => {
    try {
      const ast = parse(text, {context: 'value'});
      const plain = cssMathAsValues(ast);
      return plain?.every(sample => {
        try {
          return !lexer.matchType(type, parse(sample, {context: 'value'})).error;
        } catch {
          return false;
        }
      }) ? ast : null;
    } catch {
      return null;
    }
  };
  if (!refs.length) return tryOne(value) != null;
  if (refs.length === 1 && value.trim() === refs[0].text) {
    try {
      return parse(value, {context: 'value'}), true;
    } catch {
      return false;
    }
  }
  const standIn = stands => {
    let out = '';
    let last = 0;
    refs.forEach((reference, index) => {
      out += `${value.slice(last, reference.at)} ${stands[index]} `;
      last = reference.at + reference.text.length;
    });
    return out + value.slice(last);
  };
  const fill = stands => {
    if (stands.length === refs.length) return tryOne(standIn(stands)) != null;
    return VAR_STANDS_FOR.some(stand => fill([...stands, stand]));
  };
  if (refs.length > 3) {
    return VAR_STANDS_FOR.some(stand => tryOne(standIn(refs.map(() => stand))) != null);
  }
  return fill([]);
}

/** Astryx 0.7.17 matchType's verdict, for the color reader's `<color>` question. */
export const editorCssTypeMatches = cssTreeTypeMatches;

/**
 * A number, percentage or dimension as css-tree reads one exactly (never
 * `1.px`, which is two tokens), or null. Astryx 0.7.17 cssNumber
 * (foundation/color/css-color.mjs), with the handwritten reader as the
 * no-css-tree fallback.
 */
function editorCssNumber(value) {
  const support = cssTreeSupport();
  if (support) {
    let ast;
    try {
      ast = support.tree.parse(String(value).trim(), {context: 'value'});
    } catch {
      return null;
    }
    const nodes = ast.children?.toArray?.() ?? [];
    if (nodes.length !== 1) return null;
    const [node] = nodes;
    if (node.type === 'Number') return {value: Number(node.value), unit: ''};
    if (node.type === 'Percentage') return {value: Number(node.value), unit: '%'};
    if (node.type === 'Dimension') return {value: Number(node.value), unit: String(node.unit).toLowerCase()};
    return null;
  }
  const parsed = /^([+-]?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?)([a-z%]*)$/i.exec(String(value).trim());
  return parsed ? {value: Number(parsed[1]), unit: (parsed[2] ?? '').toLowerCase()} : null;
}

/** A value that is one var() alone, possibly with a fallback (Astryx 0.7.17 LONE_VAR). */
const LONE_VAR = /^var\(\s*--[\w-]+\s*(,[\s\S]*)?\)$/i;

/** The math functions whose type css-tree's grammar cannot read (Astryx 0.7.17 MATH_FUNCTION). */
const MATH_FUNCTION_TEST = /\b(calc|min|max|clamp|round|mod|rem|abs|sign|pow|sqrt|hypot|log|exp|sin|cos|tan|asin|acos|atan|atan2)\(/i;

/**
 * Whether a value reads as one CSS size for the token: a length in any CSS
 * unit, 0, a variable, env(), or calc()/min()/max()/clamp() with a length
 * inside; below zero only where the property takes it (an offset). Astryx
 * 0.7.17 isSize (api/theme-edit/_color.mjs).
 */
function editorIsSize(v, name = '') {
  const s = String(v).trim();
  if (s === '0') return true;
  const n = editorCssNumber(s);
  if (n && n.unit && cssTreeTypeMatches('length-percentage', s))
    return n.value >= 0 || /offset|tracking|letter-spacing|indent/.test(name);
  if (LONE_VAR.test(s)) return true;
  if (/^env\([a-z-]+(,[\s\S]*)?\)$/i.test(s)) return true;
  return MATH_FUNCTION_TEST.test(s) && cssTreeTypeMatches('length-percentage', s);
}

/**
 * Whether a value reads as a CSS number for the token: a weight is 1 to
 * 1000 or a weight keyword; a line height is a number, length or
 * percentage of 0 or more, or `normal`. Astryx 0.7.17 isNumber.
 */
function editorIsNumber(v, name = '') {
  const s = String(v).trim();
  if (LONE_VAR.test(s)) return true;
  const n = editorCssNumber(s);
  if (/weight/.test(name))
    return (
      editorKeywordsOf('font-weight').includes(s.toLowerCase()) ||
      (n?.unit === '' && n.value >= 1 && n.value <= 1000) ||
      (MATH_FUNCTION_TEST.test(s) && cssTreeTypeMatches('number', s))
    );
  if (/leading|line-height/.test(name))
    return (
      s === 'normal' ||
      (n != null && ['', 'px', 'rem', 'em', '%'].includes(n.unit) && n.value >= 0) ||
      (MATH_FUNCTION_TEST.test(s) && cssTreeTypeMatches('length-percentage', s)) ||
      (MATH_FUNCTION_TEST.test(s) && cssTreeTypeMatches('number', s))
    );
  return n?.unit === '';
}

/**
 * Whether a value is a time the browser takes, at most a minute and never
 * negative (the grammar has no range). Astryx 0.7.17 isTime.
 */
function editorIsTime(value) {
  const support = cssTreeSupport();
  const s = String(value).trim();
  if (!support) return duration(s.toLowerCase(), 60_000);
  let ast;
  try {
    if (!cssTreeTypeMatches('time', s)) return false;
    ast = support.tree.parse(s, {context: 'value'});
  } catch {
    return false;
  }
  return cssNumbersIn(ast).every(
    n => !['s', 'ms'].includes(n.unit) || (n.value >= 0 && n.value * (n.unit === 's' ? 1000 : 1) <= 60_000),
  );
}

/**
 * Whether a value is an easing the browser takes: steps() needs at least
 * one step, and two with `jump-none`. Astryx 0.7.17 isEasing.
 */
function editorIsEasing(value) {
  const support = cssTreeSupport();
  const s = String(value).trim().toLowerCase();
  if (!support) return easing(s);
  let ast;
  try {
    if (!cssTreeTypeMatches('easing-function', s)) return false;
    ast = support.tree.parse(s, {context: 'value'});
  } catch {
    return false;
  }
  const count = cssNumbersIn(ast).find(n => n.fn === 'steps');
  return !count || count.value >= (/jump-none/i.test(s) ? 2 : 1);
}

/**
 * Whether a value is a shadow list: the grammar has no range for the blur
 * (the third length), which is never negative. Astryx 0.7.17 isShadow.
 */
function editorIsShadow(value) {
  const s = String(value).trim().toLowerCase();
  if (!cssTreeSupport()) return shadows(s);
  if (!cssTreeValueMatches('box-shadow', s, {range: false})) return false;
  return splitTop(s, ',').every(layer => {
    const lengths = splitTop(layer.trim(), ' ').filter(word =>
      /^[+-]?\d*\.?\d+[a-z]*$/i.test(word),
    );
    return !(lengths[2] ?? '').startsWith('-');
  });
}

/** Numeric atoms in a parsed css-tree value, each with the math function it sits in (Astryx 0.7.17 numbersIn). */
function cssNumbersIn(ast) {
  const support = cssTreeSupport();
  const out = [];
  if (!support) return out;
  const fns = [];
  support.tree.walk(ast, {
    enter(node) {
      if (node.type === 'Function') fns.push(node.name.toLowerCase());
      if (node.type === 'Dimension' || node.type === 'Number' || node.type === 'Percentage') {
        out.push({
          value: Number(node.value),
          unit: node.type === 'Percentage' ? '%' : (node.unit ?? '').toLowerCase(),
          fn: fns.at(-1) ?? null,
        });
      }
    },
    leave(node) {
      if (node.type === 'Function') fns.pop();
    },
  });
  return out;
}

/**
 * Whether a grammar match is still below a range css-tree's unpatched data
 * does not carry: negative line widths, negative durations, and numbers the
 * patched current grammar ranges at zero or more.
 */
function cssTreeBelowRange(property, value) {
  const support = cssTreeSupport();
  if (!support) return false;
  let ast;
  try {
    ast = support.tree.parse(value, {context: 'value'});
  } catch {
    return false;
  }
  const matched = support.lexer.matchProperty(property, ast);
  if (matched.error || !matched.matched) return false;
  let below = false;
  const visit = (match, inWidth) => {
    const here = inWidth || (match.syntax?.type === 'Type' && match.syntax.name === 'line-width');
    if (here && typeof match.token === 'string' && match.token.startsWith('-')) below = true;
    for (const child of match.match ?? []) visit(child, here);
  };
  visit(matched.matched, false);
  const numbers = cssNumbersIn(ast);
  if (/-duration$/.test(property) && numbers.some(n => n.value < 0 && ['s', 'ms'].includes(n.unit))) return true;
  if (!below && numbers.some(n => n.value < 0)) {
    try {
      const positive = support.tree.parse(String(value).replace(/(^|[\s(,/])-(?=\.?\d)/g, '$1'), {context: 'value'});
      below = Boolean(support.patchedLexer.matchProperty(property, ast).error) &&
        !support.patchedLexer.matchProperty(property, positive).error;
    } catch {
      // Keep the grammar verdict when the range comparison cannot parse.
    }
  }
  return below;
}

/**
 * Copy-paste debris removed before a value is judged: a leading `=` or
 * `:`, trailing comma runs, an unmatched quote at either end, one extra
 * closing parenthesis, and a second pasted declaration after the first.
 * Brackets and quotes are counted as CSS reads them (an escaped quote is
 * no quote; a bracket inside a string is the string's). This is set-input
 * normalization only: compile diagnostics pass `normalizeInput: false`.
 */
export function normalizeEditorCssValue(value) {
  let out = String(value).trim();
  // Cut a second declaration pasted after the first (`red; text-size:
  // 18`); `light: red; dark: blue` is one value for two modes.
  let quote = null;
  for (let index = 0; index < out.length; index++) {
    const character = out[index];
    if (quote) {
      if (character === '\\') index++;
      else if (character === quote) quote = null;
      continue;
    }
    if (character === '"' || character === "'") quote = character;
    else if (character === ';' &&
        /^\s*[a-z-]+\s*:/i.test(out.slice(index + 1)) &&
        !/^\s*(?:light|dark)\s*:/i.test(out.slice(index + 1))) {
      out = out.slice(0, index);
      break;
    }
  }
  out = out.replace(/^\s*[=:]\s*/, '').replace(/\s*,+\s*$/, '');
  const scan = text => {
    const quotes = {'"': 0, "'": 0};
    let open = 0;
    let close = 0;
    let quoted = null;
    for (let index = 0; index < text.length; index++) {
      const character = text[index];
      if (character === '\\') {
        index++;
        continue;
      }
      if (quoted) {
        if (character === quoted) {
          quoted = null;
          quotes[character]++;
        }
        continue;
      }
      if (character === '"' || character === "'") {
        quoted = character;
        quotes[character]++;
      } else if (character === '(') open++;
      else if (character === ')') close++;
    }
    return {quotes, open, close};
  };
  for (const mark of ['"', "'"]) {
    if (scan(out).quotes[mark] % 2 === 1) {
      if (out.endsWith(mark) && !out.endsWith(`\\${mark}`)) out = out.slice(0, -1);
      else if (out.startsWith(mark)) out = out.slice(1);
    }
  }
  const counts = scan(out);
  if (counts.close > counts.open && out.endsWith(')')) out = out.slice(0, -1);
  return out.trim();
}

const numeric = /^([+-]?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?)([a-z%]*)$/i;
const cssWide = /^(?:inherit|initial|unset|revert|revert-layer)$/;
const deferred = /\b(?:var|env|attr|calc|calc-size|min|max|clamp|round|mod|rem|abs|sign|hypot|pow|sqrt|log|exp|sin|cos|tan|asin|acos|atan|atan2|anchor-size)\(/;
const customProperty = String.raw`--(?:[\w-]|[^\x00-\x7F])+`;
const customPropertyName = new RegExp(`^${customProperty}$`);

function editDistance(left, right) {
  const a = left.toLowerCase();
  const b = right.toLowerCase();
  let row = Array.from({length: b.length + 1}, (_, index) => index);
  for (let x = 1; x <= a.length; x++) {
    const next = [x];
    for (let y = 1; y <= b.length; y++) {
      next[y] = Math.min(row[y] + 1, next[y - 1] + 1, row[y - 1] + (a[x - 1] === b[y - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

function nearestTokens(name, tokens) {
  return tokens
    .map(token => [token, editDistance(name, token)])
    .filter(([, distance]) => distance <= (name.length > 6 ? 2 : 1))
    .sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))
    .map(([token]) => token)
    .slice(0, 3);
}

/**
 * The first unresolved or malformed var() reference in an editor value.
 * A fallback makes an application-owned variable valid because the browser
 * still has a value when the variable is not set. `reads` names component
 * variables defined in the same themed scope. The fixed editor offers the
 * value with the name repaired only after following it through the same
 * check for the thing it is set on; `vet(value)` is that check (true when
 * the thing takes the value), and without it no repair is offered.
 */
export function editorVariableProblem(value, tokens = {}, {reads, dial = false, vet} = {}) {
  // A dial reads its own words, not a CSS value verdict: a value no
  // declaration can hold (which editorDeclarationProblem leaves to the
  // value verdict) is refused for a dial here, before the dial reads it,
  // so it never reaches a stack or a token the dial writes.
  if (dial && !editorIsSafeValue(String(value).replace(/\s*[\r\n]+\s*/g, ' ').replace(/\t+/g, ' ').trim())) {
    return `"${String(value).trim()}" cannot be a CSS value: ${UNSAFE_VALUE_TEXT}.`;
  }
  const names = Object.keys(tokens);
  // Astryx 0.7.17 unknownVarRef scans the written text directly, including
  // quoted strings: its repair gate therefore rejects a generated font name
  // such as "calc(var(--x" instead of treating the var() text as inert.
  const scan = String(value);
  // Astryx 0.7.17 unknownVarRef: a var() whose name is no custom property
  // makes the whole value invalid; named with the repaired form, which is
  // offered as the value with that one name repaired.
  for (const match of scan.matchAll(/var\(\s*([^,)]*?)\s*(?=[,)]|$)/gi)) {
    const raw = match[1];
    if (customPropertyName.test(raw) && !raw.startsWith('---')) continue;
    const bare = raw.replace(/^-+/, '');
    const repaired = /^[a-z0-9][a-z0-9_-]*$/i.test(bare) ? `--${bare}` : null;
    const original = value.slice(match.index, match.index + match[0].length);
    const fixed = repaired ? value.replace(original, original.replace(raw, repaired)) : null;
    return `var(${raw}) is not a CSS variable reference: a variable's name starts with --` +
      `${repaired ? `, as in var(${repaired})` : ''}, and the browser drops the whole value otherwise.` +
      (fixed != null && vet?.(fixed) && editorRepairReads({offered: fixed, typed: value.trim()}) ? ` Use ${JSON.stringify(fixed)}.` : '');
  }
  for (const match of scan.matchAll(new RegExp(String.raw`var\(\s*(${customProperty})\s*(,)?`, 'gi'))) {
    const [, name, comma] = match;
    if (Object.hasOwn(tokens, name) || name.startsWith('--_') || reads?.has(name)) continue;
    // A fallback always gives a value: never "reads nothing".
    if (comma) continue;
    // A name that differs from a token only in case is that token; else the
    // tokens within the one typo limit. One near token is the value with
    // it repaired.
    const folded = names.find(token => token.toLowerCase() === name.toLowerCase());
    const near = folded ? [folded] : editorNearest(name, names).filter(token => typoNear(name, token));
    if (near.length) {
      const original = value.slice(match.index, match.index + match[0].length);
      const fixed = near.length === 1 ? value.replace(original, original.replace(name, near[0])) : null;
      return `${name} is not a design token, so var(${name}) would read nothing.` +
        (fixed != null && vet?.(fixed) && editorRepairReads({offered: fixed, typed: value.trim()}) ? ` Use ${JSON.stringify(fixed)}.` : '');
    }
    if (!dial) {
      return `${name} is not a design token, so var(${name}) would read nothing. Give a fallback (var(${name}, <value>)) for a variable your app sets, or use a design token.`;
    }
  }
  return null;
}

/**
 * A value no CSS declaration can hold, before any reading of what it
 * means: a script's empty value (NaN, undefined) and a placeholder copied
 * from a suggestion (`<color>`), in Astryx 0.7.17's words. A value the
 * browser would cut short (a ; { } < >, a newline, a comment, !important,
 * an unclosed bracket or quote, an old browser hack) is the value
 * verdict's to refuse: the fixed editor refuses it there, for the thing
 * it is set on, with the repair that thing takes. When the value reading's
 * own input cleanup would hide what makes it unsafe, it is refused here
 * instead, so no setting is ever saved with it. Core's declaration
 * boundary scanner is the last word for anything else.
 */
export function editorDeclarationProblem(value, analyzeDeclarationValue) {
  if (/\b(?:NaN|undefined)\b/.test(value)) {
    return `"${value.trim()}" holds ${/\bNaN\b/.test(value) ? 'NaN' : 'undefined'}, which is no CSS value: Core refuses a theme that resolves to it.`;
  }
  const one = String(value).replace(/\s*[\r\n]+\s*/g, ' ').replace(/\t+/g, ' ').trim();
  const placeholder = /<[a-z][\w -]*>/i.exec(one);
  if (placeholder) return `"${one}" is a placeholder: put a real value in place of ${placeholder[0]}.`;
  // The fixed `set` reads a value pasted over several lines as one line and
  // saves that; a stored value still holding a line break or a control
  // character is no value it saves.
  // eslint-disable-next-line no-control-regex -- CSS editor input cannot contain these controls.
  if (/[\u0000-\u0008\u000a-\u001f\u007f]/.test(String(value).trim())) return `"${one}" cannot be a CSS value: ${UNSAFE_VALUE_TEXT}.`;
  if (!editorIsSafeValue(one)) {
    if (!editorIsSafeValue(normalizeEditorCssValue(one))) return null;
    return `"${one}" cannot be a CSS value: ${UNSAFE_VALUE_TEXT}.`;
  }
  const analysis = analyzeDeclarationValue(value);
  return analysis.reason ?? (analysis.important ? 'The theme places its own rules. Remove !important.' : null);
}

/**
 * A CSS-wide keyword on a token leaves the token empty: whatever reads it
 * drops its declaration. Astryx 0.7.17 checkTypedValue's words, for a
 * token the theme did not set before.
 */
export function editorTokenKeywordProblem(token, value) {
  const keyword = value.split(',').map(item => item.trim().toLowerCase()).find(item => cssWide.test(item));
  return keyword
    ? `"${keyword}" is a CSS keyword, not a value: on ${token} it leaves the token empty, so what reads it drops its style. Give a ${editorTokenType(token)} value.`
    : null;
}

// Replace var() references with their unset fallback, including nested ones.
// Plain references stay in place since this checker has no token context.
function substituteVariables(value, standIn, wrapFallback = false) {
  let output = '';
  let changed = false;
  let cursor = 0;
  for (const match of value.matchAll(/(?<![-\w])var\(/g)) {
    const start = match.index;
    if (start < cursor) continue;
    let comma = -1;
    let depth = 1;
    let end = start + match[0].length;
    for (; end < value.length; end++) {
      const character = value[end];
      if (character === '(') depth++;
      if (character === ')') {
        depth--;
        if (depth === 0) break;
      }
      if (character === ',' && depth === 1 && comma < 0) comma = end;
    }
    if (depth !== 0) return null;
    const hasFallback = comma >= 0;
    const name = value.slice(start + match[0].length, hasFallback ? comma : end).trim();
    if (!/^--[-\w\u0080-\uFFFF]+$/.test(name)) return null;
    output += value.slice(cursor, start);
    if (standIn != null) {
      output += standIn;
      changed = true;
    } else if (hasFallback) {
      const fallback = value.slice(comma + 1, end).trim();
      const replacement = substituteVariables(fallback, undefined, wrapFallback) ?? fallback;
      output += wrapFallback ? `(${replacement})` : replacement;
      changed = true;
    } else {
      output += value.slice(start, end + 1);
    }
    cursor = end + 1;
  }
  return changed ? output + value.slice(cursor) : null;
}

/** The index of the parenthesis that closes the one at `open`, or -1. */
function matchingParen(text, open) {
  let depth = 0;
  for (let index = open; index < text.length; index++) {
    if (text[index] === '(') depth++;
    else if (text[index] === ')') {
      depth--;
      if (depth === 0) return index;
    }
  }
  return -1;
}

/** The names of the functions whose parentheses are open at `at`, innermost first. */
function enclosingFunctions(text, at) {
  const open = [];
  for (let index = 0; index < at; index++) {
    if (text[index] === '(') open.push(/([a-z-]*)$/i.exec(text.slice(0, index))?.[1] ?? '');
    else if (text[index] === ')') open.pop();
  }
  return open.reverse();
}

/**
 * The fallbacks of var() calls inside a value that is not one var() alone,
 * with the functions around each call, innermost first (Astryx 0.7.17
 * innerVarFallbacks).
 */
function innerVarFallbacks(value) {
  const text = value.trim();
  if (/^var\(/i.test(text) && matchingParen(text, 3) === text.length - 1) return [];
  const out = [];
  for (const match of text.matchAll(/\bvar\(/gi)) {
    const open = match.index + match[0].length - 1;
    const close = matchingParen(text, open);
    if (close < 0) break;
    const inner = text.slice(open + 1, close);
    let depth = 0;
    for (let index = 0; index < inner.length; index++) {
      const character = inner[index];
      if (character === '(') depth++;
      else if (character === ')') depth--;
      else if (character === ',' && depth === 0) {
        out.push({fallback: inner.slice(index + 1).trim(), within: enclosingFunctions(text, match.index)});
        break;
      }
    }
  }
  return out;
}

/**
 * Why the math in a value's calc() cannot work once every var() is read at
 * its fallback, as Astryx 0.7.17 calcUnitProblem decides it. Bounded in the
 * same way as the oracle: a var() without a fallback, or another math
 * function inside the expression, is not judged here.
 */
export function editorCalcUnitProblem(value) {
  const text = String(value);
  for (const match of text.matchAll(/\bcalc\(/gi)) {
    const open = match.index + match[0].length - 1;
    const close = matchingParen(text, open);
    if (close < 0) return null;
    let expression = text.slice(open + 1, close);
    for (let pass = 0; pass < 20 && /\bvar\(/i.test(expression); pass++) {
      const at = expression.search(/\bvar\((?:[^()]|\([^()]*\))*\)/i);
      const reference = /\bvar\(((?:[^()]|\([^()]*\))*)\)/i.exec(expression.slice(at));
      if (at < 0 || !reference) return null;
      const comma = reference[1].indexOf(',');
      if (comma < 0) return null;
      expression = `${expression.slice(0, at)}(${reference[1].slice(comma + 1).trim()})${expression.slice(at + reference[0].length)}`;
    }
    if (/[a-z-]+\(/i.test(expression.replace(/\bcalc\(/gi, '('))) continue;
    const tokens = expression.match(/\d*\.?\d+(?:e[+-]?\d+)?[a-z%]*|[-+*/()]/gi);
    if (!tokens) continue;
    let position = 0;
    const kindOf = token => {
      const unit = /[a-z%]*$/i.exec(token)?.[0].toLowerCase() ?? '';
      if (!unit) return 'number';
      if (unit === '%') return 'percent';
      if (/^(?:m?s)$/.test(unit)) return 'time';
      if (/^(?:deg|rad|grad|turn)$/.test(unit)) return 'angle';
      return 'length';
    };
    let problem = null;
    const fail = why => {
      problem ??= why;
      return 'number';
    };
    const join = (left, right, operator) => {
      if (operator === '+' || operator === '-') {
        if (left === right) return left;
        const kinds = new Set([left, right]);
        if (kinds.has('length') && kinds.has('percent') && kinds.size === 2) return 'length';
        return fail(`${left} ${operator} ${right} adds two kinds of value`);
      }
      if (operator === '*') {
        if (left === 'number') return right;
        if (right === 'number') return left;
        return fail(`${left} * ${right} multiplies two values with units`);
      }
      if (right === 'number') return left;
      return fail(`${left} / ${right} divides by a value with a unit`);
    };
    const factor = () => {
      const token = tokens[position++];
      if (token === '(') {
        const kind = sum();
        position++;
        return kind;
      }
      if (token === '-' || token === '+') return factor();
      return token == null ? 'number' : kindOf(token);
    };
    const product = () => {
      let kind = factor();
      while (tokens[position] === '*' || tokens[position] === '/') {
        const operator = tokens[position++];
        kind = join(kind, factor(), operator);
      }
      return kind;
    };
    function sum() {
      let kind = product();
      while (tokens[position] === '+' || tokens[position] === '-') {
        const operator = tokens[position++];
        kind = join(kind, product(), operator);
      }
      return kind;
    }
    sum();
    if (problem) return problem;
  }
  return null;
}

function quantity(value, {percent = false, unitless = false, negative = false} = {}) {
  const parsed = numeric.exec(value);
  if (!parsed) return false;
  const number = Number(parsed[1]);
  if (!Number.isFinite(number) || (!negative && number < 0)) return false;
  const unit = parsed[2];
  return unit ? cssLengthUnit.test(unit) || (percent && unit === '%') : unitless || number === 0;
}

function radius(value) {
  const sides = value.split('/');
  return sides.length <= 2 && sides.every(side => {
    const lengths = side.trim().split(/\s+/);
    return lengths.length <= 4 && lengths.every(length => quantity(length, {percent: true}));
  });
}

function lengths(limit, accepts) {
  return value => {
    const values = value.split(/\s+/);
    return values.length <= limit && values.every(accepts);
  };
}

const lengthPercentage = value => quantity(value, {percent: true});
function plainNumber(value) {
  const parsed = numeric.exec(value);
  return parsed && !parsed[2] && Number.isFinite(Number(parsed[1])) ? Number(parsed[1]) : null;
}
const nonnegativeNumber = value => (plainNumber(value) ?? -1) >= 0;

function duration(value, maxMilliseconds = Infinity) {
  const parsed = numeric.exec(value);
  if (!parsed || !/^(?:ms|s)$/.test(parsed[2])) return false;
  const milliseconds = Number(parsed[1]) * (parsed[2] === 's' ? 1000 : 1);
  return Number.isFinite(milliseconds) && milliseconds >= 0 && milliseconds <= maxMilliseconds;
}

function easing(value) {
  if (/^(?:linear|ease|ease-in|ease-out|ease-in-out|step-start|step-end)$/.test(value)) return true;
  const call = /^(cubic-bezier|steps|linear)\((.*)\)$/.exec(value);
  if (!call) return false;
  const args = splitTop(call[2], ',').map(arg => arg.trim());
  if (call[1] === 'cubic-bezier') {
    const numbers = args.map(plainNumber);
    return numbers.length === 4 && numbers.every(number => number != null) &&
      [numbers[0], numbers[2]].every(number => number >= 0 && number <= 1);
  }
  if (call[1] === 'steps') {
    const [count, position] = args;
    const steps = /^\+?\d+$/.test(count) ? Number(count) : 0;
    return args.length <= 2 && Number.isSafeInteger(steps) && steps >= (position === 'jump-none' ? 2 : 1) &&
      (position == null || /^(?:jump-start|jump-end|jump-none|jump-both|start|end)$/.test(position));
  }
  return args.length >= 2 && args.every(stop => {
    const values = stop.split(/\s+/);
    return values.length <= 3 && values.filter(value => plainNumber(value) != null).length === 1 &&
      values.every(value => plainNumber(value) != null || numeric.exec(value)?.[2] === '%');
  });
}

const cssList = accepts => value => splitTop(value, ',').every(item => accepts(item.trim()));

function shadowLayer(value) {
  const words = splitTop(value, ' ');
  const lengths = [];
  let colors = 0;
  let insets = 0;
  let endedLengths = false;
  for (const word of words) {
    if (quantity(word, {negative: true})) {
      if (endedLengths) return false;
      lengths.push(word);
      continue;
    }
    if (lengths.length) endedLengths = true;
    if (word === 'inset') insets++;
    else if (!cssWide.test(word) && isColorValue(word)) colors++;
    else return false;
  }
  return lengths.length >= 2 && lengths.length <= 4 && insets <= 1 && colors <= 1 &&
    (lengths[2] == null || quantity(lengths[2]));
}

const shadows = value => value === 'none' || cssList(shadowLayer)(value);
const intrinsicSize = value => {
  if (/^(?:min-content|max-content|fit-content|stretch|contain|-webkit-fill-available|-moz-available)$/.test(value)) return true;
  const fit = /^fit-content\((.*)\)$/.exec(value);
  return lengthPercentage(fit?.[1].trim() ?? value);
};
const normalSize = value => value === 'auto' || intrinsicSize(value);
const maximumSize = value => value === 'none' || intrinsicSize(value);
const marginLength = value => value === 'auto' || quantity(value, {percent: true, negative: true});
const lineWidth = value => /^(?:thin|medium|thick)$/.test(value) || quantity(value);
const borderStyle = value => /^(?:none|hidden|dotted|dashed|solid|double|groove|ridge|inset|outset)$/.test(value);
const outlineStyle = value => value === 'auto' || (value !== 'hidden' && borderStyle(value));

function outline(value) {
  const words = splitTop(value, ' ');
  if (!words.length || words.length > 3) return false;
  let widths = 0;
  let styles = 0;
  let colors = 0;
  let automatic = 0;
  for (const word of words) {
    if (word === 'auto') automatic++;
    else if (lineWidth(word)) widths++;
    else if (outlineStyle(word)) styles++;
    else if (!cssWide.test(word) && isColorValue(word)) colors++;
    else return false;
  }
  return widths <= 1 && styles <= 1 && colors <= 1 && automatic <= 2 - styles - colors;
}

function textDecorationLine(value) {
  if (/^(?:none|spelling-error|grammar-error)$/.test(value)) return true;
  const lines = value.split(/\s+/);
  return new Set(lines).size === lines.length &&
    lines.every(line => /^(?:underline|overline|line-through|blink)$/.test(line));
}

function alignment(value, property) {
  const words = value.split(/\s+/);
  const [first, second] = words;
  const content = property === 'justify-content';
  const justifyItems = property === 'justify-items';
  if (words.length === 1) {
    if (/^(?:normal|stretch)$/.test(first)) return true;
    if (property === 'align-self' && first === 'auto') return true;
    if (!content && /^(?:baseline|anchor-center)$/.test(first)) return true;
    if (content && /^space-(?:between|around|evenly)$/.test(first)) return true;
    if (justifyItems && first === 'legacy') return true;
  }
  if (words.length === 2) {
    if (!content && /^(?:first|last)$/.test(first) && second === 'baseline') return true;
    if (justifyItems && words.includes('legacy') && words.some(word => /^(?:left|right|center)$/.test(word))) return true;
    if (!/^(?:safe|unsafe)$/.test(first)) return false;
  } else if (words.length !== 1) {
    return false;
  }
  const position = words.at(-1);
  if (/^(?:center|start|end|flex-start|flex-end)$/.test(position)) return true;
  if (!content && /^(?:self-start|self-end)$/.test(position)) return true;
  return (content || justifyItems) && /^(?:left|right)$/.test(position);
}

function gridLine(value) {
  const escaped = value.replace(/\\(?:[\da-f]{1,6}\s?|[^\r\n])/gi, 'x');
  if (escaped === 'auto') return true;
  const words = escaped.split(/\s+/);
  let span = false;
  let integer;
  let identified = false;
  for (const word of words) {
    if (word === 'span' && !span) span = true;
    else if (/^[+-]?\d+$/.test(word) && integer == null) integer = Number(word);
    else if (!identified && !/^(?:span|auto|default)$/.test(word) && !cssWide.test(word) &&
        /^(?:--|-?[a-z_\u0080-\uFFFF])[-\w\u0080-\uFFFF]*$/i.test(word)) identified = true;
    else return false;
  }
  if (integer === 0 || span && integer < 0) return false;
  return integer != null || identified;
}

function gridPlacement(value) {
  const endpoints = value.split(/(?<!\\)\//);
  return endpoints.length <= 2 && endpoints.every(endpoint => gridLine(endpoint.trim()));
}

const overflowValue = value => /^(?:visible|hidden|clip|scroll|auto)$/.test(value);

const genericFamilies = new Set([
  'serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui',
  'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'math', 'emoji', 'fangsong',
]);
const quotedFamily = /^(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')$/;

function fontFamilies(value) {
  const text = value.match(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\\.|[^"',\\]+|,/g) ?? [];
  if (text.join('') !== value) return null;
  const result = [''];
  for (const token of text) {
    if (token === ',') result.push('');
    else result[result.length - 1] += token;
  }
  return result.map(family => family.trim());
}

function validFontFamilies(value) {
  return fontFamilies(value)?.every(family => {
    if (quotedFamily.test(family)) return Boolean(family.slice(1, -1).trim()) && !family.includes(',');
    const plain = family.replace(/\\(?:[\da-f]{1,6}\s?|[^\r\n])/gi, 'x');
    return /^-?[a-z_\u0080-\uFFFF][-\w\u0080-\uFFFF]*(?:\s+[-\w\u0080-\uFFFF]+)*$/i.test(plain) &&
      !plain.split(/\s+/).some(word => cssWide.test(word));
  }) ?? false;
}

/**
 * The font list a value with a missing comma or a spaced generic means,
 * with the oracle's reason (Astryx 0.7.17 fontListMeant). A generic is
 * read only in lower case, so a family named Source Serif stays one name.
 */
function fontListMeant(value) {
  const text = String(value).trim();
  const wrapped = /^(?:"([^"]*,[^"]*)"|'([^']*,[^']*)'|「([^」]*,[^」]*)」|『([^』]*,[^』]*)』|“([^”]*,[^”]*)”|‘([^’]*,[^’]*)’|«([^»]*,[^»]*)»)$/.exec(text);
  if (wrapped) {
    const inside = wrapped.slice(1).find(part => part != null) ?? '';
    return {
      value: (fontListMeant(inside)?.value ?? inside).trim(),
      why: 'quotes go around one family name, not the whole list',
    };
  }
  if (/["']/.test(text)) return null;
  if (!/:|\.(?:woff2?|ttf|otf)\b/i.test(text) && /\S\s*(?:\||;|\s\/\s)\s*\S/.test(text)) {
    const list = text.split(/\s*(?:\||;|\s\/\s)\s*/).map(part => part.trim()).filter(Boolean).join(', ');
    if (list && list !== text) {
      return {value: fontListMeant(list)?.value ?? list, why: 'families are separated by commas'};
    }
  }
  if (/\bsans serif\b/.test(text) && !/\d/.test(text)) {
    return {value: text.replace(/\bsans serif\b/g, 'sans-serif'), why: 'the generic family is sans-serif, with a dash'};
  }
  const shorthand = /^(\d+(\.\d+)?(px|rem|em|pt|%)?|bold|bolder|lighter|normal|italic|oblique|small-caps)$/i;
  const familyWord = (word, index) =>
    (/^[A-Za-z][A-Za-z0-9]*$/.test(word) && !shorthand.test(word)) ||
    (index > 0 && /^\d+$/.test(word)) ||
    genericFamilies.has(word);
  const pieces = text.split(/\s*,\s*/);
  let missing = false;
  const fixedPieces = pieces.map(piece => {
    const words = piece.split(/\s+/);
    const end = words[words.length - 1];
    if (words.length > 1 && genericFamilies.has(end) && words.slice(0, -1).every(familyWord)) {
      missing = true;
      return `${words.slice(0, -1).join(' ')}, ${end}`;
    }
    return piece;
  });
  if (missing && pieces.length > 1) {
    return {value: fixedPieces.join(', '), why: 'a comma goes before each generic family'};
  }
  if (text.includes(',')) return null;
  const words = text.split(/\s+/);
  const last = words[words.length - 1];
  if (words.length > 1 && genericFamilies.has(last) && words.slice(0, -1).every(familyWord)) {
    return {value: `${words.slice(0, -1).join(' ')}, ${last}`, why: `a comma goes before the generic family ${last}`};
  }
  return null;
}

/** Why a font value names a file or link rather than a family, or null. */
function fontFileReason(value) {
  const families = (fontFamilies(value) ?? String(value).split(',')).map(family =>
    family.trim().replace(/^["']|["']$/g, '').replace(/\\(?:[\da-f]{1,6}\s?|[^\r\n])/gi, 'x'),
  );
  const hit = families.find(family =>
    /^url\(/i.test(family) || /:\/\//.test(family) || /[\\/]/.test(family) || /\.(?:woff2?|ttf|otf|eot)$/i.test(family),
  );
  const colon = families.find(family => family.includes(':'));
  if (!hit && colon) {
    return `"${colon}" holds a colon, so it is a pasted declaration or a link, not a font family name. Give the family alone, such as Inter, sans-serif.`;
  }
  return hit
    ? `"${hit}" is a font file or a link, not a font family name. A theme names a family (such as Inter); load the file with @font-face in your app's CSS, or install a font package, then set the family it defines.`
    : null;
}

const rules = {
  'grid-column': ['a grid line or two grid lines separated by a slash', gridPlacement],
  'grid-row': ['a grid line or two grid lines separated by a slash', gridPlacement],
  'overflow': ['one or two overflow keywords', lengths(2, overflowValue)],
  'overflow-wrap': ['normal, break-word or anywhere', value => /^(?:normal|break-word|anywhere)$/.test(value)],
  'word-break': ['a word breaking keyword', value => /^(?:normal|break-all|keep-all|break-word|auto-phrase)$/.test(value)],
  'font-family': ['a list of named or generic font families', validFontFamilies],
  'box-shadow': ['none or a shadow list with two to four lengths, optional color and inset, and nonnegative blur', shadows],
  'motion-duration': ['a duration from 0ms to 60s', value => duration(value, 60_000)],
  'motion-easing': ['an easing keyword, cubic-bezier(), steps() or linear()', easing],
  'transition-duration': ['a list of nonnegative durations in ms or s', cssList(duration)],
  'transition-timing-function': ['a list of easing keywords or functions', cssList(easing)],
  'component-length': ['a nonnegative CSS length', value => quantity(value)],
  'connector-gap': ['a length or percentage', value => quantity(value, {percent: true, negative: true})],
  'spinner-fraction': ['a unitless fraction from 0 to 1', value => {
    const number = numeric.exec(value);
    return Boolean(number && !number[2] && Number(number[1]) >= 0 && Number(number[1]) <= 1);
  }],
  'border-radius': ['one to four nonnegative lengths or percentages per axis', radius],
  'padding': ['one to four nonnegative lengths or percentages', lengths(4, lengthPercentage)],
  'margin': ['one to four lengths, percentages or auto', lengths(4, marginLength)],
  'gap': ['one or two nonnegative lengths, percentages or normal', lengths(2, value => value === 'normal' || lengthPercentage(value))],
  'row-gap': ['a nonnegative length, percentage or normal', value => value === 'normal' || lengthPercentage(value)],
  'column-gap': ['a nonnegative length, percentage or normal', value => value === 'normal' || lengthPercentage(value)],
  'border-width': ['one to four nonnegative lengths or line-width keywords', lengths(4, lineWidth)],
  'border-style': ['one to four border-style keywords', lengths(4, borderStyle)],
  'font-size': ['a font-size keyword or a nonnegative length or percentage', value =>
    /^(?:xx-small|x-small|small|medium|large|x-large|xx-large|xxx-large|smaller|larger|math)$/.test(value) ||
    quantity(value, {percent: true})],
  'font-weight': ['normal, bold, bolder, lighter or a number from 1 to 1000', value =>
    /^(?:normal|bold|bolder|lighter)$/.test(value) ||
    (numeric.test(value) && Number(value) >= 1 && Number(value) <= 1000)],
  'line-height': ['normal or a nonnegative number, length or percentage', value =>
    value === 'normal' || quantity(value, {percent: true, unitless: true})],
  'multiplied-line-height': ['a nonnegative unitless line-height multiplier', nonnegativeNumber],
  'letter-spacing': ['normal or a length', value => value === 'normal' || quantity(value, {negative: true})],
  'outline-width': ['thin, medium, thick or a nonnegative length', lineWidth],
  'outline-style': ['auto, none or a line style', outlineStyle],
  'outline': ['a width, style or color, with each supplied at most once', outline],
  'outline-offset': ['a length', value => quantity(value, {negative: true})],
  'flex-basis': ['content, auto, an intrinsic size or a nonnegative length or percentage', value =>
    value === 'content' || normalSize(value)],
  'flex-grow': ['a nonnegative number', nonnegativeNumber],
  'flex-shrink': ['a nonnegative number', nonnegativeNumber],
  'text-decoration-line': ['none, a spelling or grammar error, or distinct decoration line keywords', textDecorationLine],
  'aspect-ratio': ['auto or a nonnegative number or ratio, optionally paired with auto', value => {
    if (value === 'auto') return true;
    const ratio = value.replace(/^auto\s+|\s+auto$/, '').split('/').map(term => term.trim());
    return ratio.length <= 2 && ratio.every(nonnegativeNumber);
  }],
  'opacity': ['a number or percentage', value => {
    const parsed = numeric.exec(value);
    return parsed && Number.isFinite(Number(parsed[1])) && ['', '%'].includes(parsed[2]);
  }],
};

for (const dimension of ['width', 'height', 'inline-size', 'block-size']) {
  rules[dimension] = rules[`min-${dimension}`] = ['auto, an intrinsic size or a nonnegative length or percentage', normalSize];
  rules[`max-${dimension}`] = ['none, an intrinsic size or a nonnegative length or percentage', maximumSize];
}
for (const property of ['align-items', 'align-self', 'justify-content', 'justify-items']) {
  rules[property] = ['an alignment keyword or supported keyword combination', value => alignment(value, property)];
}

for (const axis of ['block', 'inline']) {
  rules[`padding-${axis}`] = ['one or two nonnegative lengths or percentages', lengths(2, lengthPercentage)];
  rules[`margin-${axis}`] = ['one or two lengths, percentages or auto', lengths(2, marginLength)];
  rules[`border-${axis}-width`] = ['one or two nonnegative lengths or line-width keywords', lengths(2, lineWidth)];
  rules[`border-${axis}-style`] = ['one or two border-style keywords', lengths(2, borderStyle)];
}
for (const side of ['top', 'right', 'bottom', 'left', 'block-start', 'block-end', 'inline-start', 'inline-end']) {
  rules[`padding-${side}`] = ['a nonnegative length or percentage', lengthPercentage];
  rules[`margin-${side}`] = ['a length, percentage or auto', marginLength];
  rules[`border-${side}-width`] = rules['outline-width'];
  rules[`border-${side}-style`] = ['a border-style keyword', borderStyle];
}

function tokenProperty(token) {
  if (/^--font-family-(?:body|heading|code)$/.test(token)) return 'font-family';
  if (/^--shadow-(?:low|med|high|inset-(?:hover|selected|success|warning|error))$/.test(token)) return 'box-shadow';
  if (/^--radius-/.test(token)) return 'border-radius';
  if (/^--font-size-|^--text-.*-size$/.test(token)) return 'font-size';
  if (/^--font-weight-|^--text-.*-weight$/.test(token)) return 'font-weight';
  if (/^--text-(?:body|code|heading-2|supporting)-leading$/.test(token)) return 'multiplied-line-height';
  if (/^--text-.*-leading$/.test(token)) return 'line-height';
  if (token === '--focus-outline-width') return 'outline-width';
  if (token === '--focus-outline-style') return 'outline-style';
  if (token === '--focus-outline-offset' || token === '--button-focus-offset') return 'outline-offset';
  if (token === '--border-width') return 'outline-width';
  if (/^--spacing-\d+(?:-\d+)?$/.test(token)) return 'padding-top';
  if (/^--size-element-(?:sm|md|lg)$/.test(token) ||
      token === '--spinner-diameter' || token === '--spinner-stroke-width') return 'component-length';
  if (token === '--spinner-arc-fraction') return 'spinner-fraction';
  if (token === '--step-connector-gap') return 'connector-gap';
  if (/^--duration-(?:(?:fast|medium|slow)(?:-min|-max)?|exit)$/.test(token)) return 'motion-duration';
  if (/^--ease-(?:standard|entrance|move|exit)$/.test(token)) return 'motion-easing';
}

/** Broad design-token value kind used by editor var() diagnostics. */
export function editorTokenType(token) {
  if (/^(?:--color-|--syntax-)|^--focus-outline-color$/.test(token)) return 'color';
  const property = tokenProperty(token);
  if (property === 'font-family') return 'font';
  if (property === 'box-shadow') return 'shadow';
  if (property === 'motion-duration' || property === 'transition-duration') return 'time';
  if (property === 'motion-easing' || property === 'transition-timing-function') return 'easing';
  if (['font-weight', 'multiplied-line-height', 'spinner-fraction', 'line-height', 'opacity'].includes(property)) return 'number';
  // Astryx 0.7.17 typeOf: --focus-outline-style matches no size pattern,
  // so it stays 'other' even though a property grammar covers it.
  if (property && property !== 'outline-style') return 'size';
  return 'other';
}

/**
 * The type description checkTypedValue's `${name} is <what>; "<x>" is not
 * one.` uses for each kind (Astryx 0.7.17).
 */
function richTypeDescription(type) {
  return {
    time: 'a time up to 60s',
    easing: 'an easing',
    font: 'a font family list',
    shadow: 'a shadow',
    number: 'a number',
    color: 'a color',
    size: 'a size',
  }[type] ?? `a ${type}`;
}

/**
 * An example value of a token kind, as Astryx 0.7.17 exampleOf writes it:
 * the sample that stands in for the variable when a property's grammar is
 * asked whether the kind fits.
 */
function kindExample(kind, token) {
  switch (kind) {
    case 'color': return '#1f2937';
    case 'size': return '6px';
    case 'number': return /weight/.test(token) ? '600' : '1.4';
    case 'time': return '150ms';
    case 'easing': return 'cubic-bezier(0.2, 0, 0, 1)';
    case 'font': return 'Inter, sans-serif';
    case 'shadow': return '0 2px 4px rgb(0 0 0 / 0.2)';
    default: return null;
  }
}

/**
 * Whether a plain literal (no var(), no math function) is a value of a
 * token kind, as the recursive fallback check in Astryx 0.7.17
 * checkTypedValue decides it. Bounded: math functions and inner var()
 * positions are accepted unchecked by the caller before this runs.
 */
function tokenTypeLiteralFits(type, fallback, thing = '') {
  const value = fallback.trim();
  if (cssWide.test(value.toLowerCase())) return true;
  switch (type) {
    case 'size': return quantity(value, {percent: true});
    case 'time': return duration(value, 60_000);
    case 'color': return isColorValue(value) || /^light-dark\(/i.test(value);
    case 'font': return validFontFamilies(value);
    case 'number':
      if (/weight/.test(thing)) {
        return /^(?:normal|bold|bolder|lighter)$/.test(value.toLowerCase()) ||
          (plainNumber(value) ?? 0) >= 1 && (plainNumber(value) ?? 0) <= 1000;
      }
      if (/leading|line-height/.test(thing)) {
        return value.toLowerCase() === 'normal' || quantity(value, {percent: true, unitless: true});
      }
      return plainNumber(value) != null;
    case 'shadow': return shadows(value.toLowerCase());
    case 'easing': return easing(value.toLowerCase());
    default: return true;
  }
}

/** Whether a complete value is one of a token kind, as far as the bounded type readers can prove. */
function tokenTypeValueFits(type, value, thing = '', variableKinds) {
  const text = value.trim();
  if (!text) return false;
  if (cssWide.test(text.toLowerCase()) || /^var\(/i.test(text)) return true;
  if (deferred.test(text)) {
    const math = analyzeEditorMath(text.toLowerCase(), variableKinds);
    if (type === 'size') {
      return math.samples?.some(sample => quantity(sample, {percent: true})) === true;
    }
    if (type === 'number') {
      // Astryx 0.7.17 isNumber: a plain number is strictly unitless except
      // on a line height, where a length or a percentage reads too — but
      // never on a leading Core multiplies by a text size, whose own arm
      // refuses the unit in the same recursive reading.
      const leading = /leading|line-height/.test(thing) &&
        !/^--text-(?:body|code|heading-2|supporting)-leading$/.test(thing);
      return math.samples?.some(sample =>
        plainNumber(sample) != null || (leading && quantity(sample, {percent: true}))) === true;
    }
    if (type === 'time') return math.samples?.some(sample => duration(sample, 60_000)) === true;
    return tokenTypeLiteralFits(type, text, thing);
  }
  return tokenTypeLiteralFits(type, text, thing);
}

/** Every var() reference in a value, with its exact text and offset. */
function editorVarReferences(value) {
  const out = [];
  for (const match of String(value).matchAll(/\bvar\(/gi)) {
    const open = match.index + match[0].length - 1;
    const close = matchingParen(String(value), open);
    if (close < 0) continue;
    out.push({text: String(value).slice(match.index, close + 1), at: match.index, end: close + 1});
  }
  return out.filter((reference, index) => !out.some((other, otherIndex) =>
    otherIndex < index && other.at < reference.at && other.end >= reference.end,
  ));
}

/**
 * The wrong-kind problem of a design token referenced inside a larger
 * token value (Astryx 0.7.17 checkTypedValue's non-whole var() arm).
 */
function innerTokenKindProblem(thing, type, value, tokenTypes, variableKinds) {
  if (type === 'other' || /^var\(/i.test(value.trim()) && matchingParen(value.trim(), 3) === value.trim().length - 1) return null;
  const ofKind = new Map();
  for (const wanted of ['color', 'size', 'number', 'time', 'easing', 'font', 'shadow']) {
    const found = Object.entries(tokenTypes ?? {}).find(([, kind]) => kind === wanted);
    if (found) ofKind.set(wanted, found[0]);
  }
  for (const reference of editorVarReferences(value)) {
    const inner = new RegExp(String.raw`^var\(\s*(${customProperty})\s*(?:,[\s\S]*)?\)$`, 'i').exec(reference.text);
    if (!inner) continue;
    const token = inner[1];
    const kind = tokenTypes?.[token];
    if (!kind || kind === 'other' || kind === type) continue;
    const example = kindExample(kind, token);
    if (!example) continue;
    const substituted = value.slice(0, reference.at) + example + value.slice(reference.end);
    if (tokenTypeValueFits(type, substituted, thing, variableKinds)) continue;
    const takes = [...ofKind].find(([otherKind, otherToken]) => {
      if (otherKind === kind) return false;
      const otherExample = kindExample(otherKind, otherToken);
      const sample = value.slice(0, reference.at) + otherExample + value.slice(reference.end);
      return otherExample && tokenTypeValueFits(type, sample, thing, variableKinds);
    })?.[0];
    if (takes) {
      return `${thing} is a ${type}; in "${value}", ${token} sits where a ${takes} goes, and ${token} is a ${kind}, so the browser would drop the value.`;
    }
  }
  return null;
}

/**
 * The wrong-kind or bad-fallback problem of a token value that is one
 * var() with an optional fallback, as Astryx 0.7.17 checkTypedValue
 * reports it: a design token of another kind is refused even when the
 * fallback is valid, and the fallback is recursively checked as a value
 * of the token's kind (a literal that is not one is named as written).
 * Bounded: math-function fallbacks and var() uses inside larger fallback
 * text are accepted unchecked; the deep calc() analysis of fallbacks is
 * not ported.
 * @param {string} thing the token being set
 * @param {string} type its editorTokenType kind (never 'other')
 * @param {string} wholeText the whole var() as written, trimmed
 * @param {string} refName the referenced custom property
 * @param {string | undefined} fallbackPart the comma and fallback, if any
 * @param {Record<string, string>} [tokenTypes] editorTokenType per design token
 * @param {number} [depth] recursion guard
 */
export function editorTokenVarTypeProblem(thing, type, wholeText, refName, fallbackPart, tokenTypes, depth = 0) {
  const refType = tokenTypes?.[refName];
  if (refType != null && refType !== type) {
    return `${thing} is a ${type}; ${refName} is a ${refType}.`;
  }
  if (fallbackPart == null || depth >= 8) return null;
  const fallback = fallbackPart.slice(1).trim();
  if (!fallback) {
    return `${thing} is a ${type}; "${wholeText}" has an empty fallback, which leaves it with no value when the variable is unset.`;
  }
  const nested = new RegExp(String.raw`^var\(\s*(${customProperty})\s*(,[\s\S]*)?\)$`, 'i').exec(fallback);
  if (nested) {
    return editorTokenVarTypeProblem(thing, type, fallback, nested[1], nested[2], tokenTypes, depth + 1);
  }
  if (/\bvar\(/i.test(fallback) || /^[a-z-]+\(/i.test(fallback)) return null;
  if (!tokenTypeLiteralFits(type, fallback, thing)) {
    return `${thing} is ${richTypeDescription(type)}; "${fallback}" is not one.`;
  }
  return null;
}

const commonSizeUnits = ['rem', 'px', 'em', 'vh', 'vw', 'ch', '%'];
const mathTypeSamples = {
  number: '1', percent: '1%', length: '1px', time: '1s', angle: '1deg',
  frequency: '1hz', resolution: '1dppx',
};

function expectedMathKinds(matches) {
  return new Set(Object.entries(mathTypeSamples).filter(([, sample]) => matches(sample)).map(([kind]) => kind));
}

/** css-tree property grammars for the properties the bounded table covers (Astryx 0.7.17, long alternatives cut as grammarText does). */
const propertyGrammarTexts = {
  "grid-column": "<grid-line> [ / <grid-line> ]?",
  "grid-row": "<grid-line> [ / <grid-line> ]?",
  "overflow": "[ visible | hidden | clip | scroll | auto ]{1,2} | <-non-standard-overflow>",
  "overflow-wrap": "normal | break-word | anywhere",
  "word-break": "normal | break-all | keep-all | break-word | auto-phrase",
  "font-family": "[ <family-name> | <generic-family> ]#",
  "box-shadow": "none | <shadow>#",
  "transition-duration": "<time>#",
  "transition-timing-function": "<easing-function>#",
  "border-radius": "<length-percentage [0,∞]>{1,4} [ / <length-percentage [0,∞]>{1,4} ]?",
  "padding": "<'padding-top'>{1,4}",
  "margin": "<'margin-top'>{1,4}",
  "gap": "<'row-gap'> <'column-gap'>?",
  "row-gap": "normal | <length-percentage>",
  "column-gap": "normal | <length-percentage>",
  "border-width": "<line-width>{1,4}",
  "border-style": "<line-style>{1,4}",
  "font-size": "<absolute-size> | <relative-size> | <length-percentage [0,∞]> | math",
  "font-weight": "<font-weight-absolute> | bolder | lighter",
  "line-height": "normal | <number> | <length> | <percentage>",
  "letter-spacing": "normal | <length-percentage>",
  "outline-width": "<line-width>",
  "outline-style": "auto | <outline-line-style>",
  "outline": "<'outline-width'> || <'outline-style'> || <'outline-color'>",
  "outline-offset": "<length>",
  "flex-basis": "content | <'width'>",
  "flex-grow": "<number>",
  "flex-shrink": "<number>",
  "text-decoration-line": "none | [ underline || overline || line-through || blink ] | spelling-error | grammar-error",
  "aspect-ratio": "auto || <ratio>",
  "opacity": "<opacity-value>",
  "width": "auto | <length-percentage [0,∞]> | min-content | max-content | fit-content | fit-content( <length-percentage [0,∞]> ) | …",
  "height": "auto | <length-percentage [0,∞]> | min-content | max-content | fit-content | fit-content( <length-percentage [0,∞]> ) | …",
  "inline-size": "<'width'>",
  "block-size": "<'width'>",
  "min-width": "auto | <length-percentage [0,∞]> | min-content | max-content | fit-content | fit-content( <length-percentage [0,∞]> ) | …",
  "min-height": "auto | <length-percentage [0,∞]> | min-content | max-content | fit-content | fit-content( <length-percentage [0,∞]> ) | …",
  "min-inline-size": "<'min-width'>",
  "min-block-size": "<'min-width'>",
  "max-width": "none | <length-percentage [0,∞]> | min-content | max-content | fit-content | fit-content( <length-percentage [0,∞]> ) | …",
  "max-height": "none | <length-percentage [0,∞]> | min-content | max-content | fit-content | fit-content( <length-percentage [0,∞]> ) | …",
  "max-inline-size": "<'max-width'>",
  "max-block-size": "<'max-width'>",
  "align-items": "normal | stretch | <baseline-position> | [ <overflow-position>? <self-position> ] | anchor-center",
  "align-self": "auto | normal | stretch | <baseline-position> | <overflow-position>? <self-position> | anchor-center",
  "justify-content": "normal | <content-distribution> | <overflow-position>? [ <content-position> | left | right ]",
  "justify-items": "normal | stretch | <baseline-position> | <overflow-position>? [ <self-position> | left | right ] | legacy | …",
  "padding-block": "<'padding-top'>{1,2}",
  "padding-inline": "<'padding-top'>{1,2}",
  "margin-block": "<'margin-top'>{1,2}",
  "margin-inline": "<'margin-top'>{1,2}",
  "border-block-width": "<'border-top-width'>{1,2}",
  "border-inline-width": "<'border-top-width'>{1,2}",
  "border-block-style": "<'border-top-style'>{1,2}",
  "border-inline-style": "<'border-top-style'>{1,2}",
  "padding-top": "<length-percentage [0,∞]>",
  "padding-right": "<length-percentage [0,∞]>",
  "padding-bottom": "<length-percentage [0,∞]>",
  "padding-left": "<length-percentage [0,∞]>",
  "padding-block-start": "<'padding-top'>",
  "padding-block-end": "<'padding-top'>",
  "padding-inline-start": "<'padding-top'>",
  "padding-inline-end": "<'padding-top'>",
  "margin-top": "<length-percentage> | auto | <anchor-size()>",
  "margin-right": "<length-percentage> | auto | <anchor-size()>",
  "margin-bottom": "<length-percentage> | auto | <anchor-size()>",
  "margin-left": "<length-percentage> | auto | <anchor-size()>",
  "margin-block-start": "<'margin-top'>",
  "margin-block-end": "<'margin-top'>",
  "margin-inline-start": "<'margin-top'>",
  "margin-inline-end": "<'margin-top'>",
  "border-top-width": "<line-width>",
  "border-right-width": "<line-width>",
  "border-bottom-width": "<line-width>",
  "border-left-width": "<line-width>",
  "border-block-start-width": "<'border-top-width'>",
  "border-block-end-width": "<'border-top-width'>",
  "border-inline-start-width": "<'border-top-width'>",
  "border-inline-end-width": "<'border-top-width'>",
  "border-top-style": "<line-style>",
  "border-right-style": "<line-style>",
  "border-bottom-style": "<line-style>",
  "border-left-style": "<line-style>",
  "border-block-start-style": "<'border-top-style'>",
  "border-block-end-style": "<'border-top-style'>",
  "border-inline-start-style": "<'border-top-style'>",
  "border-inline-end-style": "<'border-top-style'>"
};

function mathKindCompatible(kind, expected) {
  if (kind === 'any' || expected.size === 0) return true;
  const parts = kind.endsWith('%') ? [kind.slice(0, -1), 'percent'] : [kind];
  return parts.some(part => expected.has(part));
}

/** The function names the reference CLI's value tokenization leaves out. */
const VALUE_TOKEN_FORM =
  /\b(?:light-dark|var|calc|(?:repeating-)?(?:linear|radial|conic)-gradient)\(/g;

/** A token: a number with its minus sign, or a word or number. */
const SIGNED_OR_WORD =
  /(?<![a-z0-9.%)])-(?=\.?\d)\d*\.?\d+(?:e[+-]?\d+)?[a-z%]*|[a-z0-9.%]+/g;

/**
 * The tokens of a value: its words and numbers in order, the names of the
 * functions it is written in out — Astryx 0.7.17 tokensOf
 * (api/theme-edit/_normal.mjs).
 */
const valueTokens = text =>
  String(text).toLowerCase().replace(VALUE_TOKEN_FORM, '(').match(SIGNED_OR_WORD) ?? [];

/**
 * Whether two tokens are one: the same word, or the same number with a unit
 * added or taken off — Astryx 0.7.17 sameToken.
 */
const sameValueToken = (a, b) => {
  if (a === b) return true;
  const numeric = w => {
    const match = /^(-?\d*\.?\d+(?:e[+-]?\d+)?)(px|rem|em|pt|%)?$/.exec(w);
    return match ? {n: Number(match[1]), unit: match[2] ?? ''} : null;
  };
  const x = numeric(a);
  const y = numeric(b);
  return Boolean(x && y && x.n === y.n && (!x.unit || !y.unit));
};

/**
 * The units no CSS value is written to a thousandth of (a thousandth of a
 * pixel or of a millisecond is below anything a screen or a person tells
 * apart), so three digits after a comma there group thousands. Astryx
 * 0.7.17 _normal.mjs WHOLE_UNITS.
 */
const WHOLE_UNITS = new Set(['px', 'ms']);

/**
 * A text with each comma between digits, outside parentheses, read as a
 * number mark: a decimal point (`1,5rem`, `1,125rem`, `0,500`), or a
 * thousands mark before exactly three digits after a whole number other
 * than 0 (`1,000`) where the setting's numbers are whole thousands (a
 * weight, 1 to 1000) or the number is in a unit no value is written to a
 * thousandth of (`1,200px`, `1,000ms`; see WHOLE_UNITS). Inside a function
 * (`rgb(255,0,0)`) a comma separates arguments. Astryx 0.7.17 commaNumbers.
 */
function commaNumbers(text, thousands = false) {
  let depth = 0;
  let out = '';
  let plain = '';
  const flush = () => {
    // (A number starts a word: the digits of a hex color or of a word
    // before a comma are no number.)
    out += plain.replace(
      /(?<![\w#.])(\d+),(\d+)(?![\d.,])(?=([a-z]+)?)/gi,
      (_, a, b, unit) =>
        (thousands || WHOLE_UNITS.has(String(unit).toLowerCase())) &&
        b.length === 3 &&
        !/^0+$/.test(a)
          ? `${a}${b}`
          : `${a}.${b}`,
    );
    plain = '';
  };
  for (const c of String(text)) {
    if (c === '(') {
      if (depth === 0) flush();
      depth += 1;
    }
    if (depth > 0) out += c;
    else plain += c;
    if (c === ')' && depth > 0) depth -= 1;
  }
  flush();
  return out;
}

/**
 * A value with each unit split off its number by a space joined to it
 * (`20 px`, `200 ms`), when the word is a CSS unit. Astryx 0.7.17
 * unitsJoined (api/theme-edit/_css.mjs).
 */
function unitsJoined(text) {
  return String(text).replace(
    /(\d)\s+(%|[a-z]+)(?=$|[\s,/)])/gi,
    (all, digit, unit) =>
      unit === '%' || CSS_UNIT_TYPES[unit.toLowerCase()] ? `${digit}${unit}` : all,
  );
}

/**
 * Whether a property's grammar takes only whole numbers (z-index, order):
 * an integer type and no other numeric type in its grammar, as Astryx
 * 0.7.17 takesWholeNumbersOnly decides it through css-tree.
 */
function takesWholeNumbersOnly(property) {
  const support = cssTreeSupport();
  const syntax = cssPropertyGrammar(property);
  if (!support || !syntax) return false;
  const found = new Set();
  const seen = new Set();
  const walk = node => {
    if (!node) return;
    support.definitionSyntax.walk(node, inner => {
      if (inner.type === 'Type') {
        found.add(inner.name);
        if (!seen.has(inner.name)) {
          seen.add(inner.name);
          walk(support.lexer.types[inner.name]?.syntax);
        }
      } else if (inner.type === 'Property' && !seen.has(`'${inner.name}'`)) {
        seen.add(`'${inner.name}'`);
        walk(support.lexer.properties[inner.name]?.syntax);
      }
    });
  };
  walk(syntax);
  return found.has('integer') &&
    ![...found].some(name =>
      /^(?:number|length|percentage|length-percentage|dimension|angle|time|frequency|resolution|flex|ratio)$/.test(name));
}

/**
 * Whether a comma between a setting's digits groups thousands: its numbers
 * are weights (whole hundreds up to 1000) or the property takes only whole
 * numbers (z-index, order), so no comma there can be a decimal one.
 * Astryx 0.7.17 thousandsSetting.
 */
function thousandsSetting(thing) {
  const t = String(thing).toLowerCase();
  return (
    /^(?:font-weight|headings)$|^--font-weight/.test(t) ||
    (/^[a-z][a-z-]*$/.test(t) && takesWholeNumbersOnly(t))
  );
}

/**
 * A value without the debris a copy brings along: a trailing `;`, a
 * `!important`, a comment, an old browser hack's escape at its end (`\9`,
 * `\0`). Astryx 0.7.17 withoutCopyDebris.
 */
export function withoutCopyDebris(value) {
  return String(value)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s*!\s*important\b/gi, '')
    .replace(/[\s;]+$/, '')
    .replace(/\s*\\[09]$/, '')
    .trim();
}

/**
 * A light and a dark color typed as a pair: labeled (`light: red; dark:
 * blue`), a JSON-ish object spelling, or two colors with a slash or a
 * comma between (`red / blue`, `red, blue`). Null when the value is no
 * such pair; the caller checks that both are colors. Astryx 0.7.17
 * colorPair (api/theme-edit/_normal.mjs).
 */
function typedColorPair(value) {
  const v = String(value).trim();
  const unq = x =>
    x.trim().replace(/^(["'])(.*)\1$/, '$2').trim();
  const labeled =
    /^\{?\s*["']?(light|dark)["']?\s*[:=]\s*(.+?)\s*(?:[;,]\s*|\s+)["']?(light|dark)["']?\s*[:=]\s*(.+?)\s*;?\s*\}?$/i.exec(v);
  if (labeled && labeled[1].toLowerCase() !== labeled[3].toLowerCase()) {
    const a = unq(labeled[2]);
    const b = unq(labeled[4]);
    return labeled[1].toLowerCase() === 'light'
      ? {light: a, dark: b}
      : {light: b, dark: a};
  }
  const two = /^([^\s,/()]+)\s*(?:\s\/\s|,)\s*([^\s,/()]+)$/.exec(v);
  if (two) return {light: unq(two[1]), dark: unq(two[2])};
  return null;
}

/** Whether a fixed opaque color reads as one, as colorProblem decides it. */
const fixedColor = value => editorFixedOpaqueColor(value) != null;

/**
 * A typed value as the repair gate reads it, in one reading: escapes and
 * full-width characters as the characters they are, a letter O inside a
 * number as a zero, a comma between digits as a decimal point (or before
 * exactly three digits, after a whole number other than 0, a thousands
 * mark), and without what is not the value: quotes and braces around it, a
 * label before it (`accent: red`), a flag inside it (`--mode dark`) or a
 * flag's label after it (`mode: dark`), copy debris (`;`, `!important`,
 * comments), and the axes of a Google Fonts family spec (`Inter:wght@400`
 * is the family Inter). Astryx 0.7.17 typedReading.
 * @param {string} typed
 * @param {{thousands?: boolean, fallback?: boolean}} [opts] `thousands` for
 *   a setting whose numbers are weights; `fallback` (default true) reads an
 *   app's own variable with a fallback as the fallback, false keeps the
 *   variable as typed
 */
export function editorTypedReading(typed, {thousands = false, fallback = true} = {}) {
  let t = String(typed ?? '')
    .replace(/\\(?:u\{?([0-9a-f]{4,6})\}?|x([0-9a-f]{2}))/gi, (_, u, x) =>
      String.fromCodePoint(parseInt(u ?? x, 16)),
    )
    .replace(/\\(?=[#"' ])/g, '')
    .normalize('NFKC')
    .trim();
  t = t
    // A mode's label in any spelling (`dark mode: red`), before the
    // trailing-label reading can take `mode: red` for one.
    .replace(
      /^\s*\{?\s*["']?(?:(?:light|dark)[\s_-]*mode|mode[\s_-]*(?:light|dark))["']?\s*[:=]\s*/i,
      '',
    )
    .replace(
      /\s+--(mode|state|on|when)(?:\s*=\s*|\s+)("[^"]*"|'[^']*'|\S+)/gi,
      '',
    )
    .replace(
      /\s+(mode|theme|state|part|on|variant|size|when)\s*[:=]\s*[a-z][a-z0-9:-]*\s*;?\s*$/i,
      '',
    );
  t = withoutCopyDebris(t)
    // A flag's label before the value (`state=hover 4px`).
    .replace(
      /^(mode|theme|state|part|on|variant|size|when)\s*[:=]\s*[a-z][a-z0-9:-]*\s+(?=\S)/i,
      '',
    );
  const spec = /^([a-z][a-z +]*):(?:ital,)?(?:wght|ital)@/i.exec(t);
  if (spec) t = spec[1].replace(/\+/g, ' ');
  const labeledPair = typedColorPair(t);
  t =
    labeledPair &&
    fixedColor(labeledPair.light) &&
    fixedColor(labeledPair.dark)
      ? t
      : t.replace(
          /^\s*\{?\s*["']?(?:--)?[a-z][a-z0-9 _-]*["']?\s*[:=](?!\/\/)\s*/i,
          '',
        );
  t = t
    .replace(/["']?\s*\}\s*$/, '')
    .replace(
      /^(["'`“‘「『«])(.*?)(["'`”’」』»])$/,
      '$2',
    )
    .replace(/,\s*$/, '')
    .trim();
  t = commaNumbers(
    // A dot after a number's digits (`18.`, `16.px`) is no part of it, and
    // a unit split off by a space (`20 px`, `200 ms`) is its number's.
    unitsJoined(
      t
        .replace(
          /(\d)([oO]+)(?![a-z])/g,
          (_, d, os) => d + '0'.repeat(os.length),
        )
        .replace(/(\d)\.(?=[a-z%]|\s|$)/gi, '$1'),
    ),
    thousands,
  )
    .replace(/\b0x([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})\b/gi, '#$1')
    .toLowerCase();
  // An app's own variable with a fallback (`var(--brand, #e11d48)`) is the
  // fallback; Tailwind's arbitrary value (`rounded-[12px]`) is the value.
  if (fallback) t = t.replace(/^var\(\s*--[a-z0-9-]+\s*,\s*(.+)\)$/, '$1');
  t = t.replace(/^[a-z]+(?:-[a-z]+)?-\[(.+)\]$/, '$1');
  // A light and a dark color typed as a pair (`light: red; dark: blue`,
  // `red / blue`) is that light-dark() pair.
  // Both halves colors: `Inter, 600` is a family list, no pair.
  const pair = typedColorPair(t);
  return pair && fixedColor(pair.light) && fixedColor(pair.dark)
    ? `light-dark(${pair.light}, ${pair.dark})`
    : t;
}

/**
 * Documented readings: each typed word and the exact value it means,
 * registered by the table that documents it (a dial's words, a Tailwind
 * class, a property word). A repair may offer only these for a word that
 * was not typed as the value. Astryx 0.7.17 READINGS.
 * @type {Map<string, Set<string>>}
 */
const READINGS = new Map();

/** Register a documented table's readings with the repair allowlist. */
function documentReadings(pairs) {
  for (const [w, v] of pairs) {
    const k = String(w).trim().toLowerCase();
    if (!READINGS.has(k)) READINGS.set(k, new Set());
    READINGS.get(k).add(String(v).toLowerCase());
  }
}

/**
 * Documented numeric tables (a rung and its number), each for the settings
 * that document it: a number typed for one of those settings may be
 * offered as its nearest rung. Astryx 0.7.17 NUMERIC_TABLES.
 * @type {Array<{things: string[], table: Array<[string, number]>, domain: [number, number]}>}
 */
const NUMERIC_TABLES = [];

/** Register a documented numeric table with the repair allowlist. */
function documentNumericTable(things, table, domain = [-Infinity, Infinity]) {
  if (table.length) NUMERIC_TABLES.push({things, table, domain});
}

/**
 * Documented ranges: a number typed past either end of a setting's range
 * may be offered as that end. Astryx 0.7.17 RANGES.
 * @type {Array<{things: string[], min: number, max: number}>}
 */
const RANGES = [];

/** Register a setting's documented range with the repair allowlist. */
function documentRange(things, min, max) {
  RANGES.push({things, min, max});
}

/**
 * The documented words a typed word may be a typo of, item by item in a
 * list (the CSS generic families, the font presets). Astryx 0.7.17
 * TYPO_WORDS, bounded to the static lists (the oracle adds the fonts of
 * the system it runs on, which no bounded port can know).
 * @type {Set<string>}
 */
const TYPO_WORDS = new Set();

/** Register documented words a typed list item may be a typo of. */
function documentTypoWords(words) {
  for (const w of words) TYPO_WORDS.add(String(w).toLowerCase());
}

/** Whether a registered setting list names a setting (a trailing `*` is a prefix). */
const names = (things, key) =>
  things.some(t => (t.endsWith('*') ? key.startsWith(t.slice(0, -1)) : t === key));

/** Weight words beyond the headings dial's, as their numbers (Astryx 0.7.17 WEIGHT_WORDS). */
const WEIGHT_WORDS = {
  thin: '100', extralight: '200', light: '300', regular: '400', normal: '400',
  medium: '500', semibold: '600', bold: '700', heavy: '800', extrabold: '800',
  ultrabold: '800', black: '900',
};

/** Heading weights (`headings` dial): rung -> font-weight (Astryx 0.7.17 HEADING_WEIGHTS). */
const HEADING_WEIGHTS = {
  light: '300', regular: '400', medium: '500', semibold: '600', bold: '700', heavy: '800',
};

/** Heading letter spacing (`headings` dial): rung -> letter-spacing (Astryx 0.7.17 HEADING_TRACKING). */
const HEADING_TRACKING = {tight: '-0.02em', tighter: '-0.04em', normal: '0', wide: '0.02em'};

/** The text-size rungs, in px (Astryx 0.7.17 TEXT_SIZE). */
const TEXT_SIZE = [['small', 13], ['medium', 14], ['large', 15], ['larger', 16]];

/** The spacing rungs, as factors (Astryx 0.7.17 SPACING). */
const SPACING = [['tight', 0.75], ['compact', 0.875], ['medium', 1], ['roomy', 1.125], ['spacious', 1.25]];

/** The `type` preset scale ratios (Astryx 0.7.17 TYPE_STYLES). */
const TYPE_RATIOS = [['compact', 1.15], ['standard', 1.2], ['editorial', 1.3], ['display', 1.4]];

/** Tailwind's radius classes, as the corners value each one is (Astryx 0.7.17 TAILWIND_RADIUS). */
const TAILWIND_RADIUS = {
  'rounded-none': 'square', 'rounded-sm': '2px', rounded: '4px', 'rounded-md': '6px',
  'rounded-lg': '8px', 'rounded-xl': '12px', 'rounded-2xl': '16px', 'rounded-3xl': '24px',
  'rounded-full': 'pill',
};

/** Words for more or less room, as the spacing rung each one means (Astryx 0.7.17 DENSITY_WORDS). */
const DENSITY_WORDS = {
  airy: 'roomy', loose: 'roomy', relaxed: 'roomy', comfortable: 'roomy',
  open: 'roomy', sparse: 'roomy', generous: 'roomy',
  dense: 'compact', cramped: 'compact', condensed: 'compact', packed: 'compact',
};

/**
 * Words with a documented reading on a CSS property: the exact value each
 * one means (Astryx 0.7.17 PROPERTY_WORDS).
 */
const PROPERTY_WORDS = {
  opacity: {half: '0.5', 'half-transparent': '0.5', opaque: '1', solid: '1'},
  'text-transform': {
    caps: 'uppercase', 'all-caps': 'uppercase', upper: 'uppercase',
    lower: 'lowercase', title: 'capitalize', 'no-caps': 'none',
  },
  'border-radius': {round: '9999px', rounded: '9999px', pill: '9999px', circle: '50%', square: '0'},
};

/**
 * Font presets: the family, then its fallbacks (Astryx 0.7.17 FONTS and
 * OPEN_FONTS, as fontStack writes each stack).
 */
const FONT_PRESET_STACKS = {
  system: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  tahoma: 'Tahoma, Verdana, "Segoe UI", sans-serif',
  verdana: 'Verdana, Tahoma, sans-serif',
  segoe: '"Segoe UI", Tahoma, sans-serif',
  helvetica: 'Helvetica, Arial, sans-serif',
  georgia: 'Georgia, "Times New Roman", serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
  courier: '"Courier New", Courier, monospace',
  rounded: 'Nunito, "Varela Round", system-ui, sans-serif',
  comic: '"Comic Sans MS", "Comic Neue", cursive',
  inter: 'Inter, system-ui, sans-serif',
  roboto: 'Roboto, system-ui, sans-serif',
  poppins: 'Poppins, system-ui, sans-serif',
  figtree: 'Figtree, system-ui, sans-serif',
  'dm-sans': '"DM Sans", system-ui, sans-serif',
  manrope: 'Manrope, system-ui, sans-serif',
  'space-grotesk': '"Space Grotesk", system-ui, sans-serif',
  'ibm-plex-sans': '"IBM Plex Sans", system-ui, sans-serif',
  'ibm-plex-mono': '"IBM Plex Mono", ui-monospace, monospace',
  'jetbrains-mono': '"JetBrains Mono", ui-monospace, monospace',
  nunito: 'Nunito, system-ui, sans-serif',
  'source-serif': '"Source Serif 4", Georgia, serif',
  'mona-sans': '"Mona Sans", system-ui, sans-serif',
  geist: '"Geist Sans", system-ui, sans-serif',
  'geist-mono': '"Geist Mono", ui-monospace, monospace',
};

/** The font preset's stack as the oracle's fontStack writes it, or null. */
/**
 * The font dial words that name no family a system ships, with the stack
 * each stands for: Astryx 0.7.17 FONTS entries whose first family is not
 * the word itself and is no system family (fontStack, isSystemFamily).
 */
const FONT_DIAL_WORD_STACKS = {
  system: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  segoe: '"Segoe UI", Tahoma, sans-serif',
  mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
  rounded: 'Nunito, "Varela Round", system-ui, sans-serif',
  comic: '"Comic Sans MS", "Comic Neue", cursive',
};
function editorFontStack(word) {
  const w = String(word).trim().toLowerCase();
  if (!Object.hasOwn(FONT_PRESET_STACKS, w)) return null;
  const parts = FONT_PRESET_STACKS[w].split(/,(.+)/s);
  const family = parts[0].trim().replace(/"/g, '');
  const fallbacks = (parts[1] ?? '').trim();
  return `${/\s/.test(family) ? `"${family}"` : family}, ${fallbacks}`.toLowerCase();
}

/** The CSS absolute-size keywords that are no text-size rung, as the px CSS gives each at a 16px root. */
const CSS_SIZE_KEYWORDS = {'xx-small': 9, 'x-small': 10, 'x-large': 24, 'xx-large': 32, 'xxx-large': 48};

/** The headings rung nearest a weight number. */
const weightRung = weight =>
  Object.entries(HEADING_WEIGHTS).reduce((a, b) =>
    Math.abs(Number(b[1]) - weight) < Math.abs(Number(a[1]) - weight) ? b : a,
  )[0];

// Astryx 0.7.17 documented readings registrations (_normal.mjs/_check.mjs
// module scope), everything static the oracle registers.
documentReadings([['more', 'less'], ['less', 'more']]);
documentReadings(Object.entries(TAILWIND_RADIUS));
documentReadings(Object.values(PROPERTY_WORDS).flatMap(m => Object.entries(m)));
documentReadings(Object.entries(WEIGHT_WORDS));
documentReadings(Object.entries(WEIGHT_WORDS).map(([w, n]) => [n, w]));
documentReadings(Object.entries(DENSITY_WORDS));
documentReadings(Object.keys(FONT_PRESET_STACKS).map(w => [w, editorFontStack(w)]));
documentReadings(TEXT_SIZE.map(([name, px]) => [name, `${px}px`]));
documentReadings(Object.entries(HEADING_TRACKING));
// `bold` given a no (false, off) is the normal weight.
documentReadings(['false', 'off', 'no', 'none'].map(w => [w, 'normal']));
documentReadings(
  Object.entries(CSS_SIZE_KEYWORDS)
    .filter(([, px]) => px >= 10 && px <= 32)
    .map(([w, px]) => [w, String(px)]),
);
// A weight word read as the headings rung its number is nearest.
documentReadings(Object.entries(WEIGHT_WORDS).map(([w, n]) => [w, weightRung(Number(n))]));
// Words for no rounding: corners square. Words for no space: spacing's tightest rung.
documentReadings(['0', '0%', 'none', 'sharp', 'zero', 'no', 'flat'].map(w => [w, 'square']));
documentReadings(['0', 'none', 'zero', 'no', 'off'].map(w => [w, 'tight']));
// Dial-value words: surfaces flat, modes.
documentReadings(['none', 'off', 'no', '0', 'false', 'flat'].map(w => [w, 'flat']));
documentReadings(['true', 'yes', 'on', '1'].map(w => [w, 'dark-only']));
documentReadings(['true', 'yes', 'on', '1'].map(w => [w, 'light-only']));
// Old keywords no current browser applies: cursor hand is pointer.
documentReadings([['hand', 'pointer']]);
// Words people use for a dial's values, by dial (Astryx 0.7.17 DIAL_WORDS;
// a word of two dials, as `bordered` is, reads as each).
documentReadings(
  Object.values({
    surfaces: {
      elevated: 'raised', elevation: 'raised', shadow: 'raised', shadows: 'raised',
      lifted: 'raised', frosted: 'glass', blur: 'glass', blurred: 'glass',
      translucent: 'glass', bordered: 'outlined', border: 'outlined', borders: 'outlined',
      lined: 'outlined', outline: 'outlined', plain: 'flat', minimal: 'flat',
    },
    buttons: {
      uppercase: 'caps', upper: 'caps', allcaps: 'caps', capitals: 'caps',
      tint: 'soft', tinted: 'soft', subtle: 'soft', outlined: 'outline',
      bordered: 'outline', ghost: 'outline', filled: 'solid', fill: 'solid',
    },
    mode: {
      auto: 'both', system: 'both', default: 'both',
      light: 'light-only', dark: 'dark-only',
    },
  }).flatMap(words => Object.entries(words)),
);

documentNumericTable(['type'], TYPE_RATIOS, [1, 2]);
documentNumericTable(
  ['headings', 'font-weight'],
  Object.entries(HEADING_WEIGHTS).map(([w, n]) => [w, Number(n)]),
  [1, 1000],
);
// A font weight runs from 1 to 1000.
documentRange(['font-weight', '--font-weight-*'], 1, 1000);
documentNumericTable(['spacing'], SPACING);
documentNumericTable(['text-size'], TEXT_SIZE);
// The text size number is the body size in pixels, 10 to 32; vibrancy runs 0 to 100.
documentRange(['text-size'], 10, 32);
documentRange(['vibrancy'], 0, 100);

documentTypoWords([...genericFamilies]);
documentTypoWords(Object.keys(FONT_PRESET_STACKS));

/** The dials with a scale, which `more` and `less` step (Astryx 0.7.17). */
const SCALED_DIALS = ['corners', 'spacing', 'vibrancy', 'text-size'];

/**
 * A dial's documented fallback values, which a repair may always offer for
 * that dial (Astryx 0.7.17 DECLARED_VALUES).
 */
const DECLARED_VALUES = {
  base: ['none'],
  mode: ['both', 'light-only', 'dark-only'],
};

/**
 * A base name as the editor reads one: a path's last part, camelCase in
 * dashes, the package's `theme-` off (`@astryxdesign/theme-butter` is
 * butter). Astryx 0.7.17 baseWord.
 */
function baseWord(v) {
  return (
    String(v ?? '')
      .trim()
      .replace(/[\\/]+$/, '')
      .replace(/^.*[\\/]/, '')
      .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
      .toLowerCase()
      .replace(/[\s_]+/g, '-')
      .replace(/^(@astryxdesign\/)?theme-|-theme$/g, '')
  );
}

/** The editor's dial names (Astryx 0.7.17 DIALS keys). */
const EDITOR_DIALS = new Set([
  'corners', 'spacing', 'accent', 'neutral', 'success', 'warning', 'danger', 'info',
  'vibrancy', 'font', 'headings', 'surfaces', 'buttons', 'type', 'text-size', 'base', 'mode',
]);

/** The words a dial takes alone, as its `values` lists them (Astryx 0.7.17 dialWords). */
const DIAL_VALUES = {
  corners: 'square|small|medium|large|round|pill|more|less',
  spacing: 'tight|compact|medium|roomy|spacious|more|less',
  vibrancy: 'more|less',
  font: 'system|tahoma|verdana|segoe|helvetica|georgia|serif|mono|courier|rounded|comic|inter|roboto|poppins|figtree|dm-sans|manrope|space-grotesk|ibm-plex-sans|ibm-plex-mono|jetbrains-mono|nunito|source-serif|mona-sans|geist|geist-mono',
  headings: 'light|regular|medium|semibold|bold|heavy|tight|tighter|normal|wide',
  surfaces: 'flat|outlined|raised|glass',
  buttons: 'solid|outline|soft|caps',
  type: 'compact|standard|editorial|display',
  'text-size': 'small|medium|large|larger|more|less',
  base: 'neutral|butter|chocolate|gothic|matcha|stone|y2k|none',
  mode: 'both|light-only|dark-only',
};

function dialWords(key) {
  const values = Object.hasOwn(DIAL_VALUES, key) ? DIAL_VALUES[key] : '';
  return new Set(
    values.split('|').map(w => w.trim().toLowerCase()).filter(w => /^[a-z][a-z-]*$/.test(w)),
  );
}

/**
 * A headings value with `and` or `&` between its words (`bold and wide`):
 * the list it names, as the headings reader splits it (Astryx 0.7.17 listWords).
 */
function listWords(thing, typed) {
  return thing === 'headings'
    ? String(typed).replace(/\s+(?:and|&)\s+/gi, ', ')
    : typed;
}

/** @param {string} w a token: its number and unit, or null (Astryx 0.7.17 numberOf). */
const numberOf = w => {
  const m = /^(-?\d*\.?\d+(?:e[+-]?\d+)?)(px|rem|em|pt|%)?$/.exec(w);
  return m ? {n: Number(m[1]), unit: m[2] ?? ''} : null;
};

/**
 * The numbers one typed token may be read as, each exact: as it is, rem or
 * em in px (x16), pt in px (x4/3), a percent as a share of one or of the
 * 16px base size, a share of one as a percent. Astryx 0.7.17 numberReadings.
 * @param {string} w
 * @returns {Set<string>}
 */
function numberReadings(w) {
  const r2 = x => String(Math.round(x * 100) / 100);
  const m = numberOf(w);
  const out = new Set();
  if (!m) return out;
  out.add(r2(m.n));
  if (m.unit === 'rem' || m.unit === 'em') out.add(r2(m.n * 16));
  if (m.unit === 'pt') out.add(r2((m.n * 4) / 3));
  if (m.unit === '%') {
    out.add(r2(m.n / 100));
    out.add(r2((m.n * 16) / 100));
  }
  if (!m.unit && m.n > 0 && m.n < 1) out.add(r2(m.n * 100));
  return out;
}

/**
 * Whether the numbers of `offered` are the numbers of the whole typed
 * value written another exact way: position by position (numberReadings),
 * or one number that is a calc() of the typed lengths worked out. The rest
 * of `offered` is units and form words only. Astryx 0.7.17 numbersEqual.
 * @param {string} offered
 * @param {string} t the typed value, read
 */
function numbersEqual(offered, t) {
  // A number with its sign (see SIGNED_OR_WORD): -8px is never 8px.
  const NUM =
    /(?<![a-z0-9.%)])[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi;
  const rest = offered
    .replace(NUM, '')
    .replace(/px|rem|em|%|[\s(),/*+-]|calc|var/g, '');
  const want = offered.match(NUM)?.map(Number) ?? [];
  if (!want.length || rest) return false;
  const r2 = x => String(Math.round(x * 100) / 100);
  const typedNumbers = (
    t.match(
      /(?<![a-z0-9.%)])-?\d*\.?\d+(?:e[+-]?\d+)?(?:px|rem|em|pt|%)?|\d*\.?\d+(?:e[+-]?\d+)?(?:px|rem|em|pt|%)?/gi,
    ) ?? []
  ).map(numberReadings);
  // The typed value is numbers only (any words in it are read elsewhere).
  if (
    valueTokens(t).every(w => numberOf(w)) &&
    typedNumbers.length === want.length &&
    want.every((w, i) => typedNumbers[i].has(r2(w)))
  )
    return true;
  if (want.length !== 1) return false;
  const inner = /^\s*calc\(([^()]*)\)\s*$/i.exec(t)?.[1];
  if (!inner) return false;
  const scale =
    /^\s*(\d*\.?\d+)\s*(px|rem|em)?\s*([*/])\s*(\d*\.?\d+)\s*$/i.exec(inner);
  if (scale) {
    const a = Number(scale[1]) * (/r?em/i.test(scale[2] ?? '') ? 16 : 1);
    return (
      r2(scale[3] === '*' ? a * Number(scale[4]) : a / Number(scale[4])) ===
      r2(want[0])
    );
  }
  if (/[*/]/.test(inner)) return false;
  let total = 0;
  for (const m of inner.matchAll(/([+-]?)\s*(\d*\.?\d+)\s*(px|rem|em)?/gi)) {
    const x = Number(m[2]) * (/r?em/i.test(m[3] ?? '') ? 16 : 1);
    total += m[1] === '-' ? -x : x;
  }
  return r2(total) === r2(want[0]);
}

/** The hex of a parsed color's rgb, as css-color writes one. */
const hexOfRgb = rgb =>
  `#${rgb.slice(0, 3).map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('')}`;

/**
 * Several values of one kind (`-4px -8px`, `1.5 2`, `var(--a) var(--b)`):
 * the items, split as CSS splits them, and their kind (a number's unit, ''
 * for a bare number, `var` for a var()), when every item is of the first
 * one's kind; null otherwise (`all 200`). Astryx 0.7.17 sameKindValues.
 * @param {string} v
 * @returns {{items: string[], kind: string} | null}
 */
function sameKindValues(v) {
  const items = splitTop(String(v).trim(), ' ');
  const kind = x =>
    /^var\(/i.test(x)
      ? 'var'
      : (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?([a-z%]*)$/i.exec(x)?.[1]?.toLowerCase() ?? null);
  const first = kind(items[0] ?? '');
  if (items.length < 2 || first === null || items.some(x => kind(x) !== first))
    return null;
  return {items, kind: first};
}

/**
 * What a suggested value reads of the typed value: `true` when it is the
 * whole value under one of the gate's declared sources, an array of the
 * typed tokens it carries when it carries only part of them, or `false`
 * when it reads nothing typed. The bounded port of Astryx 0.7.17
 * readsTyped (api/theme-edit/_normal.mjs): the declared sources are the
 * value typed under the exact readings, a documented table, the
 * correction of a typo, several values of one kind read as the first, the
 * font shorthand's family, and the mode halves of light-dark(). The
 * oracle's saved-value and scope-word sources do not apply here: repair
 * vetting in this port reads one typed value with no theme state.
 * @param {{offered: string, typed: string, thing?: string, typedThing?: string, mode?: string}} line
 * @returns {true | number[] | {oneOf: number[]} | false}
 */
export function readsEditorTyped({offered, typed, thing = '', typedThing = '', mode = ''}) {
  const o = String(offered)
    .trim()
    .replace(/^(["'])(.*)\1$/, '$2')
    .toLowerCase();
  const key = String(thing).toLowerCase();
  const typedKey = String(typedThing || thing).toLowerCase();
  const t = editorTypedReading(listWords(typedKey, typed), {
    thousands: thousandsSetting(typedKey),
  });
  const T = valueTokens(t);
  const O = valueTokens(o);
  // (1) The value typed: a variable with a fallback as typed too, since
  // the fallback reading is for an app's own variable, never in place of a
  // design token typed with one.
  const asTyped = valueTokens(
    editorTypedReading(listWords(typedKey, typed), {
      thousands: thousandsSetting(typedKey),
      fallback: false,
    }),
  );
  if (
    O.length &&
    [T, asTyped].some(
      R => O.length === R.length && O.every((w, i) => sameValueToken(w, R[i])),
    )
  )
    return true;
  // (6) The typed color as one mode's half of light-dark(), every pair
  // read as the same mode's half.
  for (const side of [0, 1]) {
    const halves = o.replace(
      /light-dark\(\s*([^,()]+(?:\([^()]*\))?)\s*,\s*([^,()]+(?:\([^()]*\))?)\s*\)/g,
      (_, light, dark) => String(side === 0 ? light : dark).trim(),
    );
    const H = halves === o ? [] : valueTokens(halves);
    if (
      H.length &&
      H.length === T.length &&
      H.every((w, i) => sameValueToken(w, T[i]))
    )
      return true;
  }
  // Words joined into one name (`dark red` is darkred); numbers are never
  // joined (`12 16px` is two sizes, not 1216px).
  if (
    O.length === 1 &&
    T.length > 1 &&
    T.every(w => /^[a-z]+$/.test(w)) &&
    O[0] === T.join('')
  )
    return true;
  if (numbersEqual(o, t)) return true;
  // Two bare numbers typed with a comma between, offered as the slash pair
  // a grammar takes (`16,9` is `16 / 9`): the comma separated them.
  {
    const pair = /^\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*$/.exec(
      String(typed).replace(/^(["'])(.*)\1$/, '$2'),
    );
    if (pair && o.replace(/\s+/g, '') === `${pair[1]}/${pair[2]}`) return true;
  }
  // (5) A typo of a documented word in a list, item by item (`Inter,
  // san-serif` is `Inter, sans-serif`; `sytem` is the system font).
  {
    const ti = t.split(',').map(x => x.trim());
    const oi = o.split(',').map(x => x.trim());
    const bare = x => x.replace(/[\s_-]+/g, '');
    const same = (a, b) => {
      const A = valueTokens(a);
      const B = valueTokens(b);
      return A.length === B.length && A.every((w, i) => sameValueToken(w, B[i]));
    };
    if (
      ti.length === oi.length &&
      oi.some((x, i) => !same(x, ti[i])) &&
      oi.every(
        (x, i) =>
          same(x, ti[i]) ||
          (TYPO_WORDS.has(x) &&
            (bare(x) === bare(ti[i]) ||
              typoNear(ti[i], x) ||
              typoNear(bare(ti[i]), bare(x)))),
      )
    )
      return true;
  }
  // (7) A var() reference whose name is a typo of the one offered
  // (`var(--color-eror)` is var(--color-error)), the rest as typed.
  {
    const VAR = /var\(\s*(--[a-z0-9-]+)/g;
    const tNames = [...t.matchAll(VAR)].map(m => m[1]);
    const oNames = [...o.matchAll(VAR)].map(m => m[1]);
    if (
      tNames.length &&
      tNames.length === oNames.length &&
      t.replace(VAR, 'var(') === o.replace(VAR, 'var(') &&
      tNames.some((x, i) => x !== oNames[i]) &&
      tNames.every((x, i) => x === oNames[i] || typoNear(x, oNames[i]))
    )
      return true;
  }
  const color = readColor(t);
  if (
    /^#[0-9a-f]{3,8}$/.test(o) &&
    (color ? hexOfRgb(color.rgb) === o : editorColorValueOpaque(t) === o)
  )
    return true;
  // One half of a light and a dark pair: for the line that sets that mode,
  // or, as the light one, for a color dial, which makes both modes from
  // one color.
  const half = /^light-dark\(\s*([^,()]+?)\s*,\s*([^,()]+?)\s*\)$/.exec(t);
  if (half) {
    const [light, dark] = [half[1], half[2]];
    const shown = mode || '';
    if (shown === 'dark' ? o === dark : shown === 'light' ? o === light : false)
      return true;
    if (o === light && EDITOR_DIALS.has(key) && !key.startsWith('--')) return true;
  }
  // A base named by its package (@astryxdesign/theme-butter is butter).
  if (
    key === 'base' &&
    [
      t,
      String(typed)
        .trim()
        .replace(/^(["'])(.*)\1$/, '$2'),
    ].some(x => baseWord(x) === o)
  )
    return true;
  // (2) A documented reading of the whole value.
  const whole = [t, t.replace(/\s+/g, '-'), t.replace(/[\s-]+/g, '')];
  if (whole.some(k => READINGS.get(k)?.has(o))) return true;
  // A scale factor written as the dial's help writes it (x0.75) is that
  // number.
  const n = T.length === 1 ? numberOf(T[0].replace(/^x(?=\.?\d)/, '')) : null;
  if (n) {
    for (const {things, table, domain} of NUMERIC_TABLES)
      if (names(things, key) && n.n >= domain[0] && n.n <= domain[1]) {
        const [rung] = table.reduce((a, b) =>
          Math.abs(b[1] - n.n) < Math.abs(a[1] - n.n) ? b : a,
        );
        if (rung === o) return true;
      }
    for (const {things, min, max} of RANGES)
      if (names(things, key))
        // Past an end is that end; a minus sign is no amount past the low
        // end (-700 is no weight 1).
        if (
          (n.n > max && o === String(max)) ||
          (n.n < min && n.n >= 0 && o === String(min))
        )
          return true;
    // A radius at or below zero is square; at or past half, or 1000px, pill.
    const signed = Number(/^-?\d*\.?\d+/.exec(t)?.[0] ?? NaN);
    if (key === 'corners' && o === 'square' && signed <= 0) return true;
    if (
      key === 'corners' &&
      o === 'pill' &&
      ((n.unit === '%' && n.n >= 50) || n.n >= 1000)
    )
      return true;
  }
  // Rounding said with a negation (not round, unrounded, rounded-none).
  if (
    o === 'square' &&
    /round/.test(t) &&
    /(^|[\s-])(not|no|non|without|never|less)([\s-]|$)|^un|-none$/.test(t)
  )
    return true;
  // (4) A documented fallback; a step (`more`, `less`) on a dial with a scale.
  if (Object.hasOwn(DECLARED_VALUES, key) && DECLARED_VALUES[key].includes(o))
    return true;
  if (
    /^(more|less)$/.test(t) &&
    SCALED_DIALS.includes(typedKey) &&
    (key === typedKey || key.startsWith('--'))
  )
    return true;
  // A CSS font shorthand typed for a font family setting is its family:
  // what follows the size (`italic 700 16px/1.4 Georgia, serif`).
  // For the setting typed (the font dial, a family token) that is the
  // whole reading; for one longhand of a part's font it is the family's
  // part, beside the lines for the other longhands.
  if (/^font(-family)?$|^--font-family/.test(key)) {
    const family = /(?:^|\s)\d*\.?\d+(?:px|rem|em|pt|%)(?:\/\S+)?\s+(.+)$/.exec(
      t,
    )?.[1];
    const F = family ? valueTokens(family) : [];
    if (F.length && F.length === O.length && O.every((w, i) => w === F[i]))
      return key === typedKey
        ? true
        : Array.from({length: F.length}, (_, i) => T.length - F.length + i);
  }
  // (5) A typo, of a word or of a number's unit (16pxx is 16px).
  // The typed value is one word, dashes and all (`not-alowed` is one
  // keyword typed, not two words).
  if (/^[a-z][a-z-]*$/.test(t) && typoOf(t, o)) return true;
  const typedUnit = /^(\d*\.?\d+)([a-z]+)$/.exec(t);
  const offeredUnit = /^(\d*\.?\d+)([a-z]+)$/.exec(o);
  if (
    typedUnit &&
    offeredUnit &&
    typedUnit[1] === offeredUnit[1] &&
    // A unit is a short word: one edit, two letters swapped as one.
    typoDistance(typedUnit[2], offeredUnit[2], 1) <= 1
  )
    return true;
  // Several values of one kind for a setting that takes one: the first
  // (the one reading the repair that offers it uses, sameKindValues).
  const same = sameKindValues(t);
  if (same) {
    const first = valueTokens(same.items[0]);
    if (first.length === O.length && O.every((w, i) => sameValueToken(w, first[i])))
      return true;
  }
  // Part of the value: its tokens in the order typed, the others carried
  // by the refusal's other lines (`Inter, sans-serif` and `semibold` for
  // `Inter 600, sans-serif`).
  // (currentcolor stands for the color another line of the refusal sets:
  // the shape of a border in both modes, its color in one.)
  const part = O.filter(w => w !== 'currentcolor');
  if (part.length && part.length < T.length)
    for (const sameTokenMatch of [
      (a, b) => a === b,
      sameValueToken,
    ]) {
      /** @type {number[]} */
      const at = [];
      for (const w of part) {
        const from = at.length ? at[at.length - 1] + 1 : 0;
        const i = T.findIndex((x, k) => k >= from && sameTokenMatch(w, x));
        if (i < 0) break;
        at.push(i);
      }
      if (at.length === part.length) return at;
    }
  // One item of a list value, read through the one typo limit, offered as
  // its own line: the setting's dial takes that word alone (`blod tight`
  // for headings is the lines `bold` and `tight`).
  if (O.length === 1 && T.length > 1 && dialWords(key).has(O[0])) {
    const hits = T.flatMap((w, i) => (typoOf(w, O[0]) ? [i] : []));
    if (hits.length === 1) return hits;
  }
  // A family name the editor knows, typed with a typo, at the start of a
  // family with words after it (`georgia` for `Georiga Bold`): its tokens,
  // the words after carried by the refusal's other lines.
  if (/^font(-family)?$|^--font-family/.test(key) && TYPO_WORDS.has(o))
    for (let k = T.length - 1; k >= 1; k -= 1) {
      const head = T.slice(0, k).join(' ');
      const bare = x => x.replace(/[\s_-]+/g, '');
      if (typoNear(head, o) || typoNear(bare(head), bare(o)))
        return Array.from({length: k}, (_, j) => j);
    }
  // A documented reading of a run of its tokens (`extra bold` in `Inter
  // extra bold` is heavy).
  if (T.length > 1)
    for (let k = T.length - 1; k >= 2; k -= 1)
      for (let i = 0; i + k <= T.length; i += 1) {
        const run = T.slice(i, i + k).join(' ');
        if (
          [run, run.replace(/\s+/g, '-'), run.replace(/\s+/g, '')].some(r =>
            READINGS.get(r)?.has(o),
          )
        )
          return Array.from({length: k}, (_, j) => i + j);
      }
  // A documented reading of one token (`900` or `black` is heavy): every
  // token that reads as it is a candidate, and coversTyped gives the line
  // the one the other lines leave.
  /** @type {number[]} */
  const oneOf = [];
  if (T.length > 1)
    for (const [i, w] of T.entries()) {
      if (READINGS.get(w)?.has(o)) {
        oneOf.push(i);
        continue;
      }
      // A weight word typed with a typo after a family (`Georgia Blod`) is
      // that weight, as the font reader reads it.
      if (
        i > 0 &&
        /^font(-family)?$|^--font-family/.test(typedKey) &&
        !READINGS.has(w) &&
        Object.keys(WEIGHT_WORDS).some(
          x => typoNear(w, x) && (x === o || READINGS.get(x)?.has(o)),
        )
      ) {
        oneOf.push(i);
        continue;
      }
      if (numberOf(w) && numbersEqual(o, w)) {
        oneOf.push(i);
        continue;
      }
      const m = numberOf(w);
      if (m)
        for (const {things, table, domain} of NUMERIC_TABLES)
          if (names(things, key) && m.n >= domain[0] && m.n <= domain[1]) {
            const [rung] = table.reduce((a, b) =>
              Math.abs(b[1] - m.n) < Math.abs(a[1] - m.n) ? b : a,
            );
            if (rung === o) {
              oneOf.push(i);
              break;
            }
          }
    }
  if (oneOf.length === 1) return oneOf;
  if (oneOf.length > 1) return {oneOf};
  return false;
}

/** The opaque color of a see-through typed color, as colorProblem reports one, or null. */
function editorColorValueOpaque(value) {
  const read = readColor(String(value ?? '').trim());
  return read && read.alpha < 1 ? hexOfRgb(read.rgb) : null;
}

/**
 * Whether the lines of one refusal, taken together, carry the whole typed
 * value: each reads it whole, or the parts they carry cover every typed
 * token. A part alone (`all` for `all 200`, `bold` for `extra bold`) is not
 * offered. A line read whole that offers one of several typed values
 * (`padding-top 2px` for `2px 15px 3px`) carries the tokens it offers.
 * Astryx 0.7.17 coversTyped.
 * @param {Array<true | number[] | {oneOf: number[]} | false>} reads
 * @param {string} typed
 * @param {string} [thing] the setting typed (its numbers' reading)
 * @param {Array<string | undefined>} [offered] each line's value, beside its read
 */
export function coversEditorTyped(reads, typed, thing = '', offered = []) {
  const T = valueTokens(
    editorTypedReading(listWords(thing, typed), {
      thousands: thousandsSetting(thing),
    }),
  );
  // By token, counted: two lines may each carry one of two equal words
  // (`normal normal 16px serif`).
  /** @type {Map<string, number>} */
  const carried = new Map();
  const carry = i => carried.set(T[i], (carried.get(T[i]) ?? 0) + 1);
  /** @type {Map<string, number>} */
  const typedCount = new Map();
  for (const w of T) typedCount.set(w, (typedCount.get(w) ?? 0) + 1);
  for (const r of reads) if (Array.isArray(r)) r.forEach(carry);
  for (const [i, r] of reads.entries())
    if (r === true && offered[i] != null)
      for (const w of valueTokens(
        String(offered[i]).replace(/^(["'])(.*)\1$/, '$2'),
      ))
        if ((carried.get(w) ?? 0) < (typedCount.get(w) ?? 0))
          carried.set(w, (carried.get(w) ?? 0) + 1);
  // A line whose one token may be any of several takes one the others
  // left.
  for (const r of reads)
    if (r && typeof r === 'object' && !Array.isArray(r)) {
      const left = r.oneOf.find(
        i => (carried.get(T[i]) ?? 0) < (typedCount.get(T[i]) ?? 0),
      );
      carry(left ?? r.oneOf[0]);
    }
  return [...typedCount].every(([w, n]) => (carried.get(w) ?? 0) >= n);
}

/**
 * Whether a repair value is allowed to stand for what was typed, as the
 * reference CLI's repair vetting decides it for one offered line
 * (Astryx 0.7.17: `readsTyped(line) === true`, or a partial reading the
 * coverage check carries whole). It deliberately does not make arbitrary
 * comma-separated text acceptable: `red` is only part of `red,
 * linear-gradient(red, blue)` and is never offered for it.
 */
export function editorRepairReads({offered, typed, thing = '', mode = undefined}) {
  const line = {offered, typed, thing, typedThing: thing, mode: mode ?? ''};
  const read = readsEditorTyped(line);
  if (read === true) return true;
  if (read && typeof read === 'object') {
    return coversEditorTyped([read], typed, thing, [offered]);
  }
  return false;
}

/**
 * Coverage of a repair spread over lines. The typed input's lines read as
 * one value, as CSS and the reference CLI read white space; the repair
 * covers it when every offered piece reads it and the pieces together
 * carry every typed token, so no piece of what was typed is silently
 * dropped. This is the bounded form of coversTyped used by repair vetting.
 */
export function coversEditorRepairTyped(offered, typed, thing = '') {
  const pieces = (Array.isArray(offered) ? offered : [offered]).map(piece => String(piece ?? ''));
  const flat = String(typed ?? '').split(/\r?\n/).map(line => line.trim()).filter(Boolean).join(' ').trim();
  if (!flat || pieces.some(piece => !piece.trim())) return false;
  const reads = pieces.map(piece =>
    readsEditorTyped({offered: piece, typed: flat, thing, typedThing: thing}));
  if (reads.some(read => read === false)) return false;
  return coversEditorTyped(reads, flat, thing, pieces);
}

/**
 * The keywords a property's grammar takes, through the types it names.
 * Astryx 0.7.17 keywordsOf (api/theme-edit/_css.mjs).
 */
function editorKeywordsOf(prop) {
  const support = cssTreeSupport();
  const syntax = cssPropertyGrammar(prop);
  if (!support || !syntax) return [];
  const seen = new Set();
  /** @type {Set<string>} */
  const words = new Set();
  const walk = node => {
    if (!node) return;
    support.definitionSyntax.walk(node, n => {
      if (n.type === 'Keyword') {
        if (!n.name.startsWith('-')) words.add(n.name);
      } else if (n.type === 'Type' && !seen.has(n.name)) {
        seen.add(n.name);
        walk(support.lexer.types[n.name]?.syntax);
      } else if (n.type === 'Property' && !seen.has(`'${n.name}'`)) {
        // A shorthand's longhands (<'text-decoration-line'>) hold its words.
        seen.add(`'${n.name}'`);
        walk(support.lexer.properties[n.name]?.syntax);
      }
    });
  };
  walk(syntax);
  return [...words];
}

/** Whether a phrase negates a word (Astryx 0.7.17 negates). */
const editorNegates = x =>
  /(^|[\s-])(not|no|non|without|never|less)([\s-]|$)|anything but|^un(round|bold|rais|outlin|cap)|-none$/i.test(
    String(x).trim(),
  );

/**
 * The nearest spellings among `list`, within the editor's one typo limit,
 * nearest by edit distance first; a negating phrase is near nothing, and a
 * long pasted input is near nothing. Astryx 0.7.17 nearest.
 */
function editorNearest(x, list, n = 3) {
  if (
    editorNegates(x) &&
    ![...list].some(c => /^(no|not)-/.test(c) && typoNear(x, c))
  )
    return [];
  if (x.length > 64) return [];
  const limit = typoLimit(x);
  const typed = x.toLowerCase();
  return [...list]
    .filter(c => c.length > 2)
    .map(c => [c, typoDistance(typed, c.toLowerCase(), limit)])
    .filter(([, d]) => d <= limit)
    .sort((a, b) => a[1] - b[1])
    .slice(0, n)
    .map(([c]) => c);
}

/** What a value isSafeValue refuses holds, for the refusal's words (Astryx 0.7.17 UNSAFE_VALUE). */
const UNSAFE_VALUE_TEXT =
  'it has a ; { } < > or a newline, a comment, !important, an unclosed bracket or quote, or an old browser hack (\\9, \\0) at its end';

/**
 * Whether a value can sit in a CSS declaration as it is: no `<>`, control
 * character, comment or `!important` anywhere; outside a quoted string or
 * a `url(data:…)`, no `;{}`; brackets and quotes closed; no old browser
 * hack's escape at its end. Astryx 0.7.17 isSafeValue
 * (api/theme-edit/_color.mjs), verbatim.
 */
export function editorIsSafeValue(v) {
  if (/\\[09]\s*$/.test(v)) return false;
  if (
    // eslint-disable-next-line no-control-regex -- CSS editor input cannot contain these controls.
    /<\/|[\u0000-\u0008\u000a-\u001f\u007f]|\/\*|!important|(^|\s)#(\s|$)/i.test(v)
  )
    return false;
  const outside = String(v)
    .replace(/\\(?:[0-9a-fA-F]{1,6}[ \t]?|[^\n\r\f0-9a-fA-F])/g, 'x')
    .replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""')
    .replace(/url\(data:[^\s"'()\\]*\)/gi, 'url()');
  if (/[;{}\\<>]/.test(outside)) return false;
  let depth = 0;
  for (const c of outside.replace(/""/g, '')) {
    if (c === '"' || c === "'") return false;
    if (c === '(') depth++;
    if (c === ')' && --depth < 0) return false;
  }
  return depth === 0;
}

/**
 * A value as it reads once what an input method or a stylesheet adds is
 * taken off: full-width digits, letters and signs as their plain forms,
 * and CSS comments. Astryx 0.7.17 typedPlain.
 */
function typedPlainOracle(v) {
  return String(v)
    .normalize('NFKC')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * A value pasted as a CSS declaration (`color: #e11d48;`): its property
 * and value, with the `;` and `!important` gone. Null when the value is
 * not a declaration. Astryx 0.7.17 pastedDeclaration.
 */
export function pastedDeclarationOracle(v) {
  const plain = typedPlainOracle(v);
  const m = /^(--[a-z0-9-]+|[a-z][a-z-]*)\s*:\s*(?!\/\/)(.*)$/i.exec(plain);
  if (!m || /^(?:https?|data|file|blob)$/i.test(m[1])) return null;
  const value = m[2]
    .replace(/;+\s*$/, '')
    .replace(/\s*!\s*important\s*$/i, '')
    .replace(/;+\s*$/, '')
    .trim();
  return {property: m[1].toLowerCase(), value};
}

/**
 * The values a value may have meant, when what is wrong is how it was
 * typed: plain (full-width characters, comments and a trailing `;` gone,
 * quotes around a whole non-font value dropped), a var() fallback as the
 * value, and a comma rgb()/hsl() in the syntax CSS reads. Only values that
 * differ from the one typed. Astryx 0.7.17 valueMeant; the font-list
 * candidate generation is bounded away here because the font arms of the
 * editor read those through fontListMeant instead.
 */
/**
 * A value with the debris of a bad copy taken off: a leading `=` or `:`, a
 * trailing comma, and a quote or a closing bracket left over at either end.
 * Astryx 0.7.17 withoutDebris (api/theme-edit/_normal.mjs).
 */
function editorWithoutDebris(v) {
  let s = v.replace(/^\s*[=:]\s*/, '').replace(/\s*,+\s*$/, '');
  const scan = text => {
    const quotes = {'"': 0, "'": 0};
    let open = 0;
    let close = 0;
    let quoted = null;
    for (let index = 0; index < text.length; index++) {
      const character = text[index];
      if (character === '\\') {
        index++;
        continue;
      }
      if (quoted) {
        if (character === quoted) {
          quoted = null;
          quotes[character]++;
        }
        continue;
      }
      if (character === '"' || character === "'") {
        quoted = character;
        quotes[character]++;
      } else if (character === '(') open++;
      else if (character === ')') close++;
    }
    return {quotes, open, close};
  };
  for (const mark of ['"', "'"]) {
    if (scan(s).quotes[mark] % 2 === 1) {
      if (s.endsWith(mark) && !s.endsWith(`\\${mark}`)) s = s.slice(0, -1);
      else if (s.startsWith(mark)) s = s.slice(1);
    }
  }
  const {open, close} = scan(s);
  if (close > open && s.endsWith(')')) s = s.slice(0, -1);
  return s === v.trim() ? v : s.trim();
}

/** A font stack's pieces, split on the commas outside quotes; null when a quote is left open. Astryx 0.7.17 familyPieces. */
function editorFamilyPieces(v) {
  const out = [];
  let cur = '';
  let quoted = false;
  let q = null;
  let closed = false;
  for (const c of String(v)) {
    if (q) {
      if (c === q) {
        q = null;
        closed = true;
      } else cur += c;
      continue;
    }
    if (c === '"' || c === "'") {
      if (cur.trim() || closed) return null;
      q = c;
      quoted = true;
      continue;
    }
    if (closed && c !== ',' && c.trim()) return null;
    if (c === ',') {
      out.push({name: cur.trim(), quoted});
      cur = '';
      quoted = false;
      closed = false;
      continue;
    }
    cur += c;
  }
  if (q) return null;
  out.push({name: cur.trim(), quoted});
  return out;
}

/** The families a typed font stack names. Astryx 0.7.17 familiesOf. */
function editorFamiliesOf(v) {
  let s = String(v).trim().replace(/,+\s*$/, '');
  const wrapped = /^(["'])([\s\S]*)\1$/.exec(s);
  if (wrapped && wrapped[2].includes(wrapped[1])) s = wrapped[2].trim().replace(/,+\s*$/, '');
  const pieces = editorFamilyPieces(s);
  if (!pieces) return null;
  return pieces.map(f => f.name).filter(Boolean);
}

/** Invisible and other spaces in a family name as one space. Astryx 0.7.17 familySpaces. */
const editorFamilySpaces = v => v
  .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '')
  .replace(/[\s\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]+/g, ' ');

/** A font family name as CSS reads it. Astryx 0.7.17 cssFamily. */
function editorCssFamily(name, spaced = false) {
  name = editorFamilySpaces(name);
  const words = name.trim().split(/\s+/);
  const ident = w => /^-?(?:[A-Za-z_]|[\u0080-\uffff])(?:[\w-]|[\u0080-\uffff])*$/.test(w) && !w.startsWith('--');
  if (words.every(ident)) return name.trim();
  if (words.length > 1 && !spaced && !/["\\]/.test(name)) return name.trim();
  return `"${name.trim().replace(/["\\]/g, '\\$&')}"`;
}

const CSS_GENERIC_FAMILIES = new Set([
  'serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'math', 'emoji', 'fangsong',
  'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded',
]);

/** A font family list with its missing commas put back, read with css-tree. Astryx 0.7.17 familyListMeant. */
function editorFamilyListMeant(value) {
  const support = cssTreeSupport();
  if (!support) return null;
  let ast;
  try {
    ast = support.tree.parse(value, {context: 'value'});
  } catch {
    return null;
  }
  const entries = [[]];
  let ok = true;
  ast.children.forEach(node => {
    if (node.type === 'Operator' && node.value === ',') entries.push([]);
    else if (node.type === 'String' || node.type === 'Identifier') {
      entries[entries.length - 1].push({type: node.type, value: node.type === 'String' ? node.value : node.name});
    } else ok = false;
  });
  if (!ok) return null;
  const families = [];
  let changed = false;
  for (const entry of entries) {
    if (!entry.length) return null;
    if (entry.length === 1 || entry.every(x => x.type === 'Identifier' && !CSS_GENERIC_FAMILIES.has(x.value.toLowerCase()))) {
      families.push(entry.length === 1 && entry[0].type === 'String'
        ? JSON.stringify(entry[0].value)
        : entry.map(x => x.value).join(' '));
      continue;
    }
    changed = true;
    let words = [];
    const flush = () => {
      if (words.length) families.push(words.join(' '));
      words = [];
    };
    for (const x of entry) {
      if (x.type === 'String') {
        flush();
        families.push(JSON.stringify(x.value));
      } else if (CSS_GENERIC_FAMILIES.has(x.value.toLowerCase())) {
        flush();
        families.push(x.value);
      } else words.push(x.value);
    }
    flush();
  }
  if (!changed || families.some(f => f.includes('\\'))) return null;
  return families.join(', ');
}

/** A pasted `font-family: …` declaration's family list; null when the value is no such declaration. */
function editorPastedFamilies(v) {
  const declaration = pastedDeclarationOracle(v);
  if (!declaration || declaration.property !== 'font-family') return null;
  return declaration.value;
}

const NUMBERISH = /^[+-]?(\d+\.?\d*|\.\d+)(px|rem|em|pt|%)?$/i;

/**
 * The values a value may have meant, when what is wrong is how it was
 * typed. Astryx 0.7.17 valueMeant (api/theme-edit/_check.mjs).
 */
export function editorValueMeant(type, value) {
  const fontish = type === 'font' || type === 'font-family';
  const declared = fontish ? null : pastedDeclarationOracle(value)?.value;
  let p = withoutCopyDebris(fontish ? editorPastedFamilies(value) || value : declared || typedPlainOracle(value));
  p = editorWithoutDebris(p).trim();
  const q = /^(["'])(.*)\1$/.exec(p);
  if (q && type !== 'font') p = q[2].trim();
  const out = [p];
  const fb = /^var\(\s*--[a-z0-9-]+\s*,\s*(.+)\)$/i.exec(p);
  if (fb) out.push(fb[1].trim());
  if (fontish) {
    const families = editorFamiliesOf(p);
    if (families?.length && !families.some(f => NUMBERISH.test(f))) {
      out.push(families.map(f => editorCssFamily(f, true)).join(', '));
    }
    const listed = editorFamilyListMeant(p);
    if (listed && !families?.length) out.push(listed);
  }
  if (type === 'color') {
    const asRead = colorAsCssReads(p);
    if (asRead) out.push(asRead);
  }
  return [...new Set(out)].filter(x => x && x !== String(value).trim());
}

/**
 * A math function with the spaces CSS needs around `+` and `-` put back
 * (`calc(1rem+2px)` is `calc(1rem + 2px)`); the value as it is otherwise.
 * Astryx 0.7.17 mathSpaced, verbatim.
 */
function mathSpacedOracle(v) {
  if (!/^(?:calc|min|max|clamp)\(/i.test(v) || /\bvar\(/i.test(v)) return v;
  return v.replace(/(\d(?<![\d.]e)|[%a-z)])([+-])(?=[\d.(])/gi, '$1 $2 ');
}

/** The size units a typo is read against (Astryx 0.7.17 SIZE_UNITS). */
const SIZE_UNITS_ORACLE = ['px', 'rem', 'em', '%', 'vh', 'vw', 'ch'];

/**
 * The size meant by a value one slip away from one: a space inside
 * (`16 px`), a decimal comma (`1,5rem`), a doubled or mistyped unit
 * (`16pxx`), a dot with no digit after it (`1.px`); null when none reads.
 * Astryx 0.7.17 sizeMeant, verbatim.
 */
function sizeMeantOracle(v, ok) {
  const t = String(v).trim();
  const n = typedPlainOracle(t);
  const tries = [
    n,
    n.replace(/(\d)\.(?=[a-z%]|$)/gi, '$1'),
    t.replace(/(\d)\.(?=[a-z%]|$)/gi, '$1'),
    t.replace(/(\d)\s+(?=[a-z%])/gi, '$1'),
    commaNumbers(t).replace(/(\d)\s+(?=[a-z%])/gi, '$1'),
    mathSpacedOracle(t),
  ];
  const m = /^([+-]?\d*\.?\d+)\s*([a-z%]+)$/i.exec(commaNumbers(t));
  if (m) {
    const unit = [...SIZE_UNITS_ORACLE]
      .sort((a, b) => b.length - a.length)
      .find(u => m[2].toLowerCase().startsWith(u));
    if (unit) tries.push(`${m[1]}${unit}`);
  }
  return tries.find(x => x !== t && ok(x)) ?? null;
}

/**
 * The number meant by a value one slip away from one: a unit on a number
 * (`700px`), a decimal comma (`1,5`), letter O for zero (`7OO`), a weight
 * past the range (`1001` is 1000), a math function with no spaces around
 * `+` or `-`; null when none reads. Astryx 0.7.17 numberMeant, verbatim.
 */
function numberMeantOracle(v, name, ok) {
  const t = String(v).trim();
  const plain = typedPlainOracle(t).replace(/(\d)\.$/, '$1');
  const comma = commaNumbers(plain, thousandsSetting(name));
  const tries = [
    /^[\doO.]+$/.test(plain) && /\d/.test(plain)
      ? plain.replace(/[oO]/g, '0')
      : plain,
    comma.replace(/^([+-]?\d*\.?\d+)\s*[a-z]+$/i, '$1'),
    comma,
    mathSpacedOracle(t),
  ];
  if (/weight/.test(name)) {
    const n = Number(tries[1]);
    if (Number.isFinite(n)) tries.push(String(Math.min(1000, Math.max(1, n))));
  }
  return tries.find(x => x !== t && ok(x)) ?? null;
}

/** Keywords a browser no longer applies, with the keyword that does what they meant (Astryx 0.7.17 OBSOLETE_KEYWORDS). */
const OBSOLETE_KEYWORDS_ORACLE = {
  cursor: {hand: 'pointer'},
};

/**
 * A value that works, for the suggestion: the candidates Astryx 0.7.17's
 * `near` generates, in its order — a documented property word, bare
 * numbers in px (each token of a list too), units joined to their numbers,
 * a comma-slash pair, a decimal comma, the first of several values of one
 * kind (never when the grammar pairs them with a slash), the keyword
 * nearest the one typed, then layer trimming — each offered only when the
 * property takes it and the repair vetting reads it back as what was
 * typed. A reset the input did not hold (0, none, 1, auto, normal …) is
 * never offered: following it would undo what was asked. Where the oracle
 * offers only the first candidate its `takes` accepts, this port keeps
 * looking past one the vetting vetoes, so a later candidate the vetting
 * does accept is still offered.
 */
function likelyValue(property, candidate, matches) {
  const v = candidate;
  const typed = v.toLowerCase();
  // The same value as it was meant to be typed (a font name quoted, quotes
  // around a whole value gone), when the property takes that: the one
  // repair, offered only when the vetting reads it back.
  const meant = editorValueMeant(property === 'font-family' ? 'font' : 'other', v).find(c => matches(c));
  if (meant) return editorRepairReads({offered: meant, typed: v, thing: property}) ? meant : null;
  // A suggestion is offered only when the property takes it, and never a
  // reset the input did not hold (0, none, 1, auto, normal): following it
  // would undo what was asked. A reset typed with a typo (`nnone`,
  // `normall`) is that reset, corrected.
  const RESETS =
    /^(0|0px|none|1|auto|normal|initial|unset|inherit|revert|transparent)$/i;
  const typedAs = x => x === typed || typoOf(typed, x);
  const takes = x =>
    x != null &&
    matches(x) &&
    !(RESETS.test(String(x).trim()) && !typedAs(String(x).trim().toLowerCase()));
  // A lone length on a shorthand where it is only a position (background,
  // mask) wipes the rest: no px is guessed there.
  const pxFits = !/^(background|mask)$/i.test(property);
  /** @type {Array<string | null>} */
  const tries = [];
  // Words with a documented reading on a property; a weight word is its
  // number; text in content is that text, quoted.
  const weightWord = typed.replace(/[\s-]+/g, '');
  const weight = HEADING_WEIGHTS[weightWord] ?? WEIGHT_WORDS[weightWord];
  const mapped =
    PROPERTY_WORDS[property]?.[typed.replace(/\s+/g, '-')] ??
    (property === 'font-weight' && weight ? weight : null) ??
    (property === 'content' && !/^["']|["']$/.test(v) ? JSON.stringify(v) : null) ??
    null;
  if (mapped != null && matches(mapped)) tries.push(mapped);
  // A bare number on a length property means px (`padding 4` → `4px`, each
  // number in a list too), when the property takes that. A unit split off
  // by a space (`4 px`) joins its number first.
  const joined = unitsJoined(v);
  const withPx = /\d/.test(joined)
    ? joined.replace(
        /(^|[\s/(,])([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(?=$|[\s/),])/gi,
        (_, pre, num) =>
          Number(num) === 0 ? `${pre}${num}` : `${pre}${num}px`,
      )
    : null;
  if (pxFits && withPx != null && withPx !== v) tries.push(withPx);
  if (joined !== v) tries.push(joined);
  // Debris the copy brought along (`width: 4px;` pastes its semicolon).
  const stripped = v.replace(/[;,]+$/, '').trim();
  if (stripped !== v) tries.push(stripped);
  const dotted = v.replace(/(\d)\.(?=[a-z%]|$)/g, '$1');
  if (dotted !== v) tries.push(dotted);
  // A comma between two whole numbers of 1 or more that the grammar pairs
  // with a slash separates them (`aspect-ratio 16,9` is 16 / 9), unless it
  // reads as a decimal comma: written tight after a 1 (`1,5`) or after one
  // digit with two or more after it (`1,78`), where the property takes
  // that decimal.
  {
    const pair = /^\s*([1-9]\d*)(\s*),(\s*)([1-9]\d*)\s*$/.exec(v);
    if (pair) {
      const [, a, before, after, b] = pair;
      const decimal =
        !before &&
        !after &&
        (a === '1' || (a.length === 1 && b.length >= 2)) &&
        matches(`${a}.${b}`);
      if (!decimal) tries.push(`${a} / ${b}`);
    }
  }
  // A comma between digits is a decimal point (1,5rem is 1.5rem), never a
  // split into layers; a unit split off by a space joins it there too.
  {
    const decimal = unitsJoined(commaNumbers(v, thousandsSetting(property)));
    if (decimal !== v) tries.push(decimal);
  }
  // Several values of one kind on a property that takes one
  // (padding-top with four lengths): the first as typed, with px only
  // when the property takes no bare number. A property whose grammar pairs
  // them with a slash (`aspect-ratio 16 9`) takes the pair, never its
  // first half.
  {
    const all = splitTop(v.trim(), ' ');
    const slashed = all.join(' / ');
    const slashPairFirstTwo = all.length > 1 && matches(all.slice(0, 2).join(' / '));
    if (all.length === 2 && matches(slashed)) {
      tries.push(slashed);
    } else if (!slashPairFirstTwo) {
      const same = sameKindValues(v);
      if (same) {
        const first = same.items[0];
        tries.push(first);
        if (same.kind === '' && pxFits) tries.push(`${first}px`);
      }
    }
  }
  // Only keywords the property takes on their own are offered; the same
  // word without its dashes or a trailing -ed/-s comes first (no-wrap is
  // nowrap, underlined is underline), then the nearest in spelling.
  {
    const own = editorKeywordsOf(property).filter(k => matches(k));
    const bare = w => w.replace(/[-\s]/g, '');
    const near = /^[a-z-]+$/i.test(v)
      ? (own.find(k => bare(k) === bare(typed)) ??
        own.find(k => typed.replace(/(ed|d|s)$/, '') === k) ??
        editorNearest(typed, own)[0] ??
        null)
      : null;
    if (near) tries.push(near);
  }
  // Layers typed with one too many or an empty one (`url(a.png), red,
  // blue`, `red,,blue`): the layers before the last, else one of them,
  // when the property takes it.
  {
    const layers = splitTop(v.trim(), ',')
      .map(x => x.trim())
      .filter(Boolean);
    if (layers.length >= 2 || /,\s*,/.test(v)) {
      tries.push(
        layers.join(', '),
        layers.slice(0, -1).join(', '),
        ...layers,
      );
    }
  }
  // A unit typed with one letter too many (`16pxx`) is that unit.
  const dimension = /^([+-]?\d+(?:[.,]\d+)?|[+-]?\.\d+)\s*([a-z%]+)$/.exec(v);
  if (dimension) {
    const [, magnitude, typedUnit] = dimension;
    const unit = commonSizeUnits.find(unit => typedUnit.startsWith(unit) && typedUnit.length === unit.length + 1);
    if (unit) tries.push(magnitude.replace(',', '.') + unit);
  }
  // The oracle's order, with its gates: the mapped word is checked against
  // the grammar alone (never the reset gate — opacity's solid is 1); every
  // later candidate must also be no reset the input did not hold, and each
  // is offered only when the repair vetting reads it back as what was typed.
  return tries.find(value => value != null && value !== v &&
    (value === mapped ? matches(value) : takes(value)) &&
    editorRepairReads({offered: value, typed: v, thing: property}));
}

/**
 * The grammar rule a property is checked against, or null when the bounded
 * property table does not cover it: `[what it takes, matcher]`. Exported
 * for the component-block value judge, which needs to tell "accepted" from
 * "not checked" (Astryx 0.7.17 matchValue's bounded counterpart).
 * @param {string} property the kebab-case property name
 */
export function editorPropertyRule(property) {
  const bounded = Object.hasOwn(rules, property) ? rules[property] : null;
  const grammar = cssPropertyGrammar(property);
  if (!grammar) return bounded;
  const expected = cssGrammarText(grammar) ?? bounded?.[0];
  // Astryx keeps grammar matching and the numeric-range verdict separate:
  // matchValue tries var() stand-ins, while belowRange reads the written
  // value itself. Checking each substituted stand-in for its range would
  // refuse calc(var(--x) * -1ms), which the fixed editor's grammar pass
  // accepts (the separate unresolved-var/fallback checks still apply).
  const matches = candidate =>
    cssTreeValueMatches(property, candidate, {range: false}) &&
    !cssTreeBelowRange(property, candidate);
  // When the full lexer is available it is the authority for a real CSS
  // property. The handwritten matcher remains only as the no-css-tree
  // fallback and for editor-invented reader properties.
  return [expected, matches];
}

// The line-height tokens Core's stylesheet multiplies by a text size, with
// Core 0.7.17's own value of each (its tokenDefaults).
const multipliedLeadingDefaults = {
  '--text-body-leading': '1.4286',
  '--text-code-leading': '1.4286',
  '--text-supporting-leading': '1.6667',
  '--text-heading-2-leading': '1.4',
};

/** The special refusal of a token Core multiplies by a text size (Astryx 0.7.17). */
function multipliedLineHeightProblem(thing, value) {
  const text = value.trim();
  if (/^var\(\s*--[\w-]+\s*\)$/i.test(text)) return null;
  const read = numeric.exec(text);
  if (read && !read[2]) return null;
  if (!read && deferred.test(text)) {
    const math = analyzeEditorMath(text.toLowerCase());
    if (math.samples?.some(sample => plainNumber(sample) != null)) return null;
  }
  const unitless = read?.[2]?.toLowerCase() === 'em'
    ? String(Number(read[1]))
    : read?.[2] === '%'
      ? String(Number(read[1]) / 100)
      : null;
  const coreDefault = multipliedLeadingDefaults[thing] ?? '1.4286';
  return `${thing} takes a number with no unit: Core multiplies it by a text size inside calc() (field heights, dialog headers, code blocks), where "${value}" is invalid. ${unitless == null ? `Core's own value is ${coreDefault}.` : `${unitless} is the same line height as a number.`}`;
}

/**
 * The size tokens whose readers take no percentage, with the strict
 * reader properties the oracle's refusal names (its first three, in the
 * part-data order the fixed CLI prints them) and whether one reader or
 * several read the token. Captured oracle output: Astryx 0.7.17
 * checkTypedValue's percentage arm on propsReading's strict readers,
 * probed through `theme editor set` (a token no probe has proved strict
 * for stays unlisted, so no valid theme is refused on a guess).
 */
const STRICT_PERCENTAGE_READERS = {
  '--spacing-0-5': {
    readers: ['border-inline-start-width'],
    single: true,
  },
  '--border-width': {
    readers: ['border-inline-start-width', 'border-top-width', 'border-inline-end-width'],
    single: false,
  },
  '--focus-outline-width': {
    readers: ['outline-width', 'outline-offset'],
    single: false,
  },
  '--focus-outline-offset': {
    readers: ['outline-offset'],
    single: true,
  },
};

/**
 * The refusal for a percentage in a size token whose strict readers take
 * none, or null. Astryx 0.7.17 checkTypedValue: a percentage reaches
 * every property that reads the token; one that takes none drops it. The
 * test is textual (a `%` anywhere outside a var()), calc() included.
 */
function strictPercentageProblem(thing, value) {
  const strict = STRICT_PERCENTAGE_READERS[thing];
  if (!strict) return null;
  if (!/%/.test(value.replace(/var\([^)]*\)/g, ''))) return null;
  const list = strict.readers.join(', ');
  return `${thing} is a length with no percentage (${list} read${strict.single ? 's' : ''} it, and take${strict.single ? 's' : ''} none); "${value}" is not one.`;
}

/**
 * The first problem a token setting's value or a property override's value
 * has, as Astryx 0.7.17 reads one: its exact wording, in its exact order,
 * with the repair it would offer when the repair vetting keeps it.
 *
 * Oracle order, both paths: font-list arms, a self-reading token, a
 * placeholder, an unsafe value, a CSS-wide keyword on a token. Token path
 * then: calc() unit algebra for sizes, inner var() fallbacks, a whole
 * var() reference's kind and fallback, an inner design token of the wrong
 * kind, then the type verdict. Property path then: a design token of a
 * kind the property does not take, the var()-fallback grammar arm, an
 * obsolete keyword, then the grammar verdict with the repair cascade.
 */
export function editorValueProblem(source, thing, value, {variableKinds, tokenTypes, normalizeInput = true} = {}) {
  if (normalizeInput) value = normalizeEditorCssValue(value);
  const property = source === 'token'
    ? tokenProperty(thing)
    : thing.replace(/[A-Z]/g, character => `-${character.toLowerCase()}`);
  // Astryx 0.7.17 checkOne: a name cssProperties() does not list is no
  // property a theme may set on a part — a vendor-prefixed one included,
  // however standard the unprefixed form is. The fixed editor refuses the
  // setting itself, before any reading of its value. (The authored-source
  // path, read with normalizeInput off, is CSS a theme writes as CSS: a
  // vendor-prefixed declaration there is the theme's own business.)
  if (
    source === 'property' &&
    normalizeInput &&
    !property.startsWith('--') &&
    !editorCssProperties().has(property)
  ) {
    return `"${thing}" is not a dial, a token, or a CSS property.`;
  }
  const rule = editorPropertyRule(property)
    // A CSS property css-tree has no grammar for is still read for what is
    // wrong around its value; its value is not checked.
    ?? (source === 'property' && editorCssProperties().has(property) ? [null, () => true] : null);
  if (!rule) return null;
  const candidate = value.replace(/\/\*[\s\S]*?\*\//g, ' ').trim().toLowerCase();
  const [expected, matches] = rule;
  const type = source === 'token' ? editorTokenType(thing) : null;
  const trimmed = String(value).trim();
  const repair = (offered, typed = trimmed, readThing = thing) =>
    editorRepairReads({offered, typed, thing: readThing}) ? ` Use ${JSON.stringify(offered)}.` : '';

  // A value labeled with another CSS property's name (`margin: 8px` on
  // padding) is that property's value, never this one's: nothing is set
  // from it (Astryx 0.7.17 checkSetting, before any reading of the value).
  // (These readings are the `set` path's, where the value is typed input;
  // an authored value, read with normalizeInput off, is not read for them.)
  if (normalizeInput && source === 'property' && !/content/.test(property)) {
    const label = editorValueLabel(value);
    if (label && label.word !== property && !editorOwnLabel(property, label.word) &&
        editorCssProperties().has(label.word) && label.rest.trim()) {
      return `"${value}" is labeled ${label.word}, another property than ${thing}; nothing is set from it.`;
    }
    // The property's own name before its value (`width: auto`) is a
    // declaration pasted from a stylesheet: what is wrong with the value
    // after it is what is said. (The fixed `set` saves the value it reads;
    // a stored setting holds the text as written, so a value that is right
    // after its label is still refused here, with that value offered.)
    if (label && editorOwnLabel(property, label.word) && label.rest.trim() && !/^(?:https?|data|file|blob)$/i.test(label.word)) {
      const rest = editorValueProblem(source, thing, label.rest, {variableKinds, tokenTypes, normalizeInput: false});
      if (rest) return rest;
    }
  }
  // A Google Fonts family spec (`Inter:wght@400;600`) names the family
  // before the colon; a weight is set apart.
  if (normalizeInput && property === 'font-family') {
    const label = editorValueLabel(value);
    if (label && !editorOwnLabel(source === 'token' ? thing : property, label.word) && !editorCssProperties().has(label.word) &&
        /^(ital,)?wght@|^ital@/i.test(label.rest)) {
      const family = String(value).split(':')[0].replace(/\+/g, ' ').trim();
      return `"${value}" is a Google Fonts family spec; ${thing} takes the family (${family}). A weight is set with font-weight or a --font-weight-* token.${repair(family)}`;
    }
  }
  // "more"/"less" step a dial; a token takes a value of its kind.
  if (normalizeInput && source === 'token' && type && (trimmed === 'more' || trimmed === 'less')) {
    return `"more"/"less" work only on dials (${[...EDITOR_DIALS].join(', ')}). Give ${thing} a ${type} value.`;
  }

  // A font list's own arms run first, as the oracle's checkTypedValue runs
  // fontListMeant and the file/link checks before the safety reading — but
  // only for a value that is safe CSS at all: a saved row holding a
  // delimiter (`font-family: Inter, sans-serif;`) is the unsafe-value
  // verdict's, as upstream's stored-settings check refuses it before any
  // kind reading.
  if (property === 'font-family' && !/\b(?:var|env)\(/i.test(candidate) && editorIsSafeValue(trimmed)) {
    const fixed = fontListMeant(value);
    if (fixed) return `"${value}" names a family that exists nowhere: ${fixed.why}.${repair(fixed.value)}`;
    const file = source === 'token' ? fontFileReason(value) : null;
    if (file) return file;
    // A font dial word that names no family (mono, system, rounded): a
    // part's font-family takes the stack it stands for, never the word.
    const word = trimmed.toLowerCase();
    if (normalizeInput && source === 'property' && Object.hasOwn(FONT_DIAL_WORD_STACKS, word)) {
      const stack = FONT_DIAL_WORD_STACKS[word];
      return `"${trimmed}" is a font dial word, not a family: no font is named that. font-family takes the families it stands for (${stack}).${repair(stack)}`;
    }
  }

  // A placeholder angle-bracket word is not a value at all (the oracle's
  // checkSetting refusal for `<color>` and its like).
  const placeholder = /<[a-z][\w -]*>/i.exec(trimmed);
  if (placeholder) {
    return `"${trimmed}" is a placeholder: put a real value in place of ${placeholder[0]}.`;
  }

  // An unsafe value is refused before any grammar or kind reading, in the
  // oracle's words; a token that holds !important gets the theme rule too.
  // An authored property value is read as the fixed propertyValueProblem
  // reads it, by its grammar alone.
  if (!editorIsSafeValue(trimmed) && (normalizeInput || source === 'token')) {
    const important = source === 'token' && /!\s*important/i.test(trimmed)
      ? ' !important is not used: the theme places its own rules.'
      : '';
    let fixed = null;
    if (source === 'token' && type && type !== 'other') {
      const offered = editorValueMeant(type, trimmed).find(c => editorTokenHolds(thing, c, {tokenTypes, variableKinds})) ??
        editorKindExampleOf(type, thing);
      fixed = offered != null && editorRepairReads({offered, typed: trimmed, thing}) ? offered : null;
    } else {
      const stripped = withoutCopyDebris(trimmed);
      if (stripped !== trimmed && editorIsSafeValue(stripped) && editorRepairReads({offered: stripped, typed: trimmed, thing})) {
        if (matches(stripped.toLowerCase()) || deferred.test(stripped.toLowerCase())) fixed = stripped;
        else {
          // The vetting follows the line offered to its own repair.
          const next = likelyValue(property, stripped, matches);
          if (next && editorRepairReads({offered: next, typed: trimmed, thing})) fixed = next;
        }
      }
    }
    return `"${trimmed}" cannot be a CSS value: ${UNSAFE_VALUE_TEXT}.${important}` +
      (fixed ? ` Use ${JSON.stringify(fixed)}.` : '');
  }

  // A CSS-wide keyword is not a token value; on a property it keeps its
  // meaning, so only the token path refuses it.
  if (source === 'token') {
    const keyword = trimmed.split(',').map(part => part.trim().toLowerCase())
      .find(part => cssWide.test(part));
    if (keyword && type) {
      return `"${keyword}" is a CSS keyword, not a value: on ${thing} it leaves the token empty, so what reads it drops its style. Give a ${type} value.`;
    }
  }
  // On a part property a CSS-wide keyword keeps its meaning where the
  // grammar takes it (css-tree's property match does); a grammar without
  // legacy alternatives (filter's) is matched as written, and takes none.
  if (cssWide.test(candidate) && (source === 'token' || !normalizeInput || !standardCssSyntax(property))) return null;

  if (source === 'token') {
    // A token that reads itself has no value at all; the fixed editor
    // says so once its value reads as one of its kind (checkCycle runs
    // after checkTypedValue).
    return editorTokenValueProblem(thing, type, property, value, {variableKinds, tokenTypes, candidate, expected, matches}) ??
      (new RegExp(String.raw`var\(\s*${thing.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\s*[,)]`, 'i').test(value)
        ? `${thing} would read itself, so it would have no value at all.`
        : null);
  }
  return editorPropertyValueProblem(thing, property, value, {tokenTypes, candidate, expected, matches});
}

/**
 * A value of a token's kind for a suggestion, as Astryx 0.7.17 exampleOf
 * gives it (the value a refusal offers when nothing typed reads).
 */
const editorKindExampleOf = (type, name) => ({
  color: '#1f2937', size: '6px', number: /weight/.test(name) ? '600' : '1.4', time: '150ms',
  easing: 'cubic-bezier(0.2, 0, 0, 1)', font: 'Inter, sans-serif', shadow: '0 2px 4px rgb(0 0 0 / 0.2)',
})[type] ?? (/style/.test(name) ? 'solid' : '0');

/**
 * The repair a token refusal shows, as the fixed `set` shows it: the line
 * offered is followed through the same check (vetSuggestions), to its own
 * repair once when it is refused, and kept only when it reads as an exact
 * reading of what was typed (the repair gate).
 */
function editorVettedRepair(thing, offered, typed, {tokenTypes, variableKinds}) {
  if (offered == null || !editorRepairReads({offered, typed, thing})) return null;
  if (editorTokenHolds(thing, offered, {tokenTypes, variableKinds})) return offered;
  if (tokenHoldsDepth > 2) return null;
  tokenHoldsDepth++;
  let problem;
  try {
    problem = editorValueProblem('token', thing, offered, {normalizeInput: false, tokenTypes, variableKinds});
  } finally {
    tokenHoldsDepth--;
  }
  const next = problem && / Use ("(?:[^"\\]|\\.)*")\.$/.exec(problem);
  if (!next) return null;
  const followed = JSON.parse(next[1]);
  return editorRepairReads({offered: followed, typed: offered, thing}) && editorRepairReads({offered: followed, typed, thing}) &&
    editorTokenHolds(thing, followed, {tokenTypes, variableKinds}) ? followed : null;
}

/** An inner refusal's repair, kept only when it reads as the whole value typed. */
function editorRegatedRepair(problem, typed, thing) {
  const match = / Use ("(?:[^"\\]|\\.)*")\.$/.exec(problem);
  if (!match) return problem;
  const offered = JSON.parse(match[1]);
  return editorRepairReads({offered, typed, thing}) ? problem : problem.slice(0, match.index);
}

/**
 * Whether a token takes a value whole, as Astryx 0.7.17 checkTypedValue
 * does when it tries a value the typing may have meant. Bounded: a reading
 * of a reading is the last one tried.
 */
let tokenHoldsDepth = 0;
function editorTokenHolds(thing, value, {tokenTypes, variableKinds}) {
  if (tokenHoldsDepth > 2) return false;
  tokenHoldsDepth++;
  try {
    return editorValueProblem('token', thing, value, {normalizeInput: false, tokenTypes, variableKinds}) == null;
  } finally {
    tokenHoldsDepth--;
  }
}

/**
 * Whether a value fits a design token's type as the oracle's type
 * predicates read it (isSize, isNumber, isTime, isEasing, isShadow,
 * isFamilyList), for the recursive repair check of valueMeant candidates.
 */
function editorTokenTypeFits(type, x, name) {
  if (type === 'size') return editorIsSize(x, name);
  if (type === 'number') return editorIsNumber(x, name);
  if (type === 'time') return editorIsTime(x);
  if (type === 'easing') return editorIsEasing(x);
  // Astryx 0.7.17 isFamilyList: the font-family grammar, each var() or
  // env() standing for a value.
  if (type === 'font') return cssTreeSupport() ? cssTreeValueMatches('font-family', String(x).trim(), {range: false}) : validFontFamilies(String(x).trim().toLowerCase());
  if (type === 'shadow') return editorIsShadow(x);
  if (type === 'color') return Boolean(cssTreeSupport()) ? cssTreeTypeMatches('color', x) : isColorValue(String(x).trim().toLowerCase());
  return true;
}

/**
 * The token-path verdicts of Astryx 0.7.17's checkTypedValue, in its
 * order: calc() unit algebra for a size, each inner var() fallback as a
 * value of the token's type, a whole var() reference's kind and fallback,
 * a design token of the wrong kind inside the value, then the type's own
 * verdict with the repair the oracle's bad() and its meant cascade offer.
 */
function editorTokenValueProblem(thing, type, property, value, {variableKinds, tokenTypes, candidate, expected, matches}) {
  const trimmed = String(value).trim();
  if (type && type !== 'other') {
    // calc() unit algebra runs first for a size, as the oracle's
    // calcUnitProblem does; a var() without a fallback ends its reading.
    if (type === 'size') {
      const mathProblem = editorCalcUnitProblem(value);
      if (mathProblem) {
        return `${thing} is a size; the calc() in "${trimmed}" cannot be worked out: ${mathProblem} (with each var() at its fallback, as when the variable is unset), so the browser drops the value.`;
      }
    }
    // Each var() fallback inside the value is itself a value of the token's
    // type; an empty one leaves the var() with no value when unset.
    for (const {fallback: innerFallback, within} of innerVarFallbacks(value)) {
      if (type === 'color' && within.some(fn => /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)$/i.test(fn))) continue;
      if (type === 'size' && within.some(fn => /^(?:calc|min|max|clamp)$/i.test(fn)) &&
          /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(innerFallback.trim()) &&
          (/[*/]\s*var\(/i.test(value) || /var\([^()]*\)\s*[*/]/i.test(value))) continue;
      if (innerFallback === '') {
        return `${thing} is a ${type}; the var() in "${trimmed}" has an empty fallback, which leaves it with no value when the variable is unset.`;
      }
      const innerProblem = editorValueProblem('token', thing, innerFallback, {normalizeInput: false, tokenTypes});
      if (innerProblem) return innerProblem;
    }
    // A whole var() reference: a design token of another kind, or a
    // fallback that itself fails, is refused; otherwise the reading ends
    // here, as the oracle's whole-var arm returns.
    const wholeVar = /^var\(\s*(--[\w-]+)\s*(,([\s\S]*))?\)$/i.exec(trimmed);
    if (wholeVar) {
      const refType = tokenTypes?.[wholeVar[1]];
      if (refType != null && refType !== type) return `${thing} is a ${type}; ${wholeVar[1]} is a ${refType}.`;
      // The fallback is what shows when the variable is unset: a value of
      // the token's kind, read as the token reads one.
      const fallback = wholeVar[2] != null ? wholeVar[3].trim() : null;
      if (fallback === '') {
        const offered = editorVettedRepair(thing, editorKindExampleOf(type, thing), trimmed, {tokenTypes, variableKinds});
        return `${thing} is a ${type}; "${trimmed}" has an empty fallback, which leaves it with no value when the variable is unset.` +
          (offered != null ? ` Use ${JSON.stringify(offered)}.` : '');
      }
      if (fallback) {
        const inner = editorValueProblem('token', thing, fallback, {normalizeInput: false, tokenTypes, variableKinds});
        if (inner) return editorRegatedRepair(inner, trimmed, thing);
      }
      return null;
    }
    // A design token of the wrong kind inside the value sits where this
    // token's type goes; the browser would drop the value.
    const kindProblem = innerTokenKindProblem(thing, type, value, tokenTypes, variableKinds);
    if (kindProblem) return kindProblem;
    // The editor-only reading of component variables whose kinds are
    // known: math that mixes kinds through them is refused here, before
    // the type verdict would take the variable as standing for anything.
    if (variableKinds && Object.keys(variableKinds).length) {
      const analysis = analyzeEditorMath(value, variableKinds);
      if (/\bvar\(/i.test(value) && analysis.status === 'invalid') {
        return `${thing} has invalid CSS math: ${analysis.problem}. Received ${JSON.stringify(value)}.`;
      }
    }
    // The type's own verdict, with the oracle's bad() repair: the first
    // value the typing may have meant that the token takes as a whole, else
    // the type's own example, offered only when the repair vetting reads it
    // back as what was typed.
    const fits = x => editorTokenTypeFits(type, x, thing);
    const holds = c => editorTokenHolds(thing, c, {tokenTypes, variableKinds});
    const meant = () => editorValueMeant(type, trimmed).find(holds) ?? null;
    const offer = example => {
      const offered = editorVettedRepair(thing, meant() ?? example, trimmed, {tokenTypes, variableKinds});
      return offered != null ? ` Use ${JSON.stringify(offered)}.` : '';
    };
    if (type === 'size' && !editorIsSize(value, thing)) {
      const undotted = trimmed.replace(/(\d)\.(?=[a-z%]|$)/gi, '$1');
      const px = /^[+]?\d*\.?\d+(e[+-]?\d+)?$/i.test(trimmed)
        ? (Number(trimmed) > 0 && Number(trimmed) < 1 ? null : `${Number(trimmed)}px`)
        : null;
      const example = undotted !== trimmed && fits(undotted) ? undotted
        : px && fits(px) ? px
          : sizeMeantOracle(value, fits);
      return `${thing} is a size; "${trimmed}" is not one.${offer(example)}`;
    }
    if (type === 'number' && !editorIsNumber(value, thing)) {
      return `${thing} is a number; "${trimmed}" is not one.${offer(numberMeantOracle(value, thing, fits) ?? (/weight/.test(thing) ? '600' : '1.4'))}`;
    }
    if (type === 'time' && !editorIsTime(value)) {
      return `${thing} is a time up to 60s; "${trimmed}" is not one.${offer('150ms')}`;
    }
    if (type === 'easing' && !editorIsEasing(value)) {
      return `${thing} is an easing; "${trimmed}" is not one.${offer('cubic-bezier(0.2, 0, 0, 1)')}`;
    }
    if (type === 'font' && !editorTokenTypeFits('font', trimmed, thing)) {
      return `${thing} is a font family list; "${trimmed}" is not one.${offer('Inter, sans-serif')}`;
    }
    if (type === 'shadow' && !editorIsShadow(value)) {
      return `${thing} is a shadow; "${trimmed}" is not one.${offer('0 2px 4px rgb(0 0 0 / 0.2)')}`;
    }
    // A percentage in a size token strict readers take none of. Runs
    // where the oracle runs it: after the type verdict passes.
    if (type === 'size') {
      const strict = strictPercentageProblem(thing, value);
      if (strict) return strict;
    }
    // A line-height token Core multiplies in calc() takes a number with
    // no unit; the unitless value that means the same height is offered.
    if (type === 'number' && property === 'multiplied-line-height') {
      const read = editorCssNumber(trimmed);
      if (!LONE_VAR.test(trimmed) && read?.unit !== '' &&
          !(MATH_FUNCTION_TEST.test(trimmed) && cssTreeTypeMatches('number', trimmed))) {
        const coreDefault = multipliedLeadingDefaults[thing] ?? '1.4286';
        const unitless = read?.unit === 'em'
          ? String(read.value)
          : read?.unit === '%'
            ? String(read.value / 100)
            : coreDefault;
        const fixed = editorRepairReads({offered: unitless, typed: trimmed, thing}) ? unitless : null;
        return `${thing} takes a number with no unit: Core multiplies it by a text size inside calc() (field heights, dialog headers, code blocks), where "${trimmed}" is invalid. ` +
          (unitless === coreDefault ? `Core's own value is ${coreDefault}.` : `${unitless} is the same line height as a number.`) +
          (fixed ? ` Use ${JSON.stringify(fixed)}.` : '');
      }
    }
    return null;
  }
  // A token of no typed kind is read only for what is wrong around it,
  // and for the one such token Core reads as an outline style.
  if (thing === '--focus-outline-style') {
    const wholeVar = /^var\(\s*(--[\w-]+)\s*(,([\s\S]*))?\)$/i.exec(trimmed);
    const fallback = wholeVar?.[3]?.trim();
    if (wholeVar) {
      const inner = fallback
        ? editorTokenValueProblem(thing, type, property, fallback, {variableKinds, tokenTypes, candidate: fallback.toLowerCase(), expected, matches})
        : null;
      return inner ? editorRegatedRepair(inner, trimmed, thing) : null;
    }
    if (!cssTreeValueMatches('outline-style', trimmed, {range: false})) {
      const offered = editorValueMeant('other', trimmed).find(c => editorTokenHolds(thing, c, {tokenTypes, variableKinds})) ?? 'solid';
      return `${thing} is an outline style; "${trimmed}" is not one.` +
        (editorRepairReads({offered, typed: trimmed, thing}) ? ` Use ${JSON.stringify(offered)}.` : '');
    }
  }
  return null;
}

/**
 * The property-path verdicts of Astryx 0.7.17's checkSetting, in its
 * order: a design token of a kind the property does not take, the
 * var()-fallback grammar arm, an obsolete keyword, then the grammar
 * verdict — below its range, or the plain grammar refusal with the repair
 * cascade propertyProblem builds.
 */
function editorPropertyValueProblem(thing, property, value, {tokenTypes, candidate, expected, matches}) {
  const trimmed = String(value).trim();
  const display = /\s/.test(trimmed) || value !== trimmed ? JSON.stringify(value) : trimmed;
  // A property that reads a design token of a kind it does not take gets
  // nothing the browser keeps: refused like the token form, in the
  // oracle's words, once the grammar itself would take the variable.
  const mismatch = editorTokenKindMismatch(property, trimmed, tokenTypes);
  if (mismatch) {
    let fixed = null;
    if (mismatch.takes === 'a length') {
      const like = /radius/.test(property)
        ? 'var(--radius-container)'
        : /^(?:padding|margin|gap|row-gap|column-gap|inset)/.test(property)
          ? 'var(--spacing-4)'
          : null;
      if (like) {
        const swapped = trimmed.replace(new RegExp(`var\\(\\s*${mismatch.token}\\s*(,[^)]*)?\\)`, 'i'), like);
        if (swapped !== trimmed && editorRepairReads({offered: swapped, typed: trimmed, thing: property})) fixed = swapped;
      }
    }
    return `${mismatch.message}.` + (fixed ? ` Use ${JSON.stringify(fixed)}.` : '');
  }
  // A pasted `name:value` whose name is no property the editor reads is
  // not a value at all (a pasted filter hack's progid:); give the value
  // alone. A font family value may hold a colon, so font lists are exempt.
  if (property !== 'font-family') {
    const label = /^([a-z][\w-]*)\s*:(?!\/\/)/i.exec(trimmed);
    if (label && !cssPropertyGrammar(label[1].toLowerCase()) && !Object.hasOwn(rules, label[1].toLowerCase())) {
      return `"${label[1]}" in "${trimmed}" is not a name the editor reads for ${thing}; give the value alone.`;
    }
  }
  // A value whose var() fallbacks are expanded must still match the
  // grammar; only the fallback expansion can prove this refusal.
  if (cssPropertyGrammar(property)) {
    const unset = substituteVariables(candidate)?.trim();
    if (
      unset != null &&
      cssTreeValueMatches(property, candidate, {range: false}) &&
      !cssTreeValueMatches(property, unset, {range: false})
    ) {
      // Its repair is the property's initial value, as MDN gives it.
      const initial = editorInitialOf(property);
      return `${thing} takes a value its CSS grammar takes in each var() fallback too (${expected}); "${trimmed}" is not one.` +
        (initial != null && editorRepairReads({offered: initial, typed: trimmed, thing: property}) ? ` Use ${JSON.stringify(initial)}.` : '');
    }
  }
  // A keyword no current browser applies is refused with the keyword that
  // does what it meant (cursor's hand is pointer).
  const obsolete = OBSOLETE_KEYWORDS_ORACLE[property]?.[candidate];
  if (obsolete != null) {
    const fixed = editorRepairReads({offered: obsolete, typed: trimmed, thing: property}) ? obsolete : null;
    return `${thing} takes a value current browsers apply ("${trimmed}" is an old keyword none applies; ${obsolete} does what it meant); "${trimmed}" is not one.` +
      (fixed ? ` Use ${JSON.stringify(fixed)}.` : '');
  }
  if (matches(candidate)) return null;
  if (cssTreeBelowRange(property, candidate)) {
    return `${thing} takes a value of 0 or more; "${trimmed}" is not one.`;
  }
  const suggestion = likelyValue(property, trimmed, matches);
  if (cssPropertyGrammar(property)) {
    return `${thing} takes a value its CSS grammar takes (${expected}); "${trimmed}" is not one.` +
      (suggestion ? ` Use ${JSON.stringify(suggestion)}.` : '');
  }
  return `${thing} takes ${expected}. Received ${JSON.stringify(value)}.` +
    (suggestion ? ` Use ${JSON.stringify(suggestion)}.` : '');
}

/**
 * A design token of a kind the property does not take inside a property
 * value, when the value otherwise matches the grammar with each variable
 * free: its `takes` (a length, a color, or no value of that kind), the
 * token, the kind, and the oracle's message. Astryx 0.7.17
 * tokenKindMismatch (api/theme-edit/_edit.mjs), bounded to the kinds the
 * editor's token table knows.
 */
function editorTokenKindMismatch(property, v, tokenTypes) {
  // A value no stand-in makes work (text glued to the var()) is wrong
  // around the token, never for the token's kind.
  if (!tokenTypes || !/\bvar\(/i.test(v)) return null;
  if (!cssTreeValueMatches(property, v, {range: false})) return null;
  for (const reference of cssVarReferences(v)) {
    const m = /^var\(\s*(--[\w-]+)\s*(?:,[^()]*)?\)$/i.exec(reference.text);
    if (!m) continue;
    const token = m[1];
    if (tokenTypes[token] == null) continue;
    const kind = editorTokenType(token);
    if (!kind || kind === 'other') continue;
    const sample = `${v.slice(0, reference.at)} ${kindExample(kind, token)} ${v.slice(reference.at + reference.text.length)}`;
    if (cssTreeValueMatches(property, sample, {range: false})) continue;
    const takes = cssTreeValueMatches(property, '1px') && !cssTreeValueMatches(property, 'red')
      ? 'a length'
      : cssTreeValueMatches(property, 'red') && !cssTreeValueMatches(property, '1px')
        ? 'a color'
        : null;
    return {
      token,
      kind,
      takes: takes ?? `no ${kind}`,
      message: takes
        ? `${property} takes ${takes}; ${token} is a ${kind}, so the browser would drop it`
        : `${property} takes no ${kind}; ${token} is a ${kind}, so the browser would drop it`,
    };
  }
  return null;
}

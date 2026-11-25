// Direct-value subset of the Astryx theme editor's property grammar checks.
import {analyzeEditorMath, cssLengthUnit} from './theme-editor-calc-validation.mjs';
import {isColorValue, splitTop} from './theme-editor-css-color.mjs';

const numeric = /^([+-]?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?)([a-z%]*)$/i;
const cssWide = /^(?:inherit|initial|unset|revert|revert-layer)$/;
const deferred = /\b(?:var|env|attr|calc|calc-size|min|max|clamp|round|mod|rem|abs|sign|hypot|pow|sqrt|log|exp|sin|cos|tan|asin|acos|atan|atan2|anchor-size)\(/;

export function editorDeclarationProblem(value, analyzeDeclarationValue) {
  if (/!\s*important\b/i.test(value)) return 'The theme places its own rules. Remove !important.';
  // eslint-disable-next-line no-control-regex -- CSS editor input cannot contain these controls.
  if (/<\/|[\u0000-\u0008\u000a-\u001f\u007f]|\/\*|(^|\s)#(\s|$)|\\[09]\s*$/.test(value)) {
    return 'Remove the comment, control character, closing tag, or old browser escape from the CSS value.';
  }
  const outside = value.replace(/\\(?:[\da-f]{1,6}[ \t]?|[^\n\r\f\da-f])/gi, 'x')
    .replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""')
    .replace(/url\(data:[^\s"'()\\]*\)/gi, 'url()');
  if (/[;{}<>]/.test(outside)) return 'Remove the delimiter outside the quoted CSS value.';
  const analysis = analyzeDeclarationValue(value);
  return analysis.reason ?? (analysis.important ? 'The theme places its own rules. Remove !important.' : null);
}

export function editorTokenKeywordProblem(token, value) {
  const keyword = value.split(',').map(item => item.trim().toLowerCase()).find(item => cssWide.test(item));
  return keyword
    ? `${JSON.stringify(keyword)} is a CSS-wide keyword. Give ${token} a value or remove the setting to inherit the base theme's value.`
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

function fontFamilyMistake(value) {
  const text = value.trim();
  if (quotedFamily.test(text) && text.includes(',')) {
    const inside = text.slice(1, -1).trim();
    if (validFontFamilies(inside)) return 'Quotes go around a family name, not the whole list. Use ' + JSON.stringify(inside) + '.';
  }
  const parts = fontFamilies(text);
  if (!parts) return null;
  if (parts.some(family => /^(?:["']?(?:url\(|https?:\/\/))|\.(?:woff2?|ttf|otf|eot)['"]?$/i.test(family))) {
    return 'Use the family name. Load the font file with @font-face or a font package.';
  }
  if (/\b(?:var|env)\(/i.test(text)) return null;
  const fixed = parts.map(family => {
    if (quotedFamily.test(family)) return family;
    const dashed = family.replace(/\bsans serif\b/gi, 'sans-serif');
    const words = dashed.split(/\s+/);
    const generic = words.at(-1);
    if (words.length > 1 && genericFamilies.has(generic) &&
        words.slice(0, -1).every(word => /^[\p{L}\p{N}-]+$/u.test(word))) {
      return words.slice(0, -1).join(' ') + ', ' + generic;
    }
    return dashed;
  });
  if (fixed.some((family, index) => family !== parts[index]) && validFontFamilies(fixed.join(', '))) {
    return 'Separate family names with commas and use the CSS generic spelling. Use ' + JSON.stringify(fixed.join(', ')) + '.';
  }
  return null;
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
  if (token === '--button-focus-offset') return 'outline-offset';
  if (token === '--border-width') return 'outline-width';
  if (/^--spacing-\d+(?:-\d+)?$/.test(token)) return 'padding-top';
  if (/^--size-element-(?:sm|md|lg)$/.test(token) ||
      token === '--spinner-diameter' || token === '--spinner-stroke-width') return 'component-length';
  if (token === '--spinner-arc-fraction') return 'spinner-fraction';
  if (token === '--step-connector-gap') return 'connector-gap';
  if (/^--duration-(?:(?:fast|medium|slow)(?:-min|-max)?|exit)$/.test(token)) return 'motion-duration';
  if (/^--ease-(?:standard|entrance|move|exit)$/.test(token)) return 'motion-easing';
}

const commonSizeUnits = ['rem', 'px', 'em', 'vh', 'vw', 'ch', '%'];

function likelyValue(property, candidate, matches) {
  const tries = [
    candidate.replace(/[;,]+$/, '').trim(),
    candidate.replace(/(\d)\.(?=[a-z%]|$)/g, '$1'),
    candidate.replace(/(\d)\s+(%|[a-z]+)(?=$|[\s/])/g, (all, digit, unit) =>
      unit === '%' || cssLengthUnit.test(unit) ? digit + unit : all),
  ];
  const dimension = /^([+-]?\d+(?:[.,]\d+)?|[+-]?\.\d+)\s*([a-z%]+)$/.exec(candidate);
  const decimalComma = /^([+-]?\d+),(\d+)([a-z%]*)$/.exec(candidate);
  if (decimalComma) {
    const [, whole, fraction, unit] = decimalComma;
    tries.push(unit === 'px' && fraction.length === 3 ? whole + fraction + unit : `${whole}.${fraction}${unit}`);
  }
  if (dimension) {
    const [, magnitude, typedUnit] = dimension;
    const unit = commonSizeUnits.find(unit => typedUnit.startsWith(unit) && typedUnit.length === unit.length + 1);
    if (unit) tries.push(magnitude.replace(',', '.') + unit);
  }
  if (property === 'multiplied-line-height') {
    const multiplier = numeric.exec(candidate);
    if (multiplier?.[2] === 'em') tries.push(multiplier[1]);
    if (multiplier?.[2] === '%') tries.push(String(Number(multiplier[1]) / 100));
  }
  if (property === 'font-weight' || property === 'line-height' || property === 'opacity') {
    const plain = /^[\do.]+$/.test(candidate) && /\d/.test(candidate) ? candidate.replaceAll('o', '0') : candidate;
    const withoutUnit = /^([+-]?(?:\d*\.\d+|\d+))[a-z]+$/.exec(plain)?.[1] ?? plain;
    tries.push(withoutUnit);
    if (property === 'font-weight' && numeric.test(withoutUnit) && Number.isFinite(Number(withoutUnit))) {
      tries.push(String(Math.min(1000, Math.max(1, Number(withoutUnit)))));
    }
  }
  return tries.find(value => value !== candidate && matches(value));
}

export function editorValueProblem(source, thing, value) {
  const property = source === 'token'
    ? tokenProperty(thing)
    : thing.replace(/[A-Z]/g, character => `-${character.toLowerCase()}`);
  if (!Object.hasOwn(rules, property)) return null;
  const candidate = value.replace(/\/\*[\s\S]*?\*\//g, ' ').trim().toLowerCase();
  const [expected, matches] = rules[property];
  if (cssWide.test(candidate)) return null;
  if (property === 'font-family') {
    const typo = fontFamilyMistake(value);
    if (typo) return thing + ': ' + typo;
  }
  if (deferred.test(candidate)) {
    const math = analyzeEditorMath(candidate);
    const fallback = substituteVariables(candidate)?.trim();
    const mathFallback = fallback == null ? null : substituteVariables(candidate, undefined, true);
    const problem = math.problem ?? (mathFallback == null ? null : analyzeEditorMath(mathFallback).problem);
    if (problem) return `${thing} has invalid CSS math: ${problem}. Received ${JSON.stringify(value)}.`;
    const accepts = sample => cssWide.test(sample) || matches(sample);
    if (math.samples.every(sample => !deferred.test(sample))) {
      if (/^(?:calc|min|max|clamp)\(/.test(candidate) && math.samples.some(accepts)) {
        const spaced = candidate.replace(/(\d|[%a-z)])(\s*)([+-])(\s*)(?=[\d.(])/g,
          (all, left, before, sign, after, offset) =>
            (left === 'e' && /\d/.test(candidate[offset - 1])) || (before && after)
              ? all : `${left} ${sign} `);
        if (spaced !== candidate) {
          return `${thing} needs spaces around + and - in CSS math. Use ${JSON.stringify(spaced)}.`;
        }
      }
      return math.samples.some(accepts) ? null :
        `${thing} takes ${expected}. The CSS math result has the wrong type in ${JSON.stringify(value)}.`;
    }
    if (fallback == null) return null;
    const fallbackMath = analyzeEditorMath(fallback);
    if (!fallbackMath.samples || fallbackMath.samples.some(sample => deferred.test(sample) || accepts(sample))) return null;
    // Only diagnose the fallback when the surrounding declaration could
    // match. The stand-ins cover the directly checked grammar families.
    const matchWithVariable = ['0', '1px', '1', '1%', '1ms', 'ease', 'normal', 'auto', 'center', 'solid', 'red', 'serif', '0 0 red'].some(standIn => {
      const substituted = substituteVariables(candidate, standIn)?.trim();
      return substituted != null && analyzeEditorMath(substituted).samples?.some(accepts);
    });
    return matchWithVariable
      ? `${thing} takes ${expected}, including when its var() fallbacks are used. Received ${JSON.stringify(value)}.`
      : null;
  }
  if (matches(candidate)) return null;
  const suggestion = likelyValue(property, candidate, matches);
  return `${thing} takes ${expected}. Received ${JSON.stringify(value)}.` +
    (suggestion ? ` Use ${JSON.stringify(suggestion)}.` : '');
}

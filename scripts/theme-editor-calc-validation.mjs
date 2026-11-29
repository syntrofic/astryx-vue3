// The unit relationships checked by the Astryx theme editor for CSS math.
export const cssLengthUnit = /^(?:px|cm|mm|q|in|pc|pt|r?(?:em|ex|cap|ch|ic|lh)|[sld]?v(?:w|h|i|b|min|max)|cq(?:w|h|i|b|min|max))$/i;

function unitKind(token) {
  const unit = /[a-z%]*$/i.exec(token)[0].toLowerCase();
  if (!unit) return 'number';
  if (unit === '%') return 'percent';
  if (/^m?s$/.test(unit)) return 'time';
  if (/^(?:deg|rad|grad|turn)$/.test(unit)) return 'angle';
  if (/^k?hz$/.test(unit)) return 'frequency';
  if (/^(?:dpi|dpcm|dppx|x)$/.test(unit)) return 'resolution';
  return cssLengthUnit.test(unit) ? 'length' : null;
}

const typeSamples = {
  number: '1', percent: '1%', length: '1px', time: '1s', angle: '1deg',
  frequency: '1hz', resolution: '1dppx',
};
const mathNames = 'calc|min|max|clamp|round|mod|rem|abs|sign|hypot|pow|sqrt|log|exp|sin|cos|tan|asin|acos|atan|atan2';
const mathCalls = new RegExp(`(?<![-\\w])(?:${mathNames})\\(`, 'gi');
const functionNames = new Set(mathNames.split('|'));
const dimension = /(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?[a-z%]*/iy;
const identifier = /[a-z][a-z0-9-]*/iy;

function closeParen(text, open) {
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

function topLevelComma(text) {
  let depth = 0;
  for (let index = 0; index < text.length; index++) {
    if (text[index] === '(') depth++;
    else if (text[index] === ')') depth--;
    else if (text[index] === ',' && depth === 0) return index;
  }
  return -1;
}

/**
 * Lex one math expression. CSS variables are kept as whole atoms: their
 * fallback is parsed recursively only when one is present.
 */
function lexMath(text) {
  const tokens = [];
  let index = 0;
  while (index < text.length) {
    const character = text[index];
    if (/\s/.test(character)) {
      index++;
      continue;
    }
    dimension.lastIndex = index;
    const sized = dimension.exec(text);
    if (sized) {
      tokens.push({type: 'dimension', text: sized[0], start: index, end: index + sized[0].length});
      index += sized[0].length;
      continue;
    }
    identifier.lastIndex = index;
    const word = identifier.exec(text);
    if (word) {
      const name = word[0].toLowerCase();
      index += word[0].length;
      if (text[index] === '(') {
        const close = closeParen(text, index);
        if (close < 0) return null;
        if (name === 'var' || name === 'env' || name === 'attr' || name === 'anchor-size') {
          tokens.push({type: 'substitution', name, text: text.slice(index + 1, close), start: word.index ?? (index - word[0].length), end: close + 1});
          index = close + 1;
          continue;
        }
        if (!functionNames.has(name)) return null;
        tokens.push({type: 'function', name, start: index - word[0].length, end: index + 1});
        index++;
        continue;
      }
      tokens.push({type: 'word', text: name, start: index - word[0].length, end: index});
      continue;
    }
    if ('+-*/(),'.includes(character)) {
      tokens.push({type: character, text: character, start: index, end: index + 1});
      index++;
      continue;
    }
    return null;
  }
  return tokens;
}

function combineKinds(left, right) {
  if (left === right) return left;
  if (left === 'any') return right;
  if (right === 'any') return left;
  if (left === 'number' || right === 'number') return null;
  // The fixed editor's size algebra treats a length/percentage sum as a
  // length-percentage. Percentages do not become times, angles or other
  // dimensions without a property that defines what they resolve against.
  const pair = new Set([left, right]);
  return pair.has('length') && pair.has('percent') && pair.size === 2 ? 'length' : null;
}

function parseMath(text, variableKinds, variables) {
  const tokens = lexMath(text);
  if (!tokens) return null;
  let cursor = 0;
  let problem;
  const fail = message => {
    problem ??= message;
    return 'number';
  };
  const peek = () => tokens[cursor]?.type;
  const take = () => tokens[cursor++]?.type;
  const variableKind = token => {
    if (token.name !== 'var') return 'any';
    const comma = topLevelComma(token.text);
    const name = token.text.slice(0, comma < 0 ? undefined : comma).trim();
    const variable = {name, fallback: comma >= 0, kind: 'any'};
    variables.push(variable);
    if (comma >= 0) {
      const fallback = token.text.slice(comma + 1).trim();
      if (!fallback) return 'any';
      const parsed = parseMath(fallback, variableKinds, variables);
      if (!parsed && lexMath(fallback)) problem ??= `var(${name}) has a fallback that is not valid CSS math`;
      variable.kind = parsed?.kind ?? 'any';
      return variable.kind;
    }
    variable.kind = variableKinds?.[name] ?? 'any';
    return variable.kind;
  };
  const factor = () => {
    const token = tokens[cursor++];
    if (!token) return null;
    if (token.type === 'dimension') return unitKind(token.text) ?? fail(`${token.text} uses an unknown unit`);
    if (token.type === 'substitution') return variableKind(token);
    if (token.type === 'word') {
      if (/^(?:pi|e|infinity|nan)$/.test(token.text)) return 'number';
      if (token.text === 'none') return 'none';
      return null;
    }
    if (token.type === '+' || token.type === '-') return factor();
    if (token.type === '(') {
      const kind = sum();
      return take() === ')' ? kind : null;
    }
    if (token.type === 'function') return mathFunction(token.name);
    return null;
  };
  const product = () => {
    let left = factor();
    while (left && (peek() === '*' || peek() === '/')) {
      const operator = take();
      const right = factor();
      if (!right) return null;
      if (operator === '*') {
        if (left === 'number') left = right;
        else if (right !== 'number') {
          if (left === 'any' || right === 'any') left = left === 'any' ? right : left;
          else left = fail(`${left} * ${right} multiplies two values with units`);
        }
      } else if (right === 'number') {
        // Dividing by a plain number keeps the numerator's type.
      } else if (right === 'any') {
        left = left === 'any' ? 'any' : left;
      } else {
        left = fail(`${left} / ${right} divides by a value with a unit`);
      }
    }
    return left;
  };
  function sum() {
    let left = product();
    while (left && (peek() === '+' || peek() === '-')) {
      const operator = take();
      const right = product();
      if (!right) return null;
      left = combineKinds(left, right) ?? fail(`${left} ${operator} ${right} combines two kinds of value`);
    }
    return left;
  }
  function mathFunction(name) {
    const kinds = [];
    if (name === 'round' && /^(?:nearest|up|down|to-zero)$/.test(peek() === 'word' ? tokens[cursor].text : '') &&
        tokens[cursor + 1]?.type === ',') {
      cursor += 2;
    }
    while (true) {
      const bound = name === 'clamp' && kinds.length !== 1;
      const kind = bound && peek() === 'word' && tokens[cursor].text === 'none' ? (cursor++, 'any') : sum();
      if (!kind) return null;
      kinds.push(kind);
      if (peek() !== ',') break;
      cursor++;
    }
    if (take() !== ')') return null;
    const [first, second] = kinds;
    const count = kinds.length;
    const numbers = kinds.every(kind => kind === 'number');
    const incorrect = () => fail(`${name}() has an unsupported argument count or type`);
    const common = () => kinds.reduce((left, right) => combineKinds(left, right) ??
      fail(`${name}() combines arguments of different types (${left} and ${right})`));
    switch (name) {
      case 'pow': return count === 2 && numbers ? 'number' : incorrect();
      case 'sqrt':
      case 'exp': return count === 1 && numbers ? 'number' : incorrect();
      case 'log': return (count === 1 || count === 2) && numbers ? 'number' : incorrect();
      case 'sin':
      case 'cos':
      case 'tan': return count === 1 && (first === 'number' || first === 'angle') ? 'number' : incorrect();
      case 'asin':
      case 'acos':
      case 'atan': return count === 1 && numbers ? 'angle' : incorrect();
      case 'atan2': return count === 2 && combineKinds(first, second) ? 'angle' : incorrect();
      case 'sign': return count === 1 ? 'number' : incorrect();
      case 'abs':
      case 'calc': return count === 1 ? first : incorrect();
      case 'mod':
      case 'rem': return count === 2 ? common() : incorrect();
      case 'round': return count === 2 ? common() : incorrect();
      case 'clamp': return count === 3 ? common() : incorrect();
      case 'hypot': return count >= 1 ? common() : incorrect();
      case 'min':
      case 'max': return count >= 1 ? common() : incorrect();
      default: return incorrect();
    }
  }
  const kind = sum();
  if (!kind || cursor !== tokens.length) return null;
  return {kind, problem, variables};
}

function expressionProblem(text, variableKinds) {
  const variables = [];
  const parsed = parseMath(text, variableKinds, variables);
  return parsed ? {...parsed, variables} : null;
}

function correctExpressionSpacing(expression) {
  const tokens = lexMath(expression);
  if (!tokens) return expression;
  const factorEnd = new Set(['dimension', 'substitution', 'word', ')']);
  let output = '';
  let cursor = 0;
  for (const [index, token] of tokens.entries()) {
    if (token.type !== '+' && token.type !== '-') continue;
    const previous = tokens[index - 1];
    const unary = !previous || !factorEnd.has(previous.type);
    if (unary) continue;
    const before = expression.slice(cursor, token.start);
    const needsBefore = token.start > 0 && !/\s/.test(expression[token.start - 1]);
    const needsAfter = token.end < expression.length && !/\s/.test(expression[token.end]);
    if (!needsBefore && !needsAfter) continue;
    output += before + (needsBefore ? ' ' : '') + token.text + (needsAfter ? ' ' : '');
    cursor = token.end;
  }
  return cursor ? output + expression.slice(cursor) : expression;
}

/** Return the value with required whitespace around binary + and - in CSS math. */
export function editorMathSpacingCorrection(value) {
  let output = '';
  let cursor = 0;
  for (const match of value.matchAll(mathCalls)) {
    if (match.index < cursor) continue;
    const open = match.index + match[0].length - 1;
    const close = closeParen(value, open);
    if (close < 0) continue;
    output += value.slice(cursor, match.index) +
      correctExpressionSpacing(value.slice(match.index, close + 1));
    cursor = close + 1;
  }
  return output + value.slice(cursor);
}

/**
 * Analyze calc-family calls in a declaration value. `variableKinds` may map
 * custom-property names to number/percent/length/time/angle/frequency or
 * resolution; variables without a fallback and without a known kind are
 * deliberately conservative (`any`), while unresolved-name validation is
 * handled by the value checker.
 */
export function analyzeEditorMath(value, variableKinds) {
  let endOfLast = 0;
  let samples = [''];
  const variables = [];
  let sawMath = false;
  let sawDeferred = false;
  for (const match of value.matchAll(mathCalls)) {
    if (match.index < endOfLast) continue;
    const start = match.index + match[0].length - 1;
    const end = closeParen(value, start);
    if (end < 0) continue;
    sawMath = true;
    const source = value.slice(match.index, end + 1);
    const expression = expressionProblem(source, variableKinds);
    if (!expression) {
      if (lexMath(source)) return {problem: 'the CSS math expression is incomplete or malformed', variables};
      continue;
    }
    variables.push(...expression.variables);
    if (expression.problem) return {problem: expression.problem, variables};
    const {kind} = expression;
    if (kind === 'any' || kind.endsWith('%') && kind.slice(0, -1) === 'any') {
      sawDeferred = true;
      continue;
    }
    const replacements = kind.endsWith('%')
      ? [typeSamples[kind.slice(0, -1)], typeSamples.percent]
      : [typeSamples[kind]];
    if (replacements.some(sample => sample == null)) {
      sawDeferred = true;
      continue;
    }
    const leading = value.slice(endOfLast, match.index);
    samples = samples.flatMap(sample =>
      replacements.map(replacement => `${sample}${leading} ${replacement} `),
    ).slice(0, 16);
    endOfLast = end + 1;
  }
  const completed = samples.map(sample => (sample + value.slice(endOfLast)).trim());
  return {
    samples: sawMath || !sawDeferred ? completed : [value],
    variables,
    ...(sawMath ? {} : {deferred: true}),
  };
}

/** Infer the broad CSS math kind of a concrete token default, when it has one. */
export function editorMathKindOfValue(value, variableKinds) {
  if (typeof value !== 'string') return undefined;
  const text = value.trim();
  const sized = /^(?:[+-]?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?)([a-z%]*)$/i.exec(text);
  if (sized) return unitKind(text) ?? undefined;
  if (/^var\(/i.test(text) && closeParen(text, 3) === text.length - 1) {
    const inner = text.slice(4, -1);
    const comma = topLevelComma(inner);
    if (comma >= 0) return editorMathKindOfValue(inner.slice(comma + 1).trim(), variableKinds);
    return variableKinds?.[inner.trim()];
  }
  const call = new RegExp(`^(?:${mathNames})\\(`, 'i').exec(text);
  if (!call) return undefined;
  const close = closeParen(text, call[0].length - 1);
  return close === text.length - 1 ? expressionProblem(text, variableKinds)?.kind : undefined;
}

// The unit relationships checked by the Astryx theme editor for CSS math.
export const cssLengthUnit = /^(?:px|cm|mm|q|in|pc|pt|r?(?:em|ex|cap|ch|ic|lh)|[sld]?v(?:w|h|i|b|min|max)|cq(?:w|h|i|b|min|max))$/;

function unitKind(token) {
  const unit = /[a-z%]*$/.exec(token)[0];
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
const mathCalls = new RegExp(`(?<![-\\w])(?:${mathNames})\\(`, 'g');
const mathTokens = new RegExp(
  `\\s+|(?:\\d*\\.\\d+|\\d+)(?:e[+-]?\\d+)?[a-z%]*|(?:${mathNames})\\(|\\b(?:none|pi|e|infinity|nan|nearest|up|down|to-zero)\\b|[-+*/(),]`,
  'g',
);

function expressionProblem(text) {
  const tokens = text.match(mathTokens) ?? [];
  if (tokens.join('') !== text) return null;
  const symbols = tokens.filter(token => token.trim());
  let cursor = 0;
  let problem;
  const fail = message => {
    problem ??= message;
    return 'number';
  };
  const commonKind = (left, right) => {
    if (left === right || right === 'any') return left;
    if (left === 'any') return right;
    if (left === 'number' || right === 'number') return null;
    const bare = kind => kind.replace(/%$/, '');
    if (left === 'percent') return `${bare(right)}%`;
    if (right === 'percent' || bare(left) === bare(right)) return `${bare(left)}%`;
    return null;
  };
  const factor = () => {
    const token = symbols[cursor++];
    if (token === '(') {
      const kind = sum();
      return symbols[cursor++] === ')' ? kind : null;
    }
    if (token === '+' || token === '-') return factor();
    if (token?.endsWith('(')) return mathFunction(token.slice(0, -1));
    if (/^(?:pi|e|infinity|nan)$/.test(token)) return 'number';
    return token && /^(?:\d|\.\d)/.test(token) ? unitKind(token) ?? fail(`${token} uses an unknown unit`) : null;
  };
  const product = () => {
    let left = factor();
    while (left && (symbols[cursor] === '*' || symbols[cursor] === '/')) {
      const operator = symbols[cursor++];
      const right = factor();
      if (!right) return null;
      if (right === 'number') continue;
      if (operator === '/') left = fail(`${left} / ${right} divides by a value with a unit`);
      else if (left === 'number') left = right;
      else left = fail(`${left} * ${right} multiplies two values with units`);
    }
    return left;
  };
  function sum() {
    let left = product();
    while (left && (symbols[cursor] === '+' || symbols[cursor] === '-')) {
      const operator = symbols[cursor++];
      const right = product();
      if (!right) return null;
      left = commonKind(left, right) ?? fail(`${left} ${operator} ${right} combines two kinds of value`);
    }
    return left;
  }
  function mathFunction(name) {
    const kinds = [];
    if (name === 'round' && /^(?:nearest|up|down|to-zero)$/.test(symbols[cursor]) && symbols[cursor + 1] === ',') {
      cursor += 2;
    }
    while (true) {
      const bound = name === 'clamp' && kinds.length !== 1;
      const none = bound && symbols[cursor] === 'none';
      const kind = none ? 'any' : sum();
      if (none) cursor++;
      if (!kind) return null;
      kinds.push(kind);
      if (symbols[cursor] !== ',') break;
      cursor++;
    }
    if (symbols[cursor++] !== ')') return null;
    const [first, second] = kinds;
    const count = kinds.length;
    const numbers = kinds.every(kind => kind === 'number');
    const incorrect = () => fail(`${name}() has an unsupported argument count or type`);
    const common = () => kinds.reduce((left, right) => commonKind(left, right) ??
      fail(`${name}() combines arguments of different types (${left} and ${right})`));
    switch (name) {
      case 'pow': return count === 2 && numbers ? 'number' : incorrect();
      case 'sqrt':
      case 'exp': return count === 1 && numbers ? 'number' : incorrect();
      case 'log': return count <= 2 && numbers ? 'number' : incorrect();
      case 'sin':
      case 'cos':
      case 'tan': return count === 1 && (first === 'number' || first === 'angle') ? 'number' : incorrect();
      case 'asin':
      case 'acos':
      case 'atan': return count === 1 && numbers ? 'angle' : incorrect();
      case 'atan2': return count === 2 && commonKind(first, second) ? 'angle' : incorrect();
      case 'sign': return count === 1 ? 'number' : incorrect();
      case 'abs':
      case 'calc': return count === 1 ? first : incorrect();
      case 'mod':
      case 'rem': return count === 2 ? common() : incorrect();
      case 'round': return count <= 2 ? common() : incorrect();
      case 'clamp': return count === 3 ? common() : incorrect();
      default: return common();
    }
  }
  const kind = sum();
  return kind && cursor === symbols.length ? {kind, problem} : null;
}

export function analyzeEditorMath(value) {
  let endOfLast = 0;
  let samples = [''];
  for (const match of value.matchAll(mathCalls)) {
    if (match.index < endOfLast) continue;
    const start = match.index + match[0].length;
    let depth = 1;
    let end = start;
    for (; end < value.length; end++) {
      if (value[end] === '(') depth++;
      if (value[end] === ')') {
        depth--;
        if (depth === 0) break;
      }
    }
    if (depth !== 0) continue;
    const expression = expressionProblem(value.slice(match.index, end + 1));
    if (!expression) continue;
    if (expression.problem) return {problem: expression.problem};
    const {kind} = expression;
    const replacements = kind.endsWith('%')
      ? [typeSamples[kind.slice(0, -1)], typeSamples.percent]
      : [typeSamples[kind]];
    if (replacements.some(sample => sample == null)) continue;
    const leading = value.slice(endOfLast, match.index);
    samples = samples.flatMap(sample =>
      replacements.map(replacement => `${sample}${leading} ${replacement} `),
    ).slice(0, 16);
    endOfLast = end + 1;
  }
  return {samples: samples.map(sample => (sample + value.slice(endOfLast)).trim())};
}

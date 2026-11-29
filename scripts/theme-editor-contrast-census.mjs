// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Vue rendered-catalog census and census-query helpers.
 * @input server-rendered Vue HTML, the Vue component stylesheet, component target metadata
 * @output the fixed editor's PartData shape (`map`, `pairs`) plus partReads-style queries
 * @position Standalone post-compile contrast infrastructure. The Vue migration
 *   emits semantic `.astryx-*` rules rather than React StyleX atomic `.x*` rules,
 *   so extraction indexes the rightmost semantic class of each rule and then uses
 *   the same target/inside/pair data model as the fixed editor.
 */

import {splitTop} from './theme-editor-css-color.mjs';

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const tokenRe = /var\(\s*(--[\w-]+)/g;

/** @param {string} value @returns {string[]} */
export function tokenMentions(value) {
  return [...String(value ?? '').matchAll(tokenRe)].map(match => match[1]);
}

/** Split text at top-level separators, honoring parentheses and brackets. */
function splitNested(text, separator = ',') {
  const out = [];
  let depth = 0;
  let quote = '';
  let cur = '';
  for (const c of text) {
    if (quote) {
      cur += c;
      if (c === quote) quote = '';
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      cur += c;
    } else if (c === '(' || c === '[') {
      depth++;
      cur += c;
    } else if (c === ')' || c === ']') {
      depth--;
      cur += c;
    } else if (depth === 0 && c === separator) {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out.map(x => x.trim()).filter(Boolean);
}

/** @param {string} body @returns {Array<[string, string]>} */
function declarationList(body) {
  const out = [];
  for (const piece of splitNested(body, ';')) {
    let depth = 0;
    let colon = -1;
    for (let i = 0; i < piece.length; i++) {
      const c = piece[i];
      if (c === '(') depth++;
      else if (c === ')') depth--;
      else if (c === ':' && depth === 0) {
        colon = i;
        break;
      }
    }
    if (colon < 0) continue;
    const prop = piece.slice(0, colon).trim().toLowerCase();
    const value = piece.slice(colon + 1).trim();
    if (prop && value) out.push([prop, value]);
  }
  return out;
}

/**
 * Parse flattened CSS into rules. At-rule wrappers are traversed; keyframes and
 * property registration bodies are not component rules.
 * @param {string} css
 * @returns {Array<{selector: string, declarations: Array<[string, string]>, atRules: string[]}>}
 */
function withoutForcedColors(css) {
  let out = '';
  let i = 0;
  const re = /@media\s*\(\s*forced-colors\s*:\s*active\s*\)\s*\{/g;
  for (let m = re.exec(css); m; m = re.exec(css)) {
    out += css.slice(i, m.index);
    let depth = 1;
    let j = m.index + m[0].length;
    for (; j < css.length && depth; j++) {
      if (css[j] === '{') depth++;
      else if (css[j] === '}') depth--;
    }
    i = j;
    re.lastIndex = j;
  }
  return out + css.slice(i);
}

export function parseCssRules(css) {
  const text = withoutForcedColors(String(css ?? '').replace(/\/\*[\s\S]*?\*\//g, ''));
  const rules = [];
  const scan = (start, end, atRules, layered = false) => {
    let i = start;
    while (i < end) {
      while (i < end && /\s/.test(text[i])) i++;
      if (i >= end) break;
      const open = text.indexOf('{', i);
      const semi = text.indexOf(';', i);
      if (open < 0 || open > end) break;
      if (semi >= 0 && semi < open) {
        i = semi + 1;
        continue;
      }
      const prelude = text.slice(i, open).trim();
      let depth = 1;
      let j = open + 1;
      let quote = '';
      while (j < end && depth) {
        const c = text[j];
        if (quote) {
          if (c === quote && text[j - 1] !== '\\') quote = '';
        } else if (c === '"' || c === "'") quote = c;
        else if (c === '{') depth++;
        else if (c === '}') depth--;
        j++;
      }
      const body = text.slice(open + 1, j - 1);
      const lower = prelude.toLowerCase();
      if (prelude.startsWith('@')) {
        if (!/^@(?:keyframes|-[\w-]+keyframes|property|font-face|page)\b/.test(lower)) {
          const isLayer = /^@layer\s+[\w.-]+\s*$/.test(lower);
          const wrapper = isLayer ? atRules : [...atRules, prelude];
          scan(open + 1, j - 1, wrapper, layered || isLayer);
        }
      } else if (prelude && !/^(?:from|to|\d+(?:\.\d+)?%)$/.test(prelude)) {
        for (const selector of splitNested(prelude, ',')) {
          rules.push({selector, declarations: declarationList(body), atRules, layered});
        }
      }
      i = j;
    }
  };
  scan(0, text.length, []);
  return rules;
}

/** Return the rightmost compound selector, ignoring spaces inside brackets/functions. */
function rightmostCompound(selector) {
  let depth = 0;
  for (let i = selector.length - 1; i >= 0; i--) {
    const c = selector[i];
    if (c === ')' || c === ']') depth++;
    else if (c === '(' || c === '[') depth--;
    else if (depth === 0 && (c === '>' || c === '+' || c === '~' || /\s/.test(c))) {
      return selector.slice(i + 1).trim();
    }
  }
  return selector.trim();
}

/** Remove functional pseudo bodies so positive conditions are not read from negations. */
function stripFunctionalPseudos(text, {keepPositive = false, dropStructural = false} = {}) {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const opening = /^:(not|is|where|has)\(/i.exec(text.slice(i));
    if (opening) {
      const start = i + opening[0].length - 1;
      let depth = 0;
      let body = '';
      i = start;
      // The body keeps its nested parentheses, so a function inside it
      // (`:where(:not(:disabled))`) is still read as one.
      while (i < text.length) {
        const c = text[i];
        if (c === '(') {
          if (depth > 0) body += c;
          depth++;
        } else if (c === ')') {
          if (--depth === 0) break;
          body += c;
        } else if (depth >= 1) body += c;
        i++;
      }
      // `:is()` and `:where()` are positive positions: a state inside them
      // (the `:disabled` of `:is(:disabled, [aria-disabled='true'])`) still
      // conditions the rule, so it stays visible to the condition text.
      // Negations and relational arguments never do.
      // The kept body is read the same way, so a negation nested inside a
      // positive wrapper (`:where(:not(:disabled))`) stays a negation.
      if (keepPositive && /^(?:is|where)$/i.test(opening[1])) {
        // A body that describes other elements (a selector piece carrying a
        // top-level combinator, as StyleX emits `when.ancestor` inside
        // `:where()` on the element's own atomic class) is no state of this
        // element: the fixed census strips the `:where()` wrapper from its
        // atomic conditions wholesale, so the ancestor's `:hover` never
        // conditions what the part reads. `stateSignature` does not pass
        // `dropStructural`: the cascade still needs the ancestor state to
        // keep the conditional rule in its own winner group.
        const structural = dropStructural && selectorListOf(body).some(piece => topLevelCombinator(piece.trim()));
        if (!structural) out += stripFunctionalPseudos(body, {keepPositive, dropStructural});
      }
    } else out += text[i];
  }
  return out;
}

const unquote = value => String(value ?? '').trim().replace(/^['"]|['"]$/g, '');

/**
 * The selector text without its `:where(...)` fragments. The fixed census
 * strips `:where()` wrappers from the atomic condition wholesale — a
 * zero-specificity wrapper is never a state of the rule — so content inside
 * one (the enabled guard's `:not(:disabled, …)`, attribute alternatives)
 * leaves no trace in what the oracle records.
 */
function stripWhere(text) {
  let out = '';
  const source = String(text ?? '');
  for (let i = 0; i < source.length; i++) {
    if (/^:where\(/i.test(source.slice(i))) {
      let depth = 0;
      let quote = '';
      let j = i + 6;
      for (; j < source.length; j++) {
        const c = source[j];
        if (quote) {
          if (c === quote) quote = '';
          continue;
        }
        if (c === '"' || c === "'") quote = c;
        else if (c === '(') depth++;
        else if (c === ')' && --depth === 0) break;
      }
      i = j;
      continue;
    }
    out += source[i];
  }
  return out;
}

/**
 * Scan a compound selector into its simple pieces in order, keeping each
 * piece's verbatim text. Functional pseudo bodies stay glued to their name
 * with their inner whitespace compacted to single spaces. Combinators and
 * stray characters are skipped, so the scanner can read a full selector as
 * well as one compound.
 */
function scanSimplePieces(compound) {
  const pieces = [];
  const source = String(compound ?? '');
  let i = 0;
  const n = source.length;
  const readBalanced = (start, open, close) => {
    let depth = 0;
    let quote = '';
    for (let j = start; j < n; j++) {
      const c = source[j];
      if (quote) {
        if (c === quote && source[j - 1] !== '\\') quote = '';
        continue;
      }
      if (c === '"' || c === "'") quote = c;
      else if (c === open) depth++;
      else if (c === close && --depth === 0) return j + 1;
    }
    return n;
  };
  while (i < n) {
    const c = source[i];
    if (c === '.' || c === '#') {
      let j = i + 1;
      while (j < n && /[\w-]/.test(source[j])) j++;
      pieces.push({kind: c === '.' ? 'class' : 'id', text: source.slice(i, j)});
      i = j;
      continue;
    }
    if (c === '[') {
      const end = readBalanced(i, '[', ']');
      pieces.push({kind: 'attr', text: source.slice(i, end)});
      i = end;
      continue;
    }
    if (c === ':') {
      let j = i + 1;
      if (source[j] === ':') j++;
      const nameStart = j;
      while (j < n && /[\w-]/.test(source[j])) j++;
      const name = source.slice(nameStart, j);
      let end = j;
      if (source[end] === '(') end = readBalanced(end, '(', ')');
      const text = source.slice(i, end).replace(/\s+/g, ' ');
      pieces.push({kind: 'pseudo', text, name, functional: end !== j});
      i = end;
      continue;
    }
    if (/[\w*]/.test(c)) {
      let j = i;
      while (j < n && /[\w*-]/.test(source[j])) j++;
      pieces.push({kind: source.slice(i, j) === '*' ? 'universal' : 'type', text: source.slice(i, j)});
      i = j;
      continue;
    }
    i++;
  }
  return pieces;
}

/**
 * The pseudo pieces a compound or selector carries as the fixed census
 * spells them: every functional pseudo verbatim (`:not(:focus-within)`,
 * `:is(:disabled,[aria-disabled="true"])`, `:has(> …)` with its commas,
 * `:nth-last-child(1 of …)`, `:dir(rtl)`), every simple state pseudo and
 * pseudo-element, and every runtime controller attribute. `:where()` is
 * stripped first, as the fixed extraction strips it. A negation whose body
 * names only classes is a flattened-CSS cascade artifact no atomic rule can
 * carry — the fixed census never records one — so it reads as no condition,
 * as does a negation left empty when its `:where()` body goes.
 */
export function stateFragments(text) {
  const stripped = stripWhere(text);
  const pseudos = [];
  for (const piece of scanSimplePieces(stripped)) {
    if (piece.kind === 'attr') {
      if (!runtimeStateAttribute(piece.text)) continue;
      const attr = /^\[\s*([\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\]\s]+)))?\s*\]$/.exec(piece.text);
      if (attr) pseudos.push(attr[2] ?? attr[3] ?? attr[4] ? `[${attr[1]}="${attr[2] ?? attr[3] ?? attr[4]}"]` : `[${attr[1]}]`);
      continue;
    }
    if (piece.kind !== 'pseudo') continue;
    const name = piece.name.toLowerCase();
    if (!piece.functional) {
      if (/^(?:root|where|is|not|has)$/i.test(name)) continue;
      pseudos.push(piece.text);
      continue;
    }
    if (/^(?:where)$/i.test(name)) continue;
    if (/^not$/i.test(name)) {
      const body = piece.text.slice(piece.text.indexOf('(') + 1, piece.text.lastIndexOf(')')).trim();
      // An emptied `:not()` (its `:where()` body stripped away above) is no
      // condition, and a negation naming a class is the flattened cascade
      // speaking where no atomic rule can carry one. Attribute, type and
      // state negations are the oracle's verbatim condition text.
      if (!body || /\.[a-zA-Z]/.test(body)) continue;
    }
    pseudos.push(piece.text);
  }
  return [...new Set(pseudos)];
}

/**
 * Split condition text into its whitespace-separated pieces without breaking
 * functional pseudo bodies (`:is(a, b)` and `:has(> x)` carry inner spaces
 * and commas). Brackets, parentheses and strings protect their content.
 */
function splitCondPieces(text) {
  const pieces = [];
  let cur = '';
  let depth = 0;
  let quote = '';
  for (const c of String(text ?? '')) {
    if (quote) {
      cur += c;
      if (c === quote) quote = '';
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      cur += c;
      continue;
    }
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    if (depth === 0 && /\s/.test(c)) {
      if (cur) pieces.push(cur);
      cur = '';
      continue;
    }
    cur += c;
  }
  if (cur) pieces.push(cur);
  return pieces;
}

/**
 * Turn the rightmost selector compound into the fixed editor's condition text:
 * positive data attributes first (`variant=primary`), then the state pieces
 * as the fixed census spells them. Internal modifier classes are not theming
 * conditions.
 */
export function conditionFromCompound(compound) {
  const attrs = [];
  const pseudos = stateFragments(compound);
  // Positive attribute selectors are resting equalities the element carries,
  // read as `name=value` pieces — never the runtime-state attributes, which
  // are states of the rule. Attribute selectors inside functional pseudo
  // bodies stay inside their verbatim fragments.
  for (const piece of scanSimplePieces(stripWhere(compound))) {
    if (piece.kind !== 'attr' || runtimeStateAttribute(piece.text)) continue;
    const match = /^\[\s*(?:data-)?([a-zA-Z][\w-]*)(?:\s*=\s*([^\]]+?))?\s*\]$/.exec(piece.text);
    if (!match) continue;
    const name = match[1].replace(/^data-/, '');
    const value = unquote(match[2]);
    attrs.push(value ? `${name}=${value}` : name);
  }
  const attrGroup = [...new Set(attrs)].join(',');
  return [...new Set([...(attrGroup ? [attrGroup] : []), ...pseudos])].join(' ') || 'always';
}

/** Split a selector into compounds and combinators, keeping functional pseudo bodies intact. */
function selectorParts(selector) {
  // Split at top-level combinators only. Functional pseudo bodies keep their
  // whitespace and inner selectors: compoundPieces reads them depth-aware, and
  // dropping them here would turn `:not(...)` exclusions into unconditional
  // matches during structural filtering.
  const parts = [];
  let cur = '';
  let depth = 0;
  let quote = '';
  const flush = () => {
    if (cur.trim()) parts.push(cur.trim());
    cur = '';
  };
  for (const c of selector.trim()) {
    if (quote) {
      cur += c;
      if (c === quote) quote = '';
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      cur += c;
      continue;
    }
    if (c === '(' || c === '[') {
      depth++;
      cur += c;
      continue;
    }
    if (c === ')' || c === ']') {
      depth--;
      cur += c;
      continue;
    }
    if (depth === 0 && (c === '>' || c === '+' || c === '~')) {
      flush();
      if (parts.at(-1) === ' ') parts.pop();
      parts.push(c);
      continue;
    }
    if (depth === 0 && /\s/.test(c)) {
      flush();
      if (parts.length && ![' ', '>', '+', '~'].includes(parts.at(-1))) parts.push(' ');
      continue;
    }
    cur += c;
  }
  flush();
  if (parts.at(-1) === ' ') parts.pop();
  return parts;
}

/**
 * Attributes that only a runtime controller writes, after mount: the touch
 * press controller's `data-astryx-press` arms (and the Vue press hold), the
 * reorder glide's `data-astryx-cell-gliding` / `data-astryx-row-gliding`,
 * a travelling row's `data-astryx-travelling`, a menu press's
 * `data-astryx-menu-press-lit` and a pinned cell's carry
 * `data-astryx-table-pinned`. Server markup never carries them, so they are
 * states of a rule, as pseudo-classes are, never structure the rendered
 * element lacks. The fixed stylesheet compiles each into a StyleX condition
 * selector on a class the element always carries
 * (`.x…[data-astryx-press="fading"]`), which the fixed census reads as the
 * part's conditional declarations.
 */
const RUNTIME_STATE_ATTRIBUTES = new Set([
  'data-astryx-press',
  'data-astryx-press-held',
  'data-astryx-cell-gliding',
  'data-astryx-row-gliding',
  'data-astryx-travelling',
  'data-astryx-menu-press-lit',
  'data-astryx-table-pinned',
]);

/** True when an attribute selector piece names a runtime-only state attribute. */
function runtimeStateAttribute(piece) {
  const name = /^\[\s*([\w-]+)/.exec(piece)?.[1]?.toLowerCase();
  return Boolean(name && RUNTIME_STATE_ATTRIBUTES.has(name));
}

function attributeMatches(node, body) {
  const match = /^\s*([\w-]+)(?:\s*([~|^$*]?=)\s*(?:"([^"]*)"|'([^']*)'|([^\]]+)))?\s*$/.exec(body);
  if (!match) return true;
  const name = match[1].toLowerCase();
  const actual = node.attrs?.[name] ?? node.attrs?.[`data-${name}`];
  if (actual == null) return false;
  if (!match[2]) return true;
  const expected = (match[3] ?? match[4] ?? match[5] ?? '').trim();
  const value = String(actual);
  switch (match[2]) {
    case '=': return value === expected;
    case '~=': return value.split(/\s+/).includes(expected);
    case '|=': return value === expected || value.startsWith(`${expected}-`);
    case '^=': return value.startsWith(expected);
    case '$=': return value.endsWith(expected);
    case '*=': return value.includes(expected);
    default: return true;
  }
}

/**
 * Split a compound selector into its simple pieces at top level, keeping
 * functional pseudo bodies intact. Pieces are type selectors, classes,
 * attributes, pseudos, or the universal selector.
 * @param {string} compound
 * @returns {string[]}
 */
function compoundPieces(compound) {
  const pieces = [];
  let cur = '';
  let depth = 0;
  let quote = '';
  for (const c of compound) {
    if (quote) {
      cur += c;
      if (c === quote) quote = '';
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      cur += c;
      continue;
    }
    if (depth === 0 && (c === '.' || c === ':' || c === '[')) {
      if (cur) pieces.push(cur);
      cur = c;
      if (c === '[') depth++;
      continue;
    }
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    cur += c;
  }
  if (cur) pieces.push(cur);
  return pieces.filter(Boolean);
}

/** Split a functional pseudo's argument into its comma-separated selector list. */
function selectorListOf(body) {
  return splitNested(body, ',');
}

/** True when a selector carries a combinator outside brackets and functions. */
function topLevelCombinator(selector) {
  let depth = 0;
  let quote = '';
  for (const c of selector) {
    if (quote) {
      if (c === quote) quote = '';
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    else if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (depth === 0 && (c === '>' || c === '+' || c === '~' || /\s/.test(c))) return true;
  }
  return false;
}

/**
 * Match one compound against the element, honoring negation and matching
 * pseudos. `:not(...)` excludes what its argument matches, `:is(...)` and
 * `:where(...)` require their argument to match: dropping them, the census
 * credited negated fallback rules (a text color fallback written as
 * `:not(:where([data-color='primary'], …))`) to elements the browser never
 * paints with them. State and structural pseudos stay census conditions or
 * potential positions, never reasons a part cannot carry the rule. Inside a
 * negation they are indeterminate instead: an element only drops out of
 * `:not(...)` when the argument definitely matches (classes, attributes,
 * types), since a state the element can be outside of never excludes it.
 */
function compoundMatches(node, compound, inNegation = false) {
  if (!node || !node.tag || node.tag === '#text' || node.tag === '#root') return false;
  const rest = compound.trim();
  if (!rest) return true;
  if (rest === '*') return true;
  for (const piece of compoundPieces(rest)) {
    if (piece === '*') continue;
    if (/^[a-zA-Z][\w-]*/.test(piece) && !piece.startsWith(':')) {
      const type = /^[a-zA-Z][\w-]*/.exec(piece)?.[0];
      if (type && node.tag !== type.toLowerCase()) return false;
      continue;
    }
    if (piece.startsWith('.')) {
      if (!node.cls.includes(piece.slice(1))) return false;
      continue;
    }
    if (piece.startsWith('[')) {
      if (runtimeStateAttribute(piece)) {
        // A runtime controller's attribute is a state, as a pseudo-class is:
        // a potential position positive, indeterminate inside a negation.
        if (inNegation) return false;
        continue;
      }
      if (!attributeMatches(node, piece.slice(1, -1))) return false;
      continue;
    }
    if (piece.startsWith('::')) {
      // A pseudo-element is no part of what the element itself matches; in a
      // negation it keeps the argument indeterminate.
      if (inNegation) return false;
      continue;
    }
    if (piece.startsWith(':')) {
      const functional = /^:(not|is|where|has)\((.*)\)$/is.exec(piece);
      if (!functional) {
        // A state or structural pseudo the census does not evaluate. Positive,
        // it stays a potential position; negated, it makes the argument
        // indeterminate, so the element is never excluded by it.
        if (inNegation) return false;
        continue;
      }
      const [, kind, body] = functional;
      // A negation's argument is read in the opposite mode: the element drops
      // out of `:not(X)` only when X definitely matches, and it definitely
      // matches `:not(X)` only when X cannot match. Reading the argument in
      // the caller's mode made `:where(:not(:disabled))` exclude every
      // element (a positive `:disabled` is a potential position), which hid
      // every enabled-guarded hover and press rule from the census.
      const innerNegation = kind.toLowerCase() === 'not' ? !inNegation : inNegation;
      const inner = selectorListOf(body).map(selector => {
        const trimmed = selector.trim();
        // A selector carrying a top-level combinator describes structure the
        // small matcher does not read: a potential position when possible
        // matches are asked for, indeterminate when definite ones are.
        if (topLevelCombinator(trimmed)) return {structural: true, matches: !innerNegation};
        return {structural: false, matches: compoundMatches(node, trimmed, innerNegation)};
      });
      if (kind === 'not') {
        for (const item of inner) if (item.matches) return false;
      } else if (kind === 'is' || kind === 'where') {
        if (!inner.some(item => item.matches)) return false;
      } else if (inNegation) return false;
      // :has() describes descendants, never a reason the element cannot carry the rule.
    }
  }
  return true;
}

function previousElement(node) {
  const siblings = node.parent?.children ?? [];
  const index = siblings.indexOf(node);
  for (let i = index - 1; i >= 0; i--) if (siblings[i].tag !== '#text') return siblings[i];
  return null;
}

function previousElements(node) {
  const siblings = node.parent?.children ?? [];
  const index = siblings.indexOf(node);
  return siblings.slice(0, index).filter(item => item.tag !== '#text').reverse();
}

/** Small structural selector match used to keep shared Vue BEM classes component-scoped. */
function selectorMatchesNode(selector, node) {
  const parts = selectorParts(selector);
  if (!parts.length) return true;
  let index = parts.length - 1;
  let current = node;
  if (!compoundMatches(current, parts[index])) return false;
  index--;
  while (index >= 0) {
    const combinator = parts[index--];
    const left = parts[index--];
    if (!left) return false;
    if (combinator === '>') {
      current = current.parent;
      if (!compoundMatches(current, left)) return false;
    } else if (combinator === '+') {
      current = previousElement(current);
      if (!compoundMatches(current, left)) return false;
    } else if (combinator === '~') {
      current = previousElements(current).find(candidate => compoundMatches(candidate, left));
      if (!current) return false;
    } else {
      let ancestor = current.parent;
      while (ancestor && !compoundMatches(ancestor, left)) ancestor = ancestor.parent;
      if (!ancestor) return false;
      current = ancestor;
    }
  }
  return true;
}

/** Selector specificity as [ids, classes, types], with `:is/:not/:has` and `:where` read as CSS does. */
export function selectorSpecificity(selector) {
  const total = [0, 0, 0];
  const add = value => { for (let i = 0; i < 3; i++) total[i] += value[i]; };
  const maxOf = list => {
    let best = [0, 0, 0];
    for (const item of list) {
      const value = selectorSpecificity(item);
      if (value[0] > best[0] || (value[0] === best[0] && (value[1] > best[1] || (value[1] === best[1] && value[2] > best[2])))) best = value;
    }
    return best;
  };
  for (const part of selectorParts(selector)) {
    if (part === ' ' || part === '>' || part === '+' || part === '~') continue;
    let pseudoElement = false;
    for (const piece of compoundPieces(part)) {
      if (piece === '*' || !piece) continue;
      // `::name` arrives as `:` then `:name`: the pair is one pseudo-element.
      if (piece === ':') {
        pseudoElement = true;
        continue;
      }
      if (pseudoElement) {
        pseudoElement = false;
        total[2]++;
        continue;
      }
      if (piece.startsWith('#')) total[0]++;
      else if (piece.startsWith('.') || piece.startsWith('[')) total[1]++;
      else if (piece.startsWith('::')) total[2]++;
      else if (piece.startsWith(':')) {
        const functional = /^:([\w-]+)\((.*)\)$/s.exec(piece);
        const name = (functional?.[1] ?? piece.slice(1)).toLowerCase();
        if (name === 'where') continue;
        if (name === 'is' || name === 'not' || name === 'has' || name === 'matches') add(maxOf(selectorListOf(functional?.[2] ?? '')));
        else if (/^nth-(?:last-)?child$/.test(name) && /\sof\s/i.test(functional?.[2] ?? '')) {
          total[1]++;
          add(maxOf(selectorListOf(functional[2].replace(/^[\s\S]*?\sof\s/i, ''))));
        } else if (/^(?:before|after|first-line|first-letter)$/.test(name)) total[2]++;
        else total[1]++;
      } else total[2]++;
    }
  }
  return total;
}

/**
 * The states a selector is read under, anywhere in it: every positive
 * pseudo-class and pseudo-element and every runtime controller attribute.
 * Two declarations compete in the cascade only under the same states.
 */
function stateSignature(selector) {
  // The same fragments the condition text records, read over the whole
  // selector: ancestor states condition the rule as much as the element's
  // own. Quotes normalize so a single-quoted and a double-quoted spelling of
  // one attribute selector sign the same states.
  return [...new Set(stateFragments(selector).map(piece => piece.replace(/'/g, '"')))].sort().join('');
}

/**
 * The declarations the cascade can apply to an element: one per property for
 * each state and at-rule context, the winner by importance, layer,
 * specificity and order. The fixed census reads StyleX atomic classes, where
 * the merge already kept one value per property (a later style replaces an
 * earlier one wholesale), so a Vue rule another matching rule always beats
 * under the same states (a base padding an icon-only size replaces) is no
 * declaration the element draws with.
 */
export function cascadeWinners(decls) {
  const rank = decl => {
    const important = /!\s*important\s*$/i.test(String(decl.raw ?? '')) ? 1 : 0;
    const specificity = decl.specificity ?? selectorSpecificity(decl.selector ?? '');
    return [important, decl.layered === false ? 1 : 0, ...specificity, decl.order ?? 0];
  };
  const beats = (a, b) => {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i];
    return false;
  };
  const groups = new Map();
  const entries = decls.map(decl => {
    const entry = {decl, ranked: rank(decl), at: new Set(decl.atRules ?? [])};
    const key = `${decl.prop}\u0000${stateSignature(decl.selector ?? '')}`;
    (groups.get(key) ?? groups.set(key, []).get(key)).push(entry);
    return entry;
  });
  // A declaration is dead when another one under the same states beats it and
  // applies wherever it does: its at-rule conditions (media, supports) are a
  // subset of the loser's. A higher rule outside a media query beats the
  // query's variant too; a variant only a query applies survives its base.
  // Two declarations of one property written inside the SAME rule are never
  // competitors: they are a progressive-enhancement pair (the Vue port's
  // firstThatWorks spelling — `max-width: …100vw…` then `max-width:
  // …100vi…` — where the browser keeps the last one it supports). The fixed
  // census reads the StyleX atomic rule body textually and records both, so
  // both survive here exactly as the oracle records them.
  const dead = new Set();
  for (const list of groups.values()) {
    for (const loser of list) {
      for (const winner of list) {
        if (winner === loser || !beats(winner.ranked, loser.ranked)) continue;
        if (winner.decl.rule != null && winner.decl.rule === loser.decl.rule) continue;
        if ([...winner.at].every(rule => loser.at.has(rule))) {
          dead.add(loser.decl);
          break;
        }
      }
    }
  }
  return entries.filter(entry => !dead.has(entry.decl)).map(entry => entry.decl);
}

/**
 * Index flattened Vue semantic component CSS by the rightmost class in every
 * selector. Each declaration has the fixed census shape `{prop, cond, raw}`.
 * @param {string} css
 * @returns {Map<string, Array<{prop: string, cond: string, raw: string, selector: string}>>}
 */
export function createSemanticRuleIndex(css) {
  const index = new Map();
  const classOf = text => [...text.matchAll(/\.(-?[_a-zA-Z]+[_a-zA-Z0-9-]*)/g)].map(match => match[1]);
  // A negated data attribute the same class selects on positively elsewhere
  // (`:not([data-checked])` beside `[data-checked='checked']`) is the
  // flattened stylesheet's encoding of the upstream atomic model's variant
  // class selection: the fixed extraction renders the unchecked instance
  // carrying its own unconditional class, so the negation is never a
  // condition piece there. A negated attribute no rule on the class selects
  // on positively (`:not([data-expansion-panel])`, `:not([popover])`) is a
  // foreign-marker reading the oracle does record, so it stays.
  const positiveAttributes = new Map();
  const rules = [...parseCssRules(css)];
  for (const rule of rules) {
    const compound = rightmostCompound(rule.selector);
    const classes = classOf(stripFunctionalPseudos(compound));
    const cls = classes.at(-1) ?? classOf(compound).at(-1);
    if (!cls || !cls.startsWith('astryx-')) continue;
    const vocab = positiveAttributes.get(cls) ?? new Set();
    for (const piece of scanSimplePieces(stripWhere(compound))) {
      if (piece.kind !== 'attr') continue;
      const match = /^\[\s*(?:data-)?([a-zA-Z][\w-]*)(?:\s*=\s*([^\]]+?))?\s*\]$/.exec(piece.text);
      if (match) vocab.add(match[1]);
    }
    positiveAttributes.set(cls, vocab);
  }
  const dropOwnStateNegations = (cond, vocab) => {
    if (!vocab?.size || !cond.includes(':not([')) return cond;
    const pieces = splitCondPieces(cond).filter(piece => {
      const match = /^:not\(\[\s*(?:data-)?([a-zA-Z][\w-]*)(?:\s*=[^\]]*)?\]\)$/.exec(piece.replace(/\s+/g, ''));
      return !match || !vocab.has(match[1]);
    });
    return pieces.join(' ') || 'always';
  };
  let order = 0;
  let ruleId = 0;
  for (const rule of rules) {
    const compound = rightmostCompound(rule.selector);
    // The element's own classes, never one named inside a functional pseudo:
    // `.astryx-dialog:not(.astryx-dialog__inline)` belongs to every dialog
    // that is not inline, so indexing it under the negated class handed the
    // rule only to the elements it excludes.
    const classes = classOf(stripFunctionalPseudos(compound));
    const cls = classes.at(-1) ?? classOf(compound).at(-1);
    if (!cls || !cls.startsWith('astryx-')) continue;
    const cond = dropOwnStateNegations(conditionFromCompound(compound), positiveAttributes.get(cls));
    const list = index.get(cls) ?? [];
    // One identity per flattened rule, so the cascade pass can tell a pair
    // of same-property declarations written inside one rule (a progressive
    // enhancement pair) from two competing rules' declarations.
    const id = ruleId++;
    for (const [prop, raw] of rule.declarations) {
      list.push({prop, cond, raw, selector: rule.selector, order: order++, atRules: rule.atRules ?? [], layered: rule.layered !== false, rule: id});
    }
    index.set(cls, list);
  }
  return index;
}

/** Parse HTML into a small tree sufficient for SSR catalog census. */
export function parseHtml(html) {
  const root = {tag: '#root', attrs: {}, cls: [], children: [], text: '', parent: null};
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<\/[^>]+>|<[^>]+>|[^<]+/gi;
  for (const match of String(html ?? '').matchAll(re)) {
    const piece = match[0];
    if (!piece || piece.startsWith('<!--') || /^<!doctype/i.test(piece)) continue;
    if (piece[0] !== '<') {
      const text = piece.replace(/\s+/g, ' ');
      if (text.trim()) {
        const top = stack.at(-1);
        top.children.push({tag: '#text', attrs: {}, cls: [], children: [], text, parent: top});
      }
      continue;
    }
    if (/^<\//.test(piece)) {
      const tag = piece.slice(2, -1).trim().toLowerCase();
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tag === tag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }
    const selfClose = /\/\s*>$/.test(piece);
    const body = piece.replace(/^</, '').replace(/\/?>$/, '').trim();
    const nameMatch = /^[a-zA-Z][\w:-]*/.exec(body);
    if (!nameMatch) continue;
    const tag = nameMatch[0].toLowerCase();
    if (tag === 'script' || tag === 'style') {
      if (!selfClose) {
        const close = new RegExp(`</${tag}>`, 'i');
        // The regex stream cannot rewind; SSR component markup does not use nested
        // raw-text elements. Treat the opener as an element and its closer normally.
      }
    }
    const attrs = {};
    const rest = body.slice(nameMatch[0].length);
    for (const attr of rest.matchAll(/([:@\w.-]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|[^\s"'>]+))?/g)) {
      // A bare attribute is the empty string in HTML, never its own name:
      // `<input value>` carries no text, so a census that reads it as the
      // literal word "value" invents a pair no rendering shows.
      attrs[attr[1].toLowerCase()] = attr[3] ?? attr[4] ?? attr[5] ?? '';
    }
    const cls = [...new Set(String(attrs.class ?? '').split(/\s+/).filter(Boolean))];
    const node = {tag, attrs, cls, children: [], text: '', parent: stack.at(-1)};
    stack.at(-1).children.push(node);
    if (!selfClose && !VOID.has(tag)) stack.push(node);
  }
  return root;
}

/** Expand `<input>` into the fixed census's value/placeholder text probes. */
export function expandInputMarkup(html) {
  return String(html ?? '').replace(/<input\b([^>]*)>/gi, (all, attrs) => {
    const read = name => new RegExp(`${name}=["']([^"']*)["']`, 'i').exec(attrs)?.[1];
    const value = read('value');
    const placeholder = read('placeholder');
    if (!value && !placeholder) return all;
    const cls = /class=/.test(attrs) ? '' : ' class=""';
    if (value) return `<span class="astryx-input-value${cls}" data-input-value>${value}</span>${all.replace(/value=["'][^"']*["']/i, 'value=""')}`;
    return `<span class="astryx-input-placeholder${cls}" data-input-placeholder>${placeholder}</span>${all}`;
  });
}

const attrKey = key => key.replace(/^data-/, '');
const ownKeys = object => Object.keys(object ?? {});

/**
 * The atomic pieces of a condition text: whitespace-split first (functional
 * pseudo bodies keep their inner spaces), then the attribute groups split at
 * their commas. State pieces (`:hover`, `:is(…)`, `[data-astryx-press]`)
 * never split at commas — theirs live inside the functional body.
 */
function condPiecesAll(text) {
  const out = [];
  for (const piece of splitCondPieces(text)) {
    if (piece.includes('(') || piece.startsWith(':') || piece.startsWith('[')) {
      out.push(piece);
      continue;
    }
    for (const item of piece.split(',').filter(Boolean)) out.push(item);
  }
  return out;
}

/** Match positive equality conditions against data attributes; pseudos are state reads, not mismatches. */
export function conditionApplies(cond, attrs = {}) {
  for (const piece of condPiecesAll(cond)) {
    if (statePiece(piece)) continue;
    const eq = piece.indexOf('=');
    if (eq < 0) continue;
    const name = piece.slice(0, eq);
    const value = piece.slice(eq + 1);
    if (attrs[name] !== value) return false;
  }
  return true;
}

/** A condition piece that names a state (a pseudo, a runtime controller attribute), not a resting equality. */
function statePiece(piece) {
  return piece.startsWith(':') || piece.startsWith('[');
}

/** True when a condition carries any state piece. */
function stateCondition(cond) {
  return condPiecesAll(cond).some(piece => piece.includes(':') || piece.startsWith('['));
}

/** True when a declaration is usable as the element's resting paint. */
function restingPaint(decl, attrs) {
  return !stateCondition(decl.cond) && conditionApplies(decl.cond, attrs);
}

/** Resolve non-public custom-property references in a declaration stream. */
function expandDeclarations(decls, env, publicTokens = null) {
  const expand = raw => {
    let out = String(raw ?? '');
    for (let depth = 0; depth < 8; depth++) {
      const next = out.replace(/var\((--[\w-]+)\)/g, (all, name) => {
        const isPublic = publicTokens ? publicTokens.has(name) : !isPrivateToken(name);
        return !isPublic && env[name] != null ? env[name] : all;
      });
      if (next === out) break;
      out = next;
    }
    return out;
  };
  return decls.map(decl => ({...decl, raw: expand(decl.raw), sourceRaw: decl.raw}));
}

function firstPaint(decls, prop, attrs, {allowPseudo = false} = {}) {
  // Later semantic rules override earlier base rules in Vue's flattened CSS.
  for (const decl of [...decls].reverse()) {
    if (decl.prop !== prop) continue;
    if (!conditionApplies(decl.cond, attrs)) continue;
    if (!allowPseudo && stateCondition(decl.cond)) continue;
    if (/^(?:none|transparent|initial|inherit|unset)$/i.test(decl.raw)) continue;
    return decl;
  }
  return null;
}

function backgroundPaint(decls, attrs) {
  const color = firstPaint(decls, 'background-color', attrs);
  if (color) return color;
  const image = firstPaint(decls, 'background-image', attrs);
  if (image && /gradient\(/i.test(image.raw)) return {...image, prop: 'background-color'};
  const background = firstPaint(decls, 'background', attrs);
  if (background && !/^(?:none|transparent)$/i.test(background.raw)) return {...background, prop: 'background-color'};
  return null;
}

function emptyPart() {
  return {own: {}, at: {}, inside: {}, attrs: {}, contains: [], tags: [], innerCorners: []};
}

function note(table, prop, cond, tokens, value) {
  const row = (table[prop] ??= {tokens: {}, values: []});
  const text = String(value ?? '');
  const shown = text.length > 80 ? `${text.slice(0, 80)}...` : text;
  for (const token of tokens) addSet((row.tokens[token] ??= []), cond);
  // The fixed census carries `values` as a flat list of distinct written
  // values; conditions live on the token reads.
  if (!row.values.includes(shown)) row.values.push(shown);
}

function kebabName(name) {
  return String(name ?? '').replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

function isPrivateToken(token) {
  return /^--(?:_|x-)/.test(String(token ?? ''));
}

/**
 * Theme tokens read by a declaration. Variables that are not public theme
 * tokens are expanded through the inherited custom-property environment, the
 * fixed extractor's expand/resolvePrivate step. `publicTokens` is the exact
 * tokenDefaults key set when the real catalog supplies it; synthetic extraction
 * fixtures may omit it, in which case every non-private variable reads as a
 * token as before.
 */
function publicTokenReads(value, env, publicTokens = null, seen = new Set(), depth = 0) {
  const out = new Set();
  for (const token of tokenMentions(value)) {
    const isPublic = publicTokens ? publicTokens.has(token) : !isPrivateToken(token);
    if (isPublic) {
      out.add(token);
      continue;
    }
    const inner = env?.[token];
    if (inner != null && depth < 8 && !seen.has(token)) {
      for (const nested of publicTokenReads(inner, env, publicTokens, new Set([...seen, token]), depth + 1)) out.add(nested);
    }
  }
  return [...out];
}

function mergeConditions(...conditions) {
  const attrs = [];
  const pseudos = [];
  for (const condition of conditions) {
    if (!condition || condition === 'always') continue;
    for (const piece of condPiecesAll(condition)) {
      if (piece.includes(':') || piece.startsWith('[')) {
        if (!pseudos.includes(piece)) pseudos.push(piece);
      } else if (!attrs.includes(piece)) attrs.push(piece);
    }
  }
  return [...(attrs.length ? [attrs.join(',')] : []), ...pseudos].join(' ') || 'always';
}

function frameTargets(frame) {
  if (!frame) return [];
  if (frame.all?.length) return frame.all;
  return frame.target ? [frame.target] : [];
}

function addSet(list, value) {
  if (!list.includes(value)) list.push(value);
}

/**
 * The element's classes as the DOM reads them: the class attribute is a set
 * of tokens, so `class="a a"` is one class (classList and every selector
 * see it once). Counting a repeated token twice made one element look like
 * two side-by-side parts.
 */
function classesOf(node) {
  return [...new Set(String(node?.attrs?.class ?? '').split(/\s+/).filter(Boolean))];
}

function variantAttrs(attrs) {
  return Object.fromEntries(Object.entries(attrs)
    .filter(([key]) => key.startsWith('data-') && !key.startsWith('data-astryx'))
    .map(([key, value]) => [attrKey(key), value]));
}

/**
 * Extract the census from one or more rendered Vue catalog HTML documents.
 * `targetNames` are keys such as `button` and `app-shell-header` from the
 * generated theme-target metadata. `targetRows` are the generated metadata
 * rows; when present, census attrs are filtered to each target's declared
 * visual props and runtime states, as the fixed editor's walkMarkup does: the
 * rendered attribute name (`data-<name>`) must equal a declared name as the
 * metadata spells it, so a camelCase declaration (`isPressed`,
 * `chevronPosition`) never matches its kebab attribute there, and a target
 * that declares nothing records no attribute.
 *
 * An element can carry several target classes (an app shell's side nav is a
 * LayoutPanel too): the fixed census credits every carried target with the
 * element's own declarations, tags, attrs and containment, and descendants
 * inherit the full set. `target` (the first in class order) remains the paint
 * attribution, as upstream.
 *
 * @param {{html: string | string[], css: string, targetNames: Iterable<string>, targetRows?: Array<{key: string, props?: string[], states?: string[]}>, tokenNames?: Iterable<string>, expandInputs?: boolean}} input
 * @returns {{map: Record<string, any>, pairs: Array<any>, rendered: number}}
 */
/**
 * The custom properties a stylesheet's `@keyframes` move. One is a runtime
 * channel, never a static value: the press strength `--astryx-press-alpha`
 * animates 1 → 0 over the release, so the `calc(var(--astryx-press-alpha) *
 * 100%)` in a press paint reads the frame's number, not the resting 0. The
 * fixed extraction never resolves it either — no static write exists in the
 * fixed compiled stylesheet (`default: null` in the press arms) — so a Vue
 * static write of the resting value must not enter the custom-property
 * environment, or the channel collapses to `calc(0 * 100%)` where the oracle
 * keeps `calc(var(--x-…) * 100%)`.
 */
function keyframeMovedProperties(css) {
  const out = new Set();
  // Comments and strings blank to spaces of the same length, so a brace or a
  // custom-property spelling inside one never shifts a boundary or reads as
  // a write.
  const text = String(css ?? '').replace(/\/\*[\s\S]*?\*\/|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, match => ' '.repeat(match.length));
  const re = /@(?:-[\w-]+-)?keyframes\s+[\w-]+\s*\{/g;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    let depth = 1;
    let j = m.index + m[0].length;
    const start = j;
    for (; j < text.length && depth; j++) {
      if (text[j] === '{') depth++;
      else if (text[j] === '}') depth--;
    }
    for (const inner of text.slice(start, j - 1).matchAll(/(--[\w-]+)\s*:/g)) out.add(inner[1]);
    re.lastIndex = j;
  }
  return out;
}

export function extractVueCensus({html, css, targetNames, targetRows, tokenNames, expandInputs = true}) {
  // Native input value/placeholder attributes are read directly below. The
  // old expandInputs pre-pass is retained in the signature for call-site
  // compatibility, but no fake spans are inserted.
  void expandInputs;
  const targets = new Set([...targetNames].map(String));
  const publicTokens = tokenNames ? new Set([...tokenNames].map(String)) : null;
  const classTarget = new Map([...targets].map(name => [`astryx-${name}`, name]));
  const declared = targetRows ? new Map() : null;
  for (const row of targetRows ?? []) {
    const key = String(row.key);
    const cur = (declared.get(key) ?? {props: new Set(), states: new Set()});
    for (const prop of row.props ?? []) cur.props.add(String(prop));
    for (const state of row.states ?? []) cur.states.add(String(state));
    declared.set(key, cur);
  }
  const runtimeChannels = keyframeMovedProperties(css);
  const rules = createSemanticRuleIndex(css);
  const documents = (Array.isArray(html) ? html : [html]).map(parseHtml);
  const map = {};
  const pairs = [];
  const pairByKey = new Map();
  let rendered = 0;
  const lined = new Set();

  const part = key => (map[key] ??= emptyPart());
  const targetsOf = node => classesOf(node).map(cls => {
    const named = classTarget.get(cls);
    if (named) return named;
    // Syntax-token spans are themeable census parts in the fixed catalog even
    // though no component registers them through themeProps metadata.
    const bare = cls.startsWith('astryx-') ? cls.slice(7) : '';
    return /^token-(?:keyword|string|comment|number|function|type|tag|attribute|property|operator|constant|punctuation|variable)$/.test(bare) ? bare : null;
  }).filter(Boolean);
  const metadataFor = keys => {
    const props = new Set();
    const states = new Set();
    for (const key of keys) {
      const row = declared?.get(key);
      for (const prop of row?.props ?? []) props.add(prop);
      for (const state of row?.states ?? []) states.add(state);
    }
    return {props, states};
  };

  const whenOf = (...conditions) => {
    const out = [];
    for (const condition of conditions) {
      for (const piece of condPiecesAll(condition)) {
        if (piece.includes(':') || piece.startsWith('[') || !piece.includes('=')) continue;
        const at = piece.indexOf('=');
        const item = `${piece.slice(0, at)}:${piece.slice(at + 1)}`;
        if (!out.includes(item)) out.push(item);
      }
    }
    return out.length ? out.join(' ') : null;
  };

  const addPair = (target, fg, bg, sample, frame) => {
    if (!target || !fg || !bg) return;
    const fgKey = `${fg.target}:${fg.tokens.join('+') || fg.raw}`;
    const bgKey = `${bg.target}:${bg.tokens.join('+') || bg.raw}`;
    const key = `${target}|${fgKey}|${bgKey}`;
    const within = new Set();
    for (let at = frame; at; at = at.parent) {
      for (const holder of frameTargets(at)) if (holder !== target) within.add(holder);
    }
    const existing = pairByKey.get(key);
    if (existing) {
      for (const holder of within) addSet(existing.within, holder);
      return;
    }
    const pair = {
      text: target,
      fg: {target: fg.target, tokens: [...fg.tokens], raw: fg.raw},
      bg: {target: bg.target, tokens: [...bg.tokens], raw: bg.raw},
      sample: sample.slice(0, 30),
      within: [...within],
    };
    const when = whenOf(fg.cond, bg.cond);
    if (when) pair.when = when;
    pairByKey.set(key, pair);
    pairs.push(pair);
  };

  const processDocument = root => {
    const rootFrame = {
      parent: null, env: {}, target: null, all: [], fg: null, bg: null,
      cond: '', owns: false, input: false, kids: [], seenParts: null,
    };

    const processChildren = (node, frame) => {
      for (const child of node.children ?? []) {
        if (child.tag === '#text') {
          const sample = (child.text ?? '').trim();
          if (sample && frame.target && frame.fg && frame.bg && !/^skip to/i.test(sample)) {
            addPair(frame.target, frame.fg, frame.bg, sample, frame);
          }
          continue;
        }
        processElement(child, frame);
      }
    };

    const processElement = (node, parent) => {
      const cls = classesOf(node);
      const carried = targetsOf(node);
      const ownsTarget = carried.length > 0;
      const target = carried[0] ?? parent.target;
      const all = ownsTarget ? carried : parent.all;
      if (ownsTarget) rendered++;

      const visualAttrs = variantAttrs(node.attrs);
      let dataAttrs = visualAttrs;
      const meta = ownsTarget ? metadataFor(carried) : {props: new Set(), states: new Set()};
      if (declared && ownsTarget) {
        const allowed = new Set([...meta.props, ...meta.states]);
        dataAttrs = Object.fromEntries(Object.entries(visualAttrs).filter(([key]) => allowed.has(key)));
      }
      const ownState = Object.keys(dataAttrs).some(key => meta.states.has(key));
      const context = [];
      if (!ownState) {
        for (const key of ['aria-current', 'aria-pressed']) {
          const value = node.attrs[key];
          if (value && value !== 'false') context.push(`${key}=${value}`);
        }
      }
      // The fixed walkMarkup keys every reading by the exact data-attribute
      // combination of the catalog instance that carries the part: the
      // declared visual props and runtime states the element renders, then
      // the aria context. The Vue cascadeWinner pass already drops each
      // declaration a variant modifier replaces on this element (the loser
      // no more paints it than StyleX's absent losing atomic class paints
      // the fixed one), so what survives genuinely is this instance's paint
      // and the instance's attributes are its true condition. Keying without
      // them collapsed every variant onto one `always` row, where the
      // first-written value hid the rest (a status border color never
      // reached the at table).
      const cond0 = ownsTarget
        ? [...Object.entries(dataAttrs).map(([key, value]) => `${key}=${value}`), ...context].join(',')
        : parent.cond;

      const decls = cascadeWinners(cls.flatMap(name => rules.get(name) ?? [])
        .filter(decl => selectorMatchesNode(decl.selector, node)))
        // Cascade order is stylesheet order, not the order classes happen to
        // sit on the element: a later `color: inherit` beats an earlier token
        // paint even when its class name sorts first on the node.
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      const env = {...parent.env};
      for (const decl of decls) {
        if (decl.prop.startsWith('--') && !runtimeChannels.has(decl.prop) && restingPaint(decl, visualAttrs)) env[decl.prop] = decl.raw;
      }
      const expanded = expandDeclarations(decls, env, publicTokens);

      const empty = !(node.children ?? []).length;
      const paints = decl =>
        decl.cond === 'always' &&
        /^(?:background(?:-color)?|border(?:-[a-z-]+)?-color)$/.test(decl.prop) &&
        publicTokenReads(decl.raw, env, publicTokens).length > 0;
      const lineOf =
        !ownsTarget &&
        empty &&
        parent.target != null &&
        expanded.some(paints) &&
        (lined.has(parent.target) ||
          !Object.keys(map[parent.target]?.own ?? {}).some(prop => /^background(?:-color)?$/.test(prop)))
          ? parent.target
          : null;
      if (lineOf) lined.add(lineOf);
      const lineParts = lineOf ? (parent.all.length ? parent.all : [lineOf]) : [];
      const inheritedTargets = parent.all.length ? parent.all : (parent.target ? [parent.target] : []);

      for (const key of ownsTarget ? carried : inheritedTargets) {
        const rec = part(key);
        if (ownsTarget) {
          for (const [prop, value] of Object.entries(dataAttrs)) addSet((rec.attrs[prop] ??= []), value);
        } else if (node.attrs['data-astryx-media'] != null) {
          rec.media = true;
          const side = /^(?:dark|light)$/.test(String(node.attrs['data-astryx-media'] ?? ''))
            ? String(node.attrs['data-astryx-media'])
            : null;
          if (side) addSet((rec.mediaSides ??= []), side);
          for (const token of ['--color-on-dark', '--color-on-light']) addSet((rec.inside[token] ??= []), 'color');
        }
        for (const decl of expanded) {
          if (decl.prop.startsWith('--')) continue;
          const tokens = publicTokenReads(decl.raw, env, publicTokens);
          const cond = mergeConditions(cond0, decl.cond);
          const lineProp =
            lineParts.includes(key) &&
            (paints(decl) ||
              /^border(?:-[a-z-]+)?-(?:width|style)$/.test(decl.prop) ||
              (/^(?:height|width|block-size|inline-size)$/.test(decl.prop) && tokens.includes('--border-width')));
          if (!ownsTarget) for (const token of tokens) addSet((rec.inside[token] ??= []), decl.prop);
          if ((ownsTarget || lineParts.includes(key)) && (ownsTarget || lineProp)) {
            if (lineProp && !ownsTarget) {
              addSet((rec.line ??= []), decl.prop);
              if (!rec.own[decl.prop]) (rec.lineAdded ??= []).push([decl.prop, cond, tokens]);
              else if (!(rec.at[decl.prop] ?? {})[cond]) (rec.lineAdded ??= []).push([decl.prop, cond, tokens, true]);
            }
            note(rec.own, decl.prop, cond, tokens, decl.sourceRaw ?? decl.raw);
            (rec.at[decl.prop] ??= {})[cond] ??= decl.raw;
          }
        }
      }

      if (ownsTarget) {
        for (const key of carried) {
          for (let holder = parent; holder; holder = holder.parent) {
            for (const heldBy of frameTargets(holder)) {
              if (heldBy === key) continue;
              const holderRec = part(heldBy);
              addSet(holderRec.contains, key);
              if (dataAttrs.variant) ((holderRec.holdsVariants ??= {})[key] ??= []).includes(dataAttrs.variant)
                || ((holderRec.holdsVariants ??= {})[key] ??= []).push(dataAttrs.variant);
              for (const decl of expanded) {
                if (decl.prop.startsWith('--') || !restingPaint(decl, visualAttrs)) continue;
                for (const token of publicTokenReads(decl.raw, env, publicTokens)) {
                  addSet(((holderRec.held ??= {})[token] ??= []), decl.prop);
                }
              }
            }
          }
          addSet(part(key).tags, node.tag);
          if (parent.target && !carried.includes(parent.target)) {
            for (const decl of expanded) {
              if (!/^border-(?:start|end)-(?:start|end)-radius$/.test(decl.prop)) continue;
              for (const token of publicTokenReads(decl.raw, env, publicTokens)) {
                if (/-radius(?:-|$)/.test(token)) addSet(part(parent.target).innerCorners, token);
              }
            }
          }
        }

        let nearest = parent;
        for (; nearest && !frameTargets(nearest).length; nearest = nearest.parent);
        if (nearest) {
          const seen = (nearest.seenParts ??= {});
          for (const key of carried) {
            seen[key] = (seen[key] ?? 0) + 1;
            if (seen[key] === 2) {
              for (const heldBy of frameTargets(nearest)) {
                if (heldBy !== key) addSet((part(heldBy).repeats ??= []), key);
              }
            }
          }
        }
      }

      const invisibleInput =
        node.tag === 'input' &&
        expanded.some(decl =>
          // The hiding rule must belong to the input's own compound. A rule
          // such as `.astryx-tokenizer--at-max …input` is conditional in the
          // Vue semantic port even though its rightmost compound carries no
          // condition; treating it as the input's resting visibility makes
          // every tokenizer sibling look like it sits under a hidden control.
          decl.selector.trim() === rightmostCompound(decl.selector).trim() &&
          ((decl.prop === 'opacity' && decl.raw.trim() === '0') ||
          (decl.prop === 'position' && decl.raw.trim() === 'absolute')));
      if (invisibleInput) parent.input = true;
      else if (ownsTarget) {
        for (let holder = parent; holder; holder = holder.parent) {
          for (const key of carried) if (!holder.kids.includes(key)) holder.kids.push(key);
          if (holder.owns) break;
        }
      }

      let fg = parent.fg;
      let bg = parent.bg;
      for (const decl of expanded) {
        if (!restingPaint(decl, visualAttrs)) continue;
        if (decl.prop === 'color') {
          // An inherit-like winner is still a winner: it defeats every earlier
          // token paint on the element, so the text keeps the parent's color
          // instead of the beaten declaration's.
          if (/^(?:inherit|currentcolor|unset|initial|revert(?:-layer)?)$/i.test(decl.raw.trim())) fg = parent.fg;
          else {
            const tokens = publicTokenReads(decl.raw, env, publicTokens);
            fg = {target, tokens, raw: tokens.length ? null : decl.raw, cond: decl.cond};
          }
        }
        if (decl.prop === 'background-color' || decl.prop === 'background') {
          const tokens = publicTokenReads(decl.raw, env, publicTokens);
          if (tokens.length) {
            bg = {target, tokens, raw: tokens.length ? null : decl.raw, cond: decl.cond};
          } else if (/^(?:inherit|currentcolor|unset|initial|revert(?:-layer)?)$/i.test(decl.raw.trim()) || /^transparent$/i.test(decl.raw.trim())) {
            bg = parent.bg;
          } else if (!/transparent|^\s*inherit\s*$/i.test(decl.raw.trim())) {
            bg = {target, tokens, raw: tokens.length ? null : decl.raw, cond: decl.cond};
          }
        }
      }

      if (node.tag === 'input') {
        const type = node.attrs.type || 'text';
        if (!['checkbox', 'radio', 'hidden', 'range', 'color', 'file', 'submit', 'button', 'reset', 'image'].includes(type)) {
          // Read trimmed, as the fixed walkMarkup's `attr()` does: a value of
          // spaces is no text.
          const value = String(node.attrs.value ?? '').trim();
          const placeholder = String(node.attrs.placeholder ?? '').trim();
          if (value) addPair(target, fg, bg, value, parent);
          const placeholderColor = expanded.find(decl => decl.prop === 'color' && /placeholder/.test(decl.cond));
          if (placeholder && placeholderColor) {
            const tokens = publicTokenReads(placeholderColor.raw, env, publicTokens);
            addPair(target, {target, tokens, raw: tokens.length ? null : placeholderColor.raw, cond: placeholderColor.cond}, bg, placeholder, parent);
          } else if (placeholder && !value) {
            addPair(target, fg, bg, placeholder, parent);
          }
        }
      }

      const frame = {
        parent, env, target, all, fg, bg, cond: cond0, owns: ownsTarget,
        input: false, kids: [], seenParts: null,
      };
      processChildren(node, frame);
      if (frame.input) {
        for (const key of frame.kids) {
          const rec = map[key];
          if (rec && rec.underInput == null) rec.underInput = frame.target ?? parent.target ?? '';
        }
      }
    };

    for (const child of root.children ?? []) processElement(child, rootFrame);
  };

  for (const doc of documents) processDocument(doc);

  for (const rec of Object.values(map)) {
    if (rec.contains.length && rec.lineAdded) {
      for (const [prop, cond, tokens, kept] of rec.lineAdded) {
        if (!kept) {
          delete rec.own[prop];
          delete rec.at[prop];
          continue;
        }
        if (rec.at[prop]) {
          delete rec.at[prop][cond];
          if (!Object.keys(rec.at[prop]).length) delete rec.at[prop];
        }
        const row = rec.own[prop];
        if (row) {
          for (const token of tokens) {
            if (row.tokens[token]) {
              row.tokens[token] = row.tokens[token].filter(item => item !== cond);
              if (!row.tokens[token].length) delete row.tokens[token];
            }
          }
        }
      }
      delete rec.line;
    }
    delete rec.lineAdded;
    for (const row of Object.values(rec.own)) {
      for (const [token, conds] of Object.entries(row.tokens)) row.tokens[token] = [...new Set(conds)].slice(0, 12);
      row.values = [...new Set(Array.isArray(row.values) ? row.values : Object.keys(row.values ?? {}))].slice(0, 6);
    }
    for (const token of Object.keys(rec.held ?? {})) rec.held[token] = [...new Set(rec.held[token])];
    if (rec.mediaSides) rec.mediaSides = [...new Set(rec.mediaSides)].sort();
    rec.contains = [...new Set(rec.contains)];
    rec.tags = [...new Set(rec.tags)];
    rec.innerCorners = [...new Set(rec.innerCorners)];
  }
  return {map, pairs, rendered};
}



/**
 * Merge a census extracted from separately drawn open layers the fixed way:
 * parts seen only in layers are added wholesale; pairs are added only when
 * the text or either paint side involves one of those layer-only parts. A
 * part already present in the resting markup keeps its resting look and is
 * not repainted by the overlay samples.
 *
 * @param {{map: Record<string, any>, pairs: any[]}} result base census
 * @param {{map: Record<string, any>, pairs: any[]}} layers open-layer census
 * @returns {{map: Record<string, any>, pairs: any[], layerParts: string[]}}
 */
export function mergeOverlayCensus(result, layers) {
  const added = Object.keys(layers?.map ?? {}).filter(key => !(key in result.map));
  for (const key of added) result.map[key] = layers.map[key];
  const seen = new Set((result.pairs ?? []).map(pair => JSON.stringify(pair)));
  for (const pair of layers?.pairs ?? []) {
    if (![pair.text, pair.fg?.target, pair.bg?.target].some(key => added.includes(String(key)))) continue;
    const key = JSON.stringify(pair);
    if (!seen.has(key)) {
      result.pairs.push(pair);
      seen.add(key);
    }
  }
  return {...result, layerParts: added.sort()};
}

/** The tokens Core's indicator focus ring is drawn from, per property. */
const RING_TOKENS = {
  'outline-width': '--focus-outline-width',
  'outline-style': '--focus-outline-style',
  'outline-color': '--focus-outline-color',
};

/**
 * Add runtime-only paint that SSR markup cannot show, adapted from the fixed
 * census's addIndicatorRings/addInlineStatePaint passes to Vue sources.
 *
 * `useIndicatorFocusRing` writes the focus-ring tokens inline on indicator
 * parts whose native input is visually hidden. Table selection (and any
 * equivalent Vue port) writes a theme state's paint beside a reflected
 * `data-state="state"` attribute; the scanner recognizes the declarative Vue
 * style-object form as well as direct `.style.x =` writes. `sources` are
 * `{path, text}` records, usually only files under packages/core/src/components.
 *
 * @param {{map: Record<string, any>} | Record<string, any>} censusOrMap
 * @param {{sources?: Array<{path: string, text: string}>, targetRows?: Array<{key: string, component?: string, states?: string[]}>}} input
 * @returns {{indicators: string[], inlineStates: string[]}}
 */
export function applyVueRuntimePaint(censusOrMap, {sources = [], targetRows = []} = {}) {
  const map = censusOrMap?.map && typeof censusOrMap.map === 'object' ? censusOrMap.map : censusOrMap;
  const rowsByComponent = new Map();
  for (const row of targetRows ?? []) {
    if (!row?.component) continue;
    const list = rowsByComponent.get(row.component) ?? [];
    list.push(row);
    rowsByComponent.set(row.component, list);
  }
  const indicators = new Set();
  const inlineStates = new Set();

  for (const {path: file = '', text: source = ''} of sources ?? []) {
    const component = /(?:^|\/)components\/([^/]+)\//.exec(String(file).replace(/\\/g, '/'))?.[1];
    if (!component) continue;
    const rows = rowsByComponent.get(component) ?? [];

    if (/useIndicatorFocusRing\s*\(/.test(source)) {
      const keys = rows.map(row => String(row.key)).filter(key => key.endsWith('-indicator'));
      for (const key of new Set(keys)) {
        const rec = (map[key] ??= emptyPart());
        for (const [prop, token] of Object.entries(RING_TOKENS)) {
          addSet((rec.inside[token] ??= []), prop);
          (rec.inline ??= {})[''] = {...rec.inline?.[''], [prop]: token};
        }
        indicators.add(key);
      }
    }

    const states = new Set();
    for (const match of source.matchAll(/themeDataAttributes\s*\(\s*\{\s*([\w-]+)\s*:\s*['"]\1['"]\s*\}\s*\)/g)) states.add(match[1]);
    for (const match of source.matchAll(/['"]data-([\w-]+)['"]\s*:\s*['"]([\w-]+)['"]/g)) {
      if (match[1] === match[2]) states.add(match[1]);
    }
    if (!states.size) continue;

    const constants = new Map();
    for (const match of source.matchAll(/(?:const|let)\s+([A-Z][A-Z0-9_]*)\s*=\s*(['"])([^'"]+)\2/g)) {
      const tokens = tokenMentions(match[3]).filter(token => token.startsWith('--color-'));
      if (tokens.length) constants.set(match[1], tokens);
    }
    const expressions = [];
    for (const match of source.matchAll(/\.style\.([a-z][A-Za-z]*)\s*=(?!=)\s*([^;\n]+)/g)) {
      expressions.push([match[1], match[2]]);
    }
    for (const match of source.matchAll(/\b(backgroundColor|color|borderColor|outlineColor|fill|stroke)\s*:\s*([^,}\n]+)/g)) {
      expressions.push([match[1], match[2]]);
    }
    const props = new Map();
    for (const [camel, expression] of expressions) {
      const prop = kebabName(camel);
      if (!/(^|-)color$|^background(?:-color)?$|^fill$|^stroke$/.test(prop)) continue;
      const tokens = new Set(tokenMentions(expression).filter(token => token.startsWith('--color-')));
      for (const name of expression.matchAll(/\b[A-Z][A-Z0-9_]*\b/g)) {
        for (const token of constants.get(name[0]) ?? []) tokens.add(token);
      }
      for (const token of tokens) (props.get(prop) ?? props.set(prop, new Set()).get(prop)).add(token);
    }
    if (!props.size) continue;

    for (const row of rows) {
      const rowStates = new Set((row.states ?? []).map(kebabName));
      const relevant = [...states].filter(state => rowStates.has(state));
      if (!relevant.length) continue;
      const key = String(row.key);
      const rec = (map[key] ??= emptyPart());
      for (const state of relevant) {
        for (const [prop, tokens] of props) {
          const token = [...tokens][0];
          (rec.inline ??= {})[state] = {...rec.inline?.[state], [prop]: token};
          const own = (rec.own[prop] ??= {tokens: {}, values: []});
          addSet((own.tokens[token] ??= []), `${state}=${state}`);
          (rec.at[prop] ??= {})[`${state}=${state}`] ??= `var(${token})`;
          inlineStates.add(`${key}:${state}`);
        }
      }
    }
  }
  return {indicators: [...indicators].sort(), inlineStates: [...inlineStates].sort()};
}

/** Add settings rows as census reads, so token dependency queries see editor-written paints. */
export function applyCensusSettings(census, settings = []) {
  for (const row of settings ?? []) {
    const target = row?.on ?? row?.target;
    const prop = row?.thing;
    const value = row?.value;
    if (!target || !prop || value == null || row.source !== 'property') continue;
    const rec = (census.map[target] ??= emptyPart());
    const cond = [row.when, row.state, row.mode].filter(Boolean).join(' ') || 'always';
    note(rec.own, prop, cond, tokenMentions(value), String(value));
  }
  return census;
}

const TOKEN_TYPE = [
  ['color', /^(?:--color-|--syntax-|--focus-outline-color)/],
  ['shadow', /^--shadow-/],
  ['size', /^--(?:radius|spacing|size|text-.*-size|border-width|focus-outline-(?:width|offset))/],
  ['number', /^--font-weight|^--text-.*-(?:weight|leading)$|line-height/],
  ['time', /^--duration-/],
  ['easing', /^--ease-/],
  ['font', /^--font-family/],
];

const GROUPS = {
  text: ['color', 'fill', '-webkit-text-fill-color', 'caret-color'],
  background: ['background-color', 'background-image', 'background'],
  border: ['border-color', 'border-top-color', 'border-bottom-color', 'border-left-color', 'border-right-color', 'border-block-color', 'border-inline-color', 'border-width', 'border-style', 'outline-color'],
  corners: ['border-radius', 'border-start-start-radius', 'border-start-end-radius', 'border-end-start-radius', 'border-end-end-radius', 'border-top-left-radius', 'border-top-right-radius', 'border-bottom-left-radius', 'border-bottom-right-radius'],
  shadow: ['box-shadow'],
  spacing: ['padding', 'padding-block', 'padding-inline', 'padding-top', 'padding-bottom', 'padding-inline-start', 'padding-inline-end', 'padding-left', 'padding-right', 'gap', 'row-gap', 'column-gap', 'margin', 'margin-block', 'margin-inline', 'margin-top', 'margin-bottom', 'margin-left', 'margin-right', 'margin-block-start', 'margin-block-end', 'margin-inline-start', 'margin-inline-end'],
  font: ['font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'text-transform'],
  size: ['width', 'height', 'min-width', 'min-height', 'max-width', 'max-height'],
};

/**
 * Fixed-editor census query surface (`MAP`, `partReads`, variant values and
 * token predicates), backed by the Vue-extracted PartData.
 */
export function makeCensusCompiler(census, {tokenTypes = {}, target = null} = {}) {
  const MAP = census?.map ?? {};
  const pairs = census?.pairs ?? [];
  const TARGET = target ?? {get: () => undefined};
  const typeOf = token => tokenTypes[token] ?? TOKEN_TYPE.find(([, re]) => re.test(token))?.[1] ?? 'other';
  const isToken = token => typeof token === 'string' && token.startsWith('--');
  const groupOfProp = prop => Object.entries(GROUPS).find(([, props]) => props.includes(prop))?.[0] ?? null;
  function groupOfToken(token) {
    if (/^--color-(?:text|on|icon)-/.test(token) || token === '--color-on-accent') return 'text';
    if (/^--color-border/.test(token)) return 'border';
    if (/^--color-shadow$|^--shadow-/.test(token)) return 'shadow';
    if (/^--color-/.test(token)) return 'background';
    if (/^--radius-/.test(token)) return 'corners';
    if (/^--spacing-/.test(token)) return 'spacing';
    if (/^--(?:font|text)-/.test(token)) return 'font';
    if (/^--size-/.test(token)) return 'size';
    if (/^--border-width/.test(token)) return 'border';
    return null;
  }

  /** Whether a visual prop changes a color the part paints (Astryx 0.7.17 paintsBy). */
  const paintsMemo = new Map();
  function paintsBy(target, prop) {
    const id = `${target}|${prop}`;
    const known = paintsMemo.get(id);
    if (known != null) return known;
    let found = false;
    for (const [p, rules] of Object.entries(MAP[target]?.at ?? {})) {
      if (!/(^|-)color$|^background(-color)?$|^fill$|^stroke$/.test(p)) continue;
      const byRest = new Map();
      for (const [key, value] of Object.entries(rules)) {
        const [attrs, ...css] = key.split(' ');
        const list = attrs.includes('=') ? attrs.split(',') : [];
        if (!list.some(kv => kv.startsWith(`${prop}=`))) continue;
        const rest = [
          ...list.filter(kv => !kv.startsWith(`${prop}=`)),
          ...css,
        ].join(' ');
        const seen = byRest.get(rest) ?? new Set();
        seen.add(String(value));
        byRest.set(rest, seen);
      }
      if ([...byRest.values()].some(values => values.size > 1)) {
        found = true;
        break;
      }
    }
    paintsMemo.set(id, found);
    return found;
  }

  /** Keep a census condition to what a person can act on (Astryx 0.7.17 shortCond). */
  function shortCond(target, cond) {
    if (cond === 'always') return '';
    const attrs = MAP[target]?.attrs ?? {};
    const [attrPart, ...css] = String(cond ?? '').split(' ');
    const row = TARGET.get(target);
    const kept = (attrPart.includes('=') ? attrPart.split(',') : []).filter(kv => {
      const [key] = kv.split('=');
      // Only the part's own visual props are read down to what a person acts
      // on. Runtime states, other targets' props and context conditions stay.
      if (!row?.props.includes(key) || row.states.includes(key)) return true;
      // A look prop drawn in more than one value that changes a painted color
      // tells renders apart; one that changes only size or weight does not.
      return (attrs[key]?.length ?? 0) > 1 && paintsBy(target, key);
    });
    const cssPart = (attrPart.includes('=') ? css : [attrPart, ...css])
      .join(' ')
      .replace(/\[data-astryx-press=["']?[a-z]+["']?\]/g, ':active')
      .trim();
    return [...kept, cssPart].filter(Boolean).join(' ');
  }

  /**
   * Tokens a part itself reads for one aspect. The shape is the fixed
   * compiler's: `{token, props, when[]}`, unconditional reads first.
   */
  function partReads(target, group = null) {
    const own = MAP[target]?.own ?? {};
    const out = new Map();
    for (const [prop, row] of Object.entries(own)) {
      if (group && groupOfProp(prop) !== group) continue;
      for (const [token, conds] of Object.entries(row.tokens ?? {})) {
        const entry = out.get(token) ?? {token, props: new Set(), when: new Set()};
        entry.props.add(prop);
        for (const cond of conds) entry.when.add(shortCond(target, cond));
        out.set(token, entry);
      }
    }
    return [...out.values()]
      .map(entry => ({token: entry.token, props: [...entry.props], when: [...entry.when]}))
      .sort((a, b) => (b.when.includes('') ? 1 : 0) - (a.when.includes('') ? 1 : 0));
  }

  /** Every token the part or anything inside it reads. */
  function allReads(target) {
    const out = new Set();
    const add = part => {
      for (const row of Object.values(MAP[part]?.own ?? {})) {
        for (const token of Object.keys(row.tokens ?? {})) out.add(token);
      }
      // In fixed PartData, `inside` is token -> properties. The Vue extractor
      // also accepts the friendlier property-table shape for hand-written fixtures.
      for (const [key, value] of Object.entries(MAP[part]?.inside ?? {})) {
        if (key.startsWith('--')) out.add(key);
        else for (const token of Object.keys(value?.tokens ?? {})) out.add(token);
      }
    };
    add(target);
    for (const child of MAP[target]?.contains ?? []) add(child);
    return out;
  }

  /** Parts that read a token anywhere. */
  function anyReader(token) {
    return Object.keys(MAP).filter(target => allReads(target).has(token));
  }

  /** Where a token feeds a part, as `{part, prop, when}` rows. */
  function feeds(target, token) {
    const out = [];
    for (const part of [target, ...(MAP[target]?.contains ?? [])]) {
      for (const [prop, row] of Object.entries(MAP[part]?.own ?? {})) {
        for (const cond of row.tokens?.[token] ?? []) out.push({part, prop, when: shortCond(part, cond)});
      }
      const inside = MAP[part]?.inside?.[token];
      if (Array.isArray(inside)) for (const prop of inside) out.push({part, prop, when: ''});
    }
    return out;
  }

  /** Human-readable feed summary, matching the fixed compiler's wording. */
  function fmtFeeds(list, target) {
    return [...new Set((Array.isArray(list) ? list : feeds(target, list)).map(feed =>
      `${feed.prop}${feed.part ? ` on ${feed.part}${target && feed.part !== target ? ` inside ${target}` : ''}` : ''}${feed.when ? ` (when ${feed.when})` : ''}`,
    ))].slice(0, 4).join(', ');
  }

  /** Visual attribute values seen on a census part: key -> Set of values. */
  function variantValues(target) {
    const out = new Map();
    for (const [key, value] of Object.entries(MAP[target]?.attrs ?? {})) {
      const values = Array.isArray(value) ? value : [value];
      for (const v of values) {
        if (v == null || v === '') continue;
        if (!out.has(key)) out.set(key, new Set());
        out.get(key).add(String(v));
      }
    }
    return out;
  }
  return {
    MAP, pairs, typeOf, isToken, groupOfToken, groupOfProp,
    partReads, allReads, anyReader, variantValues,
    propsReading: (target, token) => Object.entries(MAP[target]?.own ?? {}).filter(([, row]) => row.tokens?.[token]).map(([prop]) => prop),
    feeds,
    fmtFeeds,
    fmtWhen: when => when == null ? '' : String(when).replace(/^variant:/, 'variant '),
  };
}

/** Serialize/deserialize census data without retaining class instances or functions. */
export const serializeCensus = census => JSON.parse(JSON.stringify(census));

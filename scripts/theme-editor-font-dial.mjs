// Copyright (c) Meta Platforms, Inc. and affiliates.
// Font dial presets and CSS font-family handling from Astryx 0.7.17.
import {createRequire} from 'node:module';
import {join} from 'node:path';

const FONTS = {
  system: ['system-ui', '-apple-system, "Segoe UI", Roboto, sans-serif'],
  tahoma: ['Tahoma', 'Verdana, "Segoe UI", sans-serif'],
  verdana: ['Verdana', 'Tahoma, sans-serif'],
  segoe: ['Segoe UI', 'Tahoma, sans-serif'],
  helvetica: ['Helvetica', 'Arial, sans-serif'],
  georgia: ['Georgia', '"Times New Roman", serif'],
  serif: ['Georgia', '"Times New Roman", serif'],
  mono: ['ui-monospace', '"SF Mono", Menlo, Consolas, monospace'],
  courier: ['Courier New', 'Courier, monospace'],
  rounded: ['Nunito', '"Varela Round", system-ui, sans-serif'],
  comic: ['Comic Sans MS', '"Comic Neue", cursive'],
};

const OPEN_FONT_FAMILIES = {
  inter: 'Inter',
  roboto: 'Roboto',
  poppins: 'Poppins',
  figtree: 'Figtree',
  'dm-sans': 'DM Sans',
  manrope: 'Manrope',
  'space-grotesk': 'Space Grotesk',
  'ibm-plex-sans': 'IBM Plex Sans',
  'ibm-plex-mono': 'IBM Plex Mono',
  'jetbrains-mono': 'JetBrains Mono',
  nunito: 'Nunito',
  'source-serif': 'Source Serif 4',
  'mona-sans': 'Mona Sans',
  geist: 'Geist Sans',
  'geist-mono': 'Geist Mono',
};

/** The whole-theme font dial's preset keys, as `set` writes them. */
export const fontPresetKeys = [...Object.keys(FONTS), ...Object.keys(OPEN_FONT_FAMILIES)];

function cssUnescape(text) {
  return String(text).replace(
    /\\(?:([0-9a-fA-F]{1,6})(?:\r\n|[ \t\n\r\f])?|(\r\n|[\n\r\f])|([\s\S])|$)/g,
    (_, hex, lineBreak, char) => {
      if (hex) {
        const code = parseInt(hex, 16);
        return code === 0 ||
          code > 0x10ffff ||
          (code >= 0xd800 && code <= 0xdfff)
          ? '\uFFFD'
          : String.fromCodePoint(code);
      }
      if (lineBreak) return '';
      if (char !== undefined) return char;
      return '\uFFFD';
    },
  );
}

/**
 * The fallbacks a family typed alone gets, by the kind its name says, as
 * the open fonts get theirs: a monospace name (Mono, Code) monospace ones,
 * a serif name (but no sans) serif ones, any other sans-serif ones.
 * @param {string} family
 * @returns {string[]}
 */
function aloneFallbacks(family) {
  if (/\b(mono|code)\b/i.test(family)) return ['ui-monospace', 'monospace'];
  if (/serif/i.test(family) && !/sans/i.test(family))
    return ['Georgia', 'serif'];
  return ['system-ui', 'sans-serif'];
}

/**
 * Spacing in a font family name as CSS reads a bare name: every Unicode
 * space (a no-break space, a thin space, a tab) is one space, a run of them
 * one, and zero-width and format characters (zero-width space, joiners,
 * word joiner, byte-order mark) are dropped.
 * @param {string} v
 */
function familySpaces(v) {
  return v
    .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '')
    .replace(/[\s\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]+/g, ' ');
}

/**
 * A font family name as CSS reads it. A name that is a sequence of CSS
 * identifiers stays bare; any other is quoted, or the browser drops the
 * whole font (`3Dumb`, `My/Font`, `a.b`). Core quotes a family that has
 * a space itself, so such a name is quoted here only as a fallback
 * (`spaced`), where Core writes the list as given.
 * @param {string} name without quotes
 * @param {boolean} [spaced]
 */
function cssFamily(name, spaced = false) {
  name = familySpaces(name);
  const words = name.trim().split(/\s+/);
  const ident = (/** @type {string} */ w) =>
    /^-?(?:[A-Za-z_]|[\u0080-\uffff])(?:[\w-]|[\u0080-\uffff])*$/.test(w) &&
    !w.startsWith('--');
  if (words.every(ident)) return name.trim();
  if (words.length > 1 && !spaced && !/["\\]/.test(name)) return name.trim();
  return `"${name.trim().replace(/["\\]/g, '\\$&')}"`;
}

const fontKey = family => cssUnescape(String(family).replace(/["']/g, ''))
  .trim().replace(/\s+/g, ' ').toLowerCase();

function fontOf(value) {
  if (Object.hasOwn(FONTS, value)) {
    const [family, fallbacks] = FONTS[value];
    return {family, fallbacks};
  }
  if (Object.hasOwn(OPEN_FONT_FAMILIES, value)) {
    const family = OPEN_FONT_FAMILIES[value];
    return {family, fallbacks: aloneFallbacks(family).join(', ')};
  }
  const unquote = part => part.replace(/^["']|["']$/g, '');
  const parts = value.trim().split(',').map(part => part.trim()).filter(Boolean);
  const family = familySpaces(unquote(parts[0] ?? '')).trim();
  if (!family) return null;
  const fallbacks = (parts.length > 1 ? parts.slice(1) : aloneFallbacks(family))
    .map(unquote)
    .filter(part => part.toLowerCase() !== family.toLowerCase())
    .map(part => cssFamily(part, true))
    .join(', ');
  return {family: cssFamily(family), fallbacks};
}


// Astryx 0.7.17 _check.mjs GENERIC_FAMILIES: the generic families a font
// list ends with, in the oracle's order. `math`, `emoji` and `fangsong` are
// CSS-wide keywords the system-family table covers, never list generics.
const GENERIC_FAMILIES = [
  'serif', 'sans-serif', 'monospace', 'system-ui', 'cursive', 'fantasy',
  'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded',
];
// Astryx 0.7.17 _normal.mjs WEIGHT_WORDS: weight words beyond the headings
// dial's, as their numbers. No hairline/ultralight/demibold; `lighter` and
// `bolder` are relative CSS weights, never family words.
const WEIGHT_WORDS = {
  thin: 100, extralight: 200, light: 300, regular: 400, normal: 400,
  medium: 500, semibold: 600, bold: 700, heavy: 800, extrabold: 800,
  ultrabold: 800, black: 900,
};
// Astryx 0.7.17 _tables.mjs HEADING_WEIGHTS: the headings dial's rungs, as
// their numeric weights. The nearest rung is what a split weight is set with.
const HEADING_WEIGHTS = {
  light: 300, regular: 400, medium: 500, semibold: 600, bold: 700, heavy: 800,
};
// Astryx 0.7.17 _tables.mjs HEADING_TRACKING keys: a headings tracking word
// (tight, tighter, wide) is never the typo of a weight word, though `tight`
// is one edit from `light`.
const HEADING_TRACKING_WORDS = ['tight', 'tighter', 'normal', 'wide'];
// Astryx 0.7.17 _check.mjs: the two-word weights a family name can end in.
const EXTRA_WEIGHT_WORDS = {extra: ['light', 'bold'], ultra: ['light']};
// The generic families plus the CSS-wide keywords: a quoted one is still a
// generic (`"sans-serif"`), as Astryx 0.7.17 GENERIC_KEYWORDS reads it.
const GENERIC_KEYWORDS = new Set([
  ...GENERIC_FAMILIES, 'math', 'emoji', 'fangsong',
  'inherit', 'initial', 'unset', 'revert', 'revert-layer',
]);
// The families the usual systems ship, from Astryx 0.7.17
// theme/build/font-warning.mjs. They are lowercase because every comparison
// here is case-insensitive; the table is static platform knowledge, never a
// probe of the machine the build happens to run on.
const SYSTEM_FONTS_BY_PLATFORM = {
  everywhere: [
    'helvetica', 'arial', 'arial black', 'courier', 'courier new', 'georgia',
    'times', 'times new roman', 'verdana', 'tahoma', 'trebuchet ms', 'impact',
    'comic sans ms',
  ],
  apple: [
    '-apple-system', 'helvetica neue', 'apple color emoji', 'menlo', 'palatino',
    'gill sans', 'snell roundhand', 'avenir', 'avenir next',
    'avenir next condensed', 'optima', 'futura', 'didot', 'baskerville',
    'bodoni 72', 'hoefler text', 'american typewriter', 'cochin', 'copperplate',
    'rockwell', 'marker felt', 'noteworthy', 'chalkboard se', 'chalkduster',
    'zapfino', 'papyrus', 'arial rounded mt bold', 'pingfang sc', 'pingfang tc',
    'pingfang hk', 'hiragino sans', 'hiragino mincho pron', 'apple sd gothic neo',
  ],
  macos: [
    'arial narrow', 'andale mono', 'blinkmacsystemfont', 'monaco', 'lucida grande',
    'geneva', 'big caslon', 'iowan old style', 'athelas', 'seravek', 'skia',
    'superclarendon', 'chalkboard', 'apple chancery', 'herculanum', 'phosphate',
    'trattatello', 'hiragino sans gb', 'hiragino kaku gothic pron',
  ],
  windows: [
    'segoe ui', 'segoe ui emoji', 'segoe ui symbol', 'segoe ui historic',
    'segoe ui light', 'segoe ui semilight', 'segoe ui semibold', 'segoe ui black',
    'segoe ui variable', 'segoe ui variable display', 'segoe ui variable text',
    'segoe ui variable small', 'segoe print', 'segoe script', 'segoe fluent icons',
    'segoe mdl2 assets', 'consolas', 'cambria', 'cambria math', 'calibri',
    'calibri light', 'candara', 'corbel', 'constantia', 'bahnschrift', 'sitka',
    'sitka text', 'sitka small', 'sitka heading', 'sitka display', 'sitka banner',
    'sitka subheading', 'franklin gothic medium', 'gabriola', 'ebrima', 'gadugi',
    'ink free', 'javanese text', 'leelawadee ui', 'lucida console',
    'lucida sans unicode', 'microsoft sans serif', 'mv boli', 'myanmar text',
    'nirmala ui', 'palatino linotype', 'sylfaen', 'symbol', 'webdings', 'wingdings',
    'marlett', 'brush script mt', 'old english text mt', 'microsoft yahei',
    'microsoft yahei ui', 'microsoft jhenghei', 'microsoft jhenghei ui', 'simsun',
    'simhei', 'nsimsun', 'meiryo', 'yu gothic', 'yu mincho', 'ms gothic',
    'ms mincho', 'malgun gothic', '微软雅黑', '宋体', '黑体',
  ],
  android: ['roboto', 'noto color emoji'],
  androidLinux: ['noto sans', 'noto serif', 'noto sans mono'],
  linux: [
    'liberation mono', 'liberation sans', 'liberation serif', 'dejavu sans',
    'dejavu sans mono', 'cantarell', 'ubuntu', 'ubuntu mono',
  ],
};
// Apple's interface faces are reachable only through their generic aliases,
// but they are still platform-known names for typo attribution.
const APPLE_FACE_NAMES = [
  'sf pro', 'sf pro text', 'sf pro display', 'sf pro rounded', 'sf compact',
  'sf compact text', 'sf compact display', 'sf compact rounded', 'sf mono', 'new york',
];
const SYSTEM_FONT_NAMES = [...new Set([
  ...Object.values(SYSTEM_FONTS_BY_PLATFORM).flat(),
  ...APPLE_FACE_NAMES,
])];
const lowerSystemFaces = new Set(['-apple-system', 'blinkmacsystemfont', 'system-ui']);
const displaySystemName = name => lowerSystemFaces.has(name) || /^[\u4e00-\u9fff]+$/.test(name)
  ? name
  : name.replace(/(?:^|\s|-)([a-z])/g, part => part.toUpperCase())
      .replace(/\bUi\b/g, 'UI').replace(/\bMs\b/g, 'MS').replace(/\bMt\b/g, 'MT')
      .replace(/\bSf\b/g, 'SF');
const SYSTEM_DISPLAY_NAMES = SYSTEM_FONT_NAMES.map(displaySystemName);

// Optimal string alignment distance within a band of the diagonal, as
// Astryx 0.7.17 levenshteinDistance({swaps: true}) computes it: two
// adjacent letters swapped cost one edit, as typed (Blod is Bold).
function editDistanceWithin(a, b, max = 2) {
  const over = max + 1;
  if (Math.abs(a.length - b.length) > max) return over;
  let before = new Array(b.length + 1).fill(over);
  let previous = new Array(b.length + 1).fill(over);
  let current = new Array(b.length + 1).fill(over);
  for (let j = 0; j <= Math.min(b.length, max); j++) previous[j] = j;
  for (let i = 1; i <= a.length; i++) {
    current.fill(over);
    const from = Math.max(1, i - max);
    const to = Math.min(b.length, i + max);
    if (from === 1) current[0] = i;
    for (let j = from; j <= to; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(
        (previous[j] ?? over) + 1,
        (current[j - 1] ?? over) + 1,
        (previous[j - 1] ?? over) + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        best = Math.min(best, (before[j - 2] ?? over) + 1);
      current[j] = best;
    }
    before = previous;
    previous = current;
    current = new Array(b.length + 1).fill(over);
  }
  return previous[b.length] ?? over;
}

// Astryx 0.7.17 _normal.mjs typoLimit/typoNear: a word of three letters or
// fewer is never a typo of another; four or five reads one edit, longer
// reads two. Two adjacent letters swapped cost one edit, as typed.
function typoLimitOf(typed) {
  const length = String(typed).trim().replace(/^-+/, '').length;
  return length < 4 ? 0 : length <= 5 ? 1 : 2;
}
function typoNear(typed, word) {
  const limit = typoLimitOf(typed);
  return editDistanceWithin(
    String(typed).trim().toLowerCase(),
    String(word).trim().toLowerCase(),
    limit,
  ) <= limit;
}

// Copy debris normalization from Astryx 0.7.17 (_normal.mjs). This is used
// only to judge the family list a user pasted; the compiler never rewrites
// the settings file itself.
function withoutCopyDebris(v) {
  return String(v)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s*!important\s*$/i, '')
    .replace(/[\s;]+$/g, '')
    .replace(/\\[90]\s*$/, '')
    .trim();
}
function withoutDebris(v) {
  let out = String(v).trim().replace(/^[=:]\s*/, '').replace(/,+\s*$/, '');
  for (const [open, close] of [['"', '"'], ["'", "'"], ['(', ')'], ['[', ']'], ['{', '}']]) {
    if ((out.match(new RegExp(`\\${open}`, 'g')) ?? []).length !==
        (out.match(new RegExp(`\\${close}`, 'g')) ?? []).length) {
      if (out.startsWith(open)) out = out.slice(1);
      if (out.endsWith(close)) out = out.slice(0, -1);
    }
  }
  return out.trim();
}
function pastedDeclaration(v) {
  const text = String(v).trim();
  const match = /^([\w-]+)\s*:\s*([^;{}]+)\s*;?$/.exec(text);
  if (!match) return null;
  return {property: match[1].toLowerCase(), value: withoutCopyDebris(withoutDebris(match[2]))};
}
function fontShorthandFamilies(v) {
  const words = String(v).trim().split(/\s+/);
  const size = words.findIndex(word => /^[-+]?(?:\d*\.\d+|\d+)(?:px|rem|em|pt|%)?(?:\/\S+)?$/i.test(word) && /\d/.test(word));
  if (size < 0 || size + 1 >= words.length) return null;
  return words.slice(size + 1).join(' ');
}
function pastedFont(v) {
  const pasted = pastedDeclaration(v);
  if (!pasted) return null;
  if (pasted.property === 'font-family') return pasted.value;
  if (pasted.property === 'font') return fontShorthandFamilies(pasted.value) ?? pasted.value;
  return null;
}
// Astryx 0.7.17 _normal.mjs familyPieces: a font stack's pieces, split on
// the commas outside quotes, with each piece's name and whether it was
// quoted; null when a quote is left open or a quote is not the whole piece.
function familyPieces(v) {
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
      // A quote opening after text, or a second quoted name before a
      // comma: not a stack of whole pieces.
      if (cur.trim() || closed) return null;
      q = c;
      quoted = true;
      continue;
    }
    // Text after a quoted name before its comma (`"Open Sans" serif`).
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

/**
 * Astryx 0.7.17 _check.mjs fontListMeant: the font list a value with a
 * missing comma or a spaced generic means, with why; null when it has
 * neither. A generic is read only in lower case, so a family named
 * `Source Serif` stays one name.
 * @param {string} value
 * @returns {{value: string, why: string} | null}
 */
export function fontListMeant(value) {
  const v = String(value).trim();
  // A whole list in one pair of quotes or brackets: the quotes go around
  // one family, so the list is what is inside.
  const wrapped =
    /^(?:"([^"]*,[^"]*)"|'([^']*,[^']*)'|\u300c([^\u300d]*,[^\u300d]*)\u300d|\u300e([^\u300f]*,[^\u300f]*)\u300f|\u201c([^\u201d]*,[^\u201d]*)\u201d|\u2018([^\u2019]*,[^\u2019]*)\u2019|\u00ab([^\u00bb]*,[^\u00bb]*)\u00bb)$/.exec(v);
  if (wrapped) {
    const inside = wrapped.slice(1).find(x => x != null) ?? '';
    return {
      value: (fontListMeant(inside)?.value ?? inside).trim(),
      why: 'quotes go around one family name, not the whole list',
    };
  }
  if (/["']/.test(v)) return null;
  // Families split by `|`, `;` or ` / ` instead of commas. (A pasted
  // declaration is read elsewhere: a colon or a trailing `;` is no
  // separator.)
  if (
    !/:|\.(woff2?|ttf|otf)\b/i.test(v) &&
    /\S\s*(?:\||;|\s\/\s)\s*\S/.test(v)
  ) {
    const list = v
      .split(/\s*(?:\||;|\s\/\s)\s*/)
      .map(x => x.trim())
      .filter(Boolean)
      .join(', ');
    if (list && list !== v)
      return {
        value: fontListMeant(list)?.value ?? list,
        why: 'families are separated by commas',
      };
  }
  if (/\bsans serif\b/.test(v) && !/\d/.test(v))
    return {
      value: v.replace(/\bsans serif\b/g, 'sans-serif'),
      why: 'the generic family is sans-serif, with a dash',
    };
  // A comma missing before the generic family of any family in the list
  // (`Inter, Georgia serif`), the names in any case (`georgia serif`).
  const SHORTHAND =
    /^(\d+(\.\d+)?(px|rem|em|pt|%)?|bold|bolder|lighter|normal|italic|oblique|small-caps)$/i;
  // A word of a family name: letters (a digit after the first word, as in
  // `Source Serif 4`), or a generic; never a shorthand's weight or size.
  const familyWord = (w, i) =>
    (/^[A-Za-z][A-Za-z0-9]*$/.test(w) && !SHORTHAND.test(w)) ||
    (i > 0 && /^\d+$/.test(w)) ||
    GENERIC_FAMILIES.includes(w);
  const pieces = v.split(/\s*,\s*/);
  let missing = false;
  const fixedPieces = pieces.map(piece => {
    const ws = piece.split(/\s+/);
    const end = ws[ws.length - 1];
    if (
      ws.length > 1 &&
      GENERIC_FAMILIES.includes(end) &&
      ws.slice(0, -1).every(familyWord)
    ) {
      missing = true;
      return `${ws.slice(0, -1).join(' ')}, ${end}`;
    }
    return piece;
  });
  if (missing && pieces.length > 1)
    return {
      value: fixedPieces.join(', '),
      why: 'a comma goes before each generic family',
    };
  if (v.includes(',')) return null;
  const words = v.split(/\s+/);
  const last = words[words.length - 1];
  // Only family names before it (capitalized words), never a font
  // shorthand's weight, style or size.
  if (
    words.length > 1 &&
    GENERIC_FAMILIES.includes(last) &&
    words.slice(0, -1).every(familyWord)
  )
    return {
      value: `${words.slice(0, -1).join(' ')}, ${last}`,
      why: `a comma goes before the generic family ${last}`,
    };
  return null;
}

// Astryx 0.7.17 _check.mjs NUMBERISH: a bare number or size word.
const NUMBERISH = /^[+-]?(\d+\.?\d*|\.\d+)(px|rem|em|pt|%)?$/i;

/**
 * Astryx 0.7.17 isSystemFamily: a family every system reads without a font
 * file — a generic or CSS-wide keyword, or a family one system ships. Purely
 * the static platform table: the editor never probes the machine it runs on.
 */
function isSystemFamily(family) {
  const key = String(family).trim().replace(/\s+/g, ' ').toLowerCase();
  return key !== '' && (GENERIC_KEYWORDS.has(key) || SYSTEM_FONT_NAMES.includes(key));
}

/**
 * Astryx 0.7.17 knownFamily: a family the editor knows — a system family,
 * the family a preset names, or one whose @fontsource package the project
 * resolves. Nothing else: no scan of the host's installed fonts.
 * @param {string} family without quotes
 * @param {(specifier: string) => boolean} [resolves] package resolution probe
 */
function knownFontFamily(family, resolves) {
  const name = String(family).trim().toLowerCase();
  if (!name) return false;
  if (isSystemFamily(family)) return true;
  if (
    [
      ...Object.values(OPEN_FONT_FAMILIES),
      ...Object.values(FONTS).map(([f]) => f),
    ].some(f => f.toLowerCase() === name)
  )
    return true;
  if (!resolves) return false;
  try {
    const {pkg} = fontsourcePackage(family);
    return pkg ? resolves(`${pkg}/package.json`) || resolves(pkg) : false;
  } catch {
    return false;
  }
}

/**
 * Astryx 0.7.17 fontListProblem, ported word for word: the problem a font
 * family list has as a family list, or null. See the oracle for the rules;
 * the headings rung nearest a weight is `rung`, `textSize` the text-size a
 * size reads as. `notes` is filled with each family kept as typed that is
 * near a font a system ships, or whose last words name a weight or style.
 * @param {string} value
 * @param {{presets?: boolean, notes?: Array<object>, resolves?: (specifier: string) => boolean}} [options]
 */
export function fontListInputProblem(value, {presets = false, notes = [], resolves} = {}) {
  // Copy debris (a trailing `;`, `!important`, a comment) is read away
  // first, as it is for any value.
  const pieces = familyPieces(withoutCopyDebris(pastedFont(value) ?? value));
  if (!pieces) return null;
  const known = name => knownFontFamily(name, resolves);
  const weightOfLocal = w => {
    const k = w.toLowerCase().replace(/[\s_-]+/g, '');
    // A weight number is a whole hundred (Source Serif 4 is a family).
    return /^\d{3,4}$/.test(k) && Number(k) % 100 === 0 && Number(k) <= 1000
      ? Number(k)
      : Object.hasOwn(HEADING_WEIGHTS, k)
        ? Number(HEADING_WEIGHTS[k])
        : Object.hasOwn(WEIGHT_WORDS, k)
          ? Number(WEIGHT_WORDS[k])
          : null;
  };
  const STYLE = /^(italic|oblique)$/i;
  /** The one weight or style word a typo is near, else null. */
  const wordTypo = w => {
    // A word the editor knows as itself (tight is a headings tracking
    // word, as in Inter Tight) is no typo of another word.
    if (HEADING_TRACKING_WORDS.includes(w.toLowerCase())) return null;
    // A typo keeps the word's first letter: another first letter makes
    // another word (Night, Right and Tight are no typos of light).
    // A weight number typed with a letter O for a zero (6OO) is that number.
    if (/^\d[\dOo]{2,3}$/.test(w) && /[Oo]/.test(w)) {
      const n = w.replace(/[Oo]/g, '0');
      return weightOfLocal(n) != null ? n : null;
    }
    const hits = [
      ...new Set(
        [
          ...Object.keys(HEADING_WEIGHTS),
          ...Object.keys(WEIGHT_WORDS),
          'italic',
          'oblique',
        ].filter(
          k =>
            /^[a-z]+$/.test(k) &&
            k[0] === w[0]?.toLowerCase() &&
            typoNear(w.toLowerCase(), k),
        ),
      ),
    ];
    return hits.length === 1 ? hits[0] : null;
  };
  const bare = w => w.toLowerCase().replace(/[\s_-]+/g, '');
  /** The family a preset key or a system family names. */
  const familyNamed = k => {
    const lower = k.toLowerCase();
    const named = FONTS[lower]?.[0] ?? OPEN_FONT_FAMILIES[lower] ?? k;
    return named.replace(/["']/g, '');
  };
  /** That family, by lowercase bare letters. */
  const familyOfKnown = k => bare(familyNamed(k));
  /** The generic a family the editor does not know is a typo of. */
  const genericOf = name => {
    // Written with no dash or a space (sansserif, system ui): that generic.
    const exact = GENERIC_FAMILIES.find(g => bare(g) === bare(name));
    if (exact) return exact;
    const hits = GENERIC_FAMILIES.filter(g => typoNear(name.toLowerCase(), g));
    return hits.length === 1 ? hits[0] : null;
  };

  /** @type {string[]} */
  const kept = [];
  /**
   * Each family read as a misspelling, as typed in quotes: quotes keep a
   * family the editor does not know as written (Inder, Monaspace).
   * @type {Map<number, string>}
   */
  const asTyped = new Map();
  /** @type {number | null} */
  let weight = null;
  let number = false;
  let size = false;
  /** @type {string | null} */
  let sizeTyped = null;
  /** @type {string | null} */
  let style = null;
  let quotedGeneric = false;
  let misspelled = false;
  let joined = false;
  for (const p of pieces) {
    const name = p.name.trim();
    if (!name) continue;
    if (p.quoted) {
      if (GENERIC_FAMILIES.includes(name.toLowerCase())) {
        quotedGeneric = true;
        kept.push(name.toLowerCase());
      } else kept.push(/[^a-z0-9-]/i.test(name) ? JSON.stringify(name) : name);
      continue;
    }
    // A number or size alone is read where the setting reads one (a
    // size for text-size, a weight for headings); in a list of several it
    // is a family that is not one.
    if (NUMBERISH.test(name)) {
      if (pieces.length < 2) return null;
      if (/[a-z%]$/i.test(name)) {
        size = true;
        sizeTyped ??= name;
      } else if (weightOfLocal(name) != null) weight ??= weightOfLocal(name);
      else number = true;
      continue;
    }
    // A preset named by its key on the font dial (dm-sans, mono) is that
    // preset.
    const PRESETS = [...Object.keys(FONTS), ...Object.keys(OPEN_FONT_FAMILIES)];
    if (presets && PRESETS.includes(name.toLowerCase())) {
      kept.push(name);
      continue;
    }
    // A family the editor knows is that family, whatever its last word
    // (Arial Black, Source Serif 4).
    if (known(name)) {
      kept.push(name);
      continue;
    }
    // Two or more families the editor knows with no comma between them
    // (Georgia Verdana): the browser reads one family named that, which no
    // system has. Read as the list, with the name kept as typed in quotes.
    const run = (() => {
      const words = name.split(/\s+/);
      if (words.length < 2) return null;
      const out = [];
      let at = 0;
      while (at < words.length) {
        let end = words.length;
        while (end > at && !known(words.slice(at, end).join(' '))) end--;
        if (end === at) return null;
        out.push(words.slice(at, end).join(' '));
        at = end;
      }
      return out.length > 1 ? out : null;
    })();
    if (run) {
      joined = true;
      for (const [i, family] of run.entries()) {
        kept.push(family);
        asTyped.set(kept.length - 1, i === 0 ? JSON.stringify(name) : '');
      }
      continue;
    }
    // Weight, style, size and number words after the name, read from the
    // end; a weight of two words (extra bold) first.
    let words = name.split(/\s+/);
    /** @type {Array<{kind: string, text: string, value?: number, typo?: boolean}>} */
    const tail = [];
    // A weight or style word before a family the editor knows (700 Inter,
    // bold Inter, italic Georgia), as CSS's font shorthand writes them, is
    // that word too: read from the start while what is left is that family.
    {
      let start = 0;
      while (start < words.length - 1) {
        const w = words[start];
        const n = /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?$/i.test(w)
          ? Number(w)
          : null;
        const lead =
          n != null && n >= 1 && n <= 1000
            ? {kind: 'weight', text: w, value: n}
            : STYLE.test(w)
              ? {kind: 'style', text: w.toLowerCase()}
              : n == null && weightOfLocal(w) != null
                ? {kind: 'weight', text: w, value: Number(weightOfLocal(w))}
                : null;
        if (!lead) break;
        const rest = words.slice(start + 1);
        if (
          !known(rest.join(' ')) &&
          !known(rest.filter(x => !weightOfLocal(x) && !STYLE.test(x)).join(' '))
        )
          break;
        tail.push(lead);
        start += 1;
      }
      words = words.slice(start);
    }
    let end = words.length;
    /**
     * Whether the words before index k, past any more weight or style
     * words (typed exactly or with a typo), are a family the editor knows
     * (Inter in `Inter Bold Itallic`).
     */
    const familyBefore = k => {
      let i = k;
      while (
        i > 1 &&
        (weightOfLocal(words[i - 1]) != null ||
          STYLE.test(words[i - 1]) ||
          wordTypo(words[i - 1]))
      )
        i -= 1;
      for (let j = k; j >= i; j -= 1)
        if (j > 0 && known(words.slice(0, j).join(' '))) return true;
      return false;
    };
    while (end > 0) {
      // A known family before the words read so far keeps its own last
      // word (Arial Black 900 is Arial Black and 900).
      if (end < words.length && known(words.slice(0, end).join(' ')))
        break;
      const two =
        end >= 2 ? weightOfLocal(words.slice(end - 2, end).join('')) : null;
      const w = words[end - 1];
      if (two != null && end >= 3) {
        tail.unshift({
          kind: 'weight',
          text: words.slice(end - 2, end).join(' '),
          value: two,
        });
        end -= 2;
      } else if (STYLE.test(w)) {
        tail.unshift({kind: 'style', text: w.toLowerCase()});
        end -= 1;
      } else if (weightOfLocal(w) != null) {
        tail.unshift({
          kind: 'weight',
          text: w,
          value: /** @type {number} */ (weightOfLocal(w)),
        });
        end -= 1;
      } else if (NUMBERISH.test(w) && /[a-z%]$/i.test(w)) {
        tail.unshift({kind: 'size', text: w});
        end -= 1;
      } else if (
        end >= 2 &&
        /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?$/i.test(w) &&
        familyBefore(end - 1)
      ) {
        // A number after a family the editor knows, in any form CSS reads
        // (Inter 650, Inter 450.5, Inter +500, Inter 1e3), is no part of its
        // name: from 1 to 1000 a weight, the rung offered the nearest; any
        // other number (Inter 1500) a number where a family goes.
        const n = Number(w);
        tail.unshift(
          n >= 1 && n <= 1000
            ? {kind: 'weight', text: w, value: n}
            : {kind: 'number', text: w},
        );
        end -= 1;
      } else if (end >= 2 && wordTypo(w) && familyBefore(end - 1)) {
        // A weight or style word with a typo after a family the editor
        // knows (Georgia Blod) is that word: the one typo limit reads it.
        const meant = /** @type {string} */ (wordTypo(w));
        tail.unshift(
          STYLE.test(meant)
            ? {kind: 'style', text: meant, typo: true}
            : {
                kind: 'weight',
                text: meant,
                value: /** @type {number} */ (weightOfLocal(meant)),
                typo: true,
              },
        );
        end -= 1;
        // A bare number that is no weight is part of the name (Source Sans
        // 3); only a separate list item is a number that is no family.
      } else break;
    }
    const base = words.slice(0, end).join(' ');
    // Only those words: alone, a font shorthand (read where the font dial
    // reads one); in a list of several, an item that is no family.
    if (!base) {
      if (pieces.length < 2) return null;
      for (const t of tail) {
        if (t.kind === 'weight') weight ??= t.value ?? null;
        else if (t.kind === 'style') style ??= t.text;
        else if (t.kind === 'size') {
          size = true;
          sizeTyped ??= t.text;
        }
      }
      continue;
    }
    /**
     * A family name read for a typo: of a generic, or (on the font dial,
     * alone) of a preset: that name; or of a font a system ships (arail
     * is Arial, Menol is Menlo), on any font list: one known-family rule.
     * Only a generic or a preset the editor offers is a typo (`editor`): a
     * family it does not know near a font a system ships may be a real
     * family (Corben, Gabriela), kept as typed, with a note.
     */
    const typoOf = n => {
      const generic = genericOf(n);
      const knownNames = [
        ...(presets && pieces.length === 1 ? PRESETS : []),
        ...SYSTEM_FONT_NAMES,
      ];
      const unknown = !generic && !isSystemFamily(cssUnescape(n));
      /** The known names a typo is near. */
      const hitsIn = names =>
        unknown ? names.filter(k => typoNear(bare(n), bare(k))) : [];
      /** The bare distance to a name. */
      const distance = k => editDistanceWithin(bare(n), bare(k), 99);
      /** The nearest spelling among names of one family, else null. */
      const oneReadingHits = hits =>
        hits.length && new Set(hits.map(familyOfKnown)).size === 1
          ? hits.reduce((best, hit) =>
              distance(hit) < distance(best) ? hit : best,
            )
          : null;
      // The presets are read first, alone or in a list: a typo of one
      // (Corier is courier, even beside Corbel) is that preset, offered at
      // the nearest spelling of the family it names (Segoe IU is Segoe UI).
      // A preset and the family it names are one reading. In a list, where
      // a preset's own word is no family, it is offered as its family.
      const presetHit = oneReadingHits(presets ? hitsIn(PRESETS) : []);
      const presetWord = presetHit
        ? (oneReadingHits(
            hitsIn(knownNames).filter(
              h => familyOfKnown(h) === familyOfKnown(presetHit),
            ),
          ) ?? familyNamed(presetHit))
        : null;
      const editor = generic ?? presetWord;
      const near = presetWord ?? oneReadingHits(hitsIn(knownNames));
      return {editor, near};
    };
    if (!tail.length) {
      const {editor, near} = typoOf(name);
      if (editor) {
        misspelled = true;
        kept.push(editor);
        asTyped.set(kept.length - 1, JSON.stringify(name));
      } else {
        if (near) notes.push({name, near});
        kept.push(name);
      }
      continue;
    }
    // A name with words after it that no family the editor knows starts
    // with: the whole name and the family before the words are read for
    // a typo by the same rule (Arail Black is near Arial Black; Georiga
    // Bold is Georgia and a weight).
    if (!known(base)) {
      const whole = typoOf(name);
      if (whole.editor) {
        misspelled = true;
        kept.push(whole.editor);
        asTyped.set(kept.length - 1, JSON.stringify(name));
        continue;
      }
      if (whole.near) {
        notes.push({name, near: whole.near});
        kept.push(name);
        continue;
      }
      const head = typoOf(base);
      if (head.editor) {
        misspelled = true;
        for (const t of tail) {
          if (t.kind === 'weight') weight ??= t.value ?? null;
          else if (t.kind === 'style') style ??= t.text;
          else if (t.kind === 'size') {
            size = true;
            sizeTyped ??= t.text;
          } else number = true;
        }
        kept.push(head.editor);
        asTyped.set(kept.length - 1, JSON.stringify(name));
        continue;
      }
      if (head.near) {
        // The family near the name, and the weight its words name set the
        // way set takes it (Arail Bold: arial, and headings bold).
        const w = tail.find(t => t.kind === 'weight')?.value;
        notes.push({
          name,
          near: head.near,
          ...(w != null
            ? {
                rung: Object.entries(HEADING_WEIGHTS).reduce((a, b) =>
                  Math.abs(Number(b[1]) - w) < Math.abs(Number(a[1]) - w)
                    ? b
                    : a,
                )[0],
              }
            : {}),
        });
        kept.push(name);
        continue;
      }
    }
    // Words only (no number or size): part of the name unless the whole
    // name is unknown and a family the editor knows starts the name before
    // them (Inter Bold, Inter Tight Bold). A family it does not know may end
    // in such a word (Archivo Black), so its name is kept whole; a number is
    // no word of a family, so it is read as a weight after any name.
    const knownStart = base
      .split(/\s+/)
      .some((_, i, all) => known(all.slice(0, i + 1).join(' ')));
    if (
      tail.every(
        t =>
          t.kind === 'style' ||
          (t.kind === 'weight' && !/^[-+.\d]/.test(t.text)),
      ) &&
      !(!known(name) && knownStart)
    ) {
      // A family the editor does not know whose last words are a weight or
      // style (Bodoni Moda Bold) may be a real family (Archivo Black): kept
      // as typed, and said, with the lines for the family and its weight.
      if (!known(name)) {
        const w = tail.find(t => t.kind === 'weight')?.value;
        notes.push({
          name,
          near: base,
          words: tail.map(t => t.text).join(' '),
          ...(w != null
            ? {
                rung: Object.entries(HEADING_WEIGHTS).reduce((a, b) =>
                  Math.abs(Number(b[1]) - w) < Math.abs(Number(a[1]) - w)
                    ? b
                    : a,
                )[0],
              }
            : {}),
        });
      }
      kept.push(name);
      continue;
    }
    for (const t of tail) {
      if (t.kind === 'weight') weight ??= t.value ?? null;
      else if (t.kind === 'style') style ??= t.text;
      else if (t.kind === 'size') {
        size = true;
        sizeTyped ??= t.text;
      } else number = true;
    }
    kept.push(base);
    // A word read through a typo keeps the name as typed on offer too;
    // with a style word, which no font line sets, it is answered as the
    // exact words are.
    if (tail.some(t => t.typo) && !tail.some(t => t.kind === 'style')) {
      misspelled = true;
      asTyped.set(kept.length - 1, JSON.stringify(name));
    }
  }
  if (
    weight == null &&
    !size &&
    !style &&
    !number &&
    !quotedGeneric &&
    !misspelled &&
    !joined
  ) {
    return null;
  }
  const rung =
    weight != null
      ? Object.entries(HEADING_WEIGHTS).reduce((a, b) =>
          Math.abs(Number(b[1]) - weight) < Math.abs(Number(a[1]) - weight)
            ? b
            : a,
        )[0]
      : null;
  return {
    why:
      weight != null
        ? 'holds a weight where a family goes, so the browser reads it as a family named that and falls back'
        : size
          ? 'holds a size where a family goes, so the browser reads it as a family named that and falls back'
          : style
            ? 'holds a style where a family goes, so the browser reads it as a family named that and falls back'
            : number
              ? 'holds a number where a family goes (a weight is a number from 1 to 1000, a size has a unit), so the browser reads it as a family named that and falls back'
              : quotedGeneric
                ? 'quotes a generic family, which makes it a family named that, so there is no generic to fall back to'
                : joined && !misspelled
                  ? 'names families the editor knows with no comma between them, so the browser reads one family named that, which no system has; a family the editor does not know is kept as written when it is quoted'
                  : 'is near a generic family or font the editor knows; a family the editor does not know is kept as written when it is quoted',
    families: kept.join(', '),
    asTyped:
      misspelled || joined
        ? kept
            .map((k, i) => asTyped.get(i) ?? k)
            .filter(Boolean)
            .join(', ')
        : null,
    rung,
    size,
    textSize: sizeTyped ? textSizePxLocal(sizeTyped) : null,
    style,
  };
}

/**
 * Astryx 0.7.17 textSizePx: a size as a number of px (a rem or em size at
 * 16px), null when it is not a fixed size. Copy debris around the size is
 * not part of it.
 */
function textSizePxLocal(v) {
  const bare = withoutCopyDebris(
    String(v)
      .replace(/^\s*(["'])(.*)\1\s*$/, '$2')
      .replace(/\s*!\s*important\s*/i, '')
      .replace(/[;,]+\s*$/, ''),
  );
  const plain = bare.trim()
    .replace(/(\d)\.(?=[a-z%]*$)/i, '$1')
    .replace(/(\d)\s+(?=[a-z%])/gi, '$1')
    .replace(/\s*([*/+()-])\s*/g, '$1')
    .replace(/^(\d+),(\d+)/, '$1.$2');
  const calc =
    /^calc\((\d*\.?\d+)(px|rem|em)?([*/+-])(\d*\.?\d+)(px|rem|em)?\)$/i.exec(plain);
  if (calc) {
    const px = (n, u) => Number(n) * (u && /r?em/i.test(u) ? 16 : 1);
    const [a, b] = [px(calc[1], calc[2]), px(calc[4], calc[5])];
    const op = calc[3];
    const r = op === '+' || op === '-'
      ? (op === '+' ? a + b : a - b)
      : op === '*'
        ? (calc[2] ? a * Number(calc[4]) : a * Number(calc[4]))
        : (calc[2] ? a / Number(calc[4]) : a / Number(calc[4]));
    return Number.isFinite(r) ? Math.round(r * 100) / 100 : null;
  }
  const m = /^(\d*\.?\d+)(px|rem|em)?$/i.exec(plain);
  if (!m) return null;
  const n = Number(m[1]) * (m[2] && /r?em/i.test(m[2]) ? 16 : 1);
  return Number.isFinite(n) ? n : null;
}

/**
 * The spelling a font setting is stored in, as Astryx 0.7.17's set path
 * persists it: a pasted declaration or shorthand wrapper, copy debris and a
 * trailing comma are read away, and on the font dial a lone family that
 * exactly names a preset (or the preset's own family) is the preset's key
 * (`font-family: Inter, sans-serif;` stores `Inter, sans-serif`; `Inter,`
 * stores `Inter`; dial `Poppins,` stores `poppins`). Family lists keep
 * their typed spelling otherwise: case is real input for a custom stack.
 * Null when the value is not a font list at all (an empty read).
 * @param {string} value
 * @param {{dial?: boolean}} [options] dial: the row is the font dial itself
 * @returns {string | null}
 */
export function readFontSettingValue(value, {dial = false} = {}) {
  let read = withoutCopyDebris(pastedFont(value) ?? value);
  // A trailing comma is copy debris around the list (withoutDebris's comma
  // arm); inside the list an empty piece is no family either. Typed input is
  // stored in the family spelling CSS reads: Unicode space separators are one
  // ordinary space, and each run collapses (`Open\tSans` stores `Open Sans`).
  // This is deliberately not a saved-settings readAsMeant rewrite.
  read = read.replace(/,+\s*$/, '').trim()
    .replace(/[\s\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]+/g, ' ');
  if (!read) return null;
  if (dial) {
    const pieces = familyPieces(read) ?? [];
    // A generic family stays as typed (`system-ui` is itself the value, not
    // the system preset); any other lone family naming a preset or its own
    // family stores the preset key (`Georgia` stores `georgia`).
    if (pieces.length === 1 && !GENERIC_FAMILIES.includes(fontKey(pieces[0].name))) {
      const typed = fontKey(pieces[0].name);
      for (const table of [FONTS, OPEN_FONT_FAMILIES]) {
        for (const [key, entry] of Object.entries(table)) {
          const family = Array.isArray(entry) ? entry[0] : entry;
          if (typed === key || typed === fontKey(family)) return key;
        }
      }
    }
  }
  return read;
}

/**
 * The families in a font list value whose @fontsource package the project
 * has installed, as Astryx 0.7.17's knownFamily reads them: an installed
 * font package makes its family one the editor knows, wherever the list is
 * judged. Bounded to the families the value itself names; never a scan.
 * @param {string} value
 * @param {string} folder the theme folder resolution starts from
 * @returns {string[]}
 */
export function fontsourceInstalledFamilies(value, folder) {
  const pieces = familyPieces(withoutCopyDebris(pastedFont(value) ?? value)) ?? [];
  const resolve = createRequire(join(folder, 'package.json')).resolve;
  const installed = [];
  const resolves = pkg => {
    for (const specifier of [pkg, `${pkg}/package.json`]) {
      try {
        resolve(specifier);
        return true;
      } catch (error) {
        if (error.code !== 'MODULE_NOT_FOUND' && error.code !== 'ERR_PACKAGE_PATH_NOT_EXPORTED' &&
            error.code !== 'ERR_INVALID_PACKAGE_CONFIG' && error.code !== 'ERR_INVALID_PACKAGE_TARGET') throw error;
      }
    }
    return false;
  };
  for (const piece of pieces) {
    const name = familySpaces(piece.name).trim();
    if (!name) continue;
    // A weight or style word can follow the family (Cabin Bold): the family
    // a piece starts with is read longest first, as the list reader reads it.
    const words = name.split(/\s+/);
    for (let count = words.length; count >= 1; count--) {
      const family = words.slice(0, count).join(' ');
      const {pkg} = fontsourcePackage(family);
      if (pkg && resolves(pkg)) {
        installed.push(family);
        break;
      }
    }
  }
  return installed;
}

/**
 * The set-path refusal of a font-family value as Astryx 0.7.17 composes it
 * from fontListProblem: `line` is the verdict word for word (the reason,
 * the families the list means, and where the weight, size or style is set
 * instead) and `repair` the value the fixed `set` offers as its first
 * suggestion — the families the verdict itself names (quoted as a font
 * list writes them), the list fontListMeant reads, or the broken stack
 * with its empty pieces dropped. Null when the list is a family list as
 * written. This is the editor's set-path judgment only: the compile path
 * accepts weight-like and unknown names because they may be real installed
 * or @font-face fonts, so compile diagnostics must not call this.
 *
 * The oracle never prints the repair inside the verdict: its message is
 * the line alone (probed through the fixed CLI's themeEditSet, 0.7.17) and
 * the repair travels in the refusal's suggestions, which vetSuggestions
 * and the carryTyped gate may still drop. A caller that folds the repair
 * into the line (the compile, whose errors are one string) does so itself;
 * a caller that replays the oracle reads the two channels apart.
 * @param {string} thing the token or property the value was typed for
 * @param {string} value
 * @returns {{line: string, repair: string | null} | null}
 */
export function fontListSetRefusal(thing, value, options = {}) {
  const input = readFontSettingValue(value, {dial: thing === 'font'}) ?? String(value).trim();
  // Astryx 0.7.17 checkSetting's order: the family-list judgment answers
  // first (a comma missing before a generic is the joined-families reading
  // when both halves are families the editor knows), then the malformed-list
  // readings of fontListMeant, whose refusal names the meant list in its
  // run, never a takes-families suffix.
  const quotedList = list => list.split(/\s*,\s*/).map(piece => cssFamily(piece, true)).join(', ');
  const problem = fontListInputProblem(input, options);
  if (problem) {
    // Astryx 0.7.17 _check.mjs:3919, word for word.
    // A size, weight or style in a family place redirects to its own
    // setting first, so no repair of this setting is the first suggestion.
    return {
      line: `"${input}" ${problem.why}. ${thing} takes the families${problem.families ? ` (${problem.families})` : ''}${problem.size ? '; a size is set with text-size or a --font-size-* token' : problem.rung ? '; a weight is set with headings, font-weight or a --font-weight-* token' : problem.style ? '; a style is set with font-style on a part' : ''}.`,
      repair: problem.families && !problem.size && !problem.rung && !problem.style ? quotedList(problem.families) : null,
    };
  }
  const fixed = fontListMeant(input);
  if (fixed) {
    return {
      line: `"${input}" names a family that exists nowhere: ${fixed.why}.`,
      repair: quotedList(fixed.value),
    };
  }
  // An empty family (`""`, a trailing comma) or one quoted name holding
  // commas is a broken stack: the browser drops the fallback after it.
  const pieces = familyPieces(input);
  if (
    pieces &&
    (pieces.some(f => !f.name) ||
      pieces.some(f => f.quoted && f.name.includes(',')))
  ) {
    const kept = pieces.map(f => f.name).filter(Boolean);
    return {
      line: `${thing} is a font family list with a name for each family; "${input}" is not one.`,
      repair: kept.length ? quotedList(kept.join(', ')) : null,
    };
  }
  return null;
}

/**
 * The verdict line of {@link fontListSetRefusal} alone: the oracle's first
 * line, word for word, without the repair its suggestions channel carries.
 * @param {string} thing the token or property the value was typed for
 * @param {string} value
 * @returns {string | null}
 */
export function fontListSetProblem(thing, value, options = {}) {
  return fontListSetRefusal(thing, value, options)?.line ?? null;
}

/**
 * A font verdict with its repair folded in, as the compile's one-string
 * errors carry it: the line, then ` Use "<repair>".` when a repair is
 * offered — the shape every Vue refusal embeds its fixed repair in.
 * @param {{line: string, repair: string | null} | null} refusal
 * @returns {string | null}
 */
export function fontListRefusalFolded(refusal) {
  if (!refusal) return null;
  return refusal.repair != null ? `${refusal.line} Use ${JSON.stringify(refusal.repair)}.` : refusal.line;
}

export const fontRoles = ['body', 'heading', 'code'];

export function fontDial(value, role, base) {
  const font = fontOf(value);
  if (!font) return null;
  const hasStack = value.includes(',');
  if (!hasStack && !Object.hasOwn(FONTS, value) && !Object.hasOwn(OPEN_FONT_FAMILIES, value)) {
    for (const baseRole of ['heading', 'body', 'code']) {
      const stack = base[`--font-family-${baseRole}`];
      if (!stack?.includes(',') || fontKey(fontOf(stack)?.family) !== fontKey(font.family)) continue;
      font.fallbacks = stack.slice(stack.indexOf(',') + 1).trim();
      break;
    }
  }
  if (role === 'code' && !hasStack && !/monospace/.test(font.fallbacks)) {
    font.fallbacks = 'ui-monospace, monospace';
  }
  return font;
}

const packageAliases = {'source-serif': 'source-serif-4', geist: 'geist-sans'};

function fontsourcePackage(family) {
  const name = cssUnescape(family.replace(/["']/g, '')).trim();
  const preset = Object.keys(OPEN_FONT_FAMILIES).find(key =>
    fontKey(OPEN_FONT_FAMILIES[key]) === fontKey(name),
  );
  if (preset) return {name, pkg: `@fontsource/${packageAliases[preset] ?? preset}`, known: true};
  const variable = /^(.+?)\s+variable$/i.exec(name);
  const key = (variable?.[1] ?? name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return {name, pkg: key ? `${variable ? '@fontsource-variable' : '@fontsource'}/${key}` : null, known: false};
}

export function fontDialWarnings({typography, values, folder}) {
  const resolve = createRequire(join(folder, 'package.json')).resolve;
  const warnings = [];
  const seen = new Set();
  for (const role of fontRoles) {
    const family = typography[role]?.family;
    if (!family) continue;
    const exact = values.get(`--font-family-${role}`)?.light;
    if (exact != null && fontKey(exact.split(',')[0]) !== fontKey(family)) continue;
    const {name, pkg, known} = fontsourcePackage(family);
    if (!pkg || seen.has(pkg)) continue;
    seen.add(pkg);
    let installed = false;
    for (const specifier of [pkg, `${pkg}/package.json`]) {
      try {
        resolve(specifier);
        installed = true;
        break;
      } catch (error) {
        if (error.code !== 'MODULE_NOT_FOUND' && error.code !== 'ERR_PACKAGE_PATH_NOT_EXPORTED' &&
            error.code !== 'ERR_INVALID_PACKAGE_CONFIG' && error.code !== 'ERR_INVALID_PACKAGE_TARGET') throw error;
      }
    }
    if (installed) {
      warnings.push(`${name} is installed (${pkg}). If the app does not already load it, add import '${pkg}'; to the app entry.`);
    } else if (known) {
      warnings.push(`${name} is unavailable until the app loads a font file. To use Fontsource, add ${pkg} to the app and import it in the app entry. The font falls back until loaded.`);
    }
  }
  return warnings;
}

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

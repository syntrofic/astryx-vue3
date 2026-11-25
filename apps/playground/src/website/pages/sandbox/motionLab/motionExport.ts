// Copyright (c) Meta Platforms, Inc. and affiliates.
// Motion Lab export helpers from Astryx Sandbox 0.7.17 (MIT).
import {AUDIT_COUNTS} from './__generated__/motionAudit';
import {parseMs} from './motionLabStore';
import {CURRENT_EASE, PRIMITIVE_DURATIONS, SEMANTIC_DURATIONS, SEMANTIC_EASES, SPRINGS, STAGGERS} from './motionTokens';
import {isNamedCurve, parseBezier} from './spring';

const PRIMITIVE_MS = new Map(PRIMITIVE_DURATIONS);

/** The brief's budget for the sweep, against the measured total. */
export const BRIEF_HARDCODED_BUDGET = 28;

type CodeLine = {readonly text: string; readonly added?: boolean};

export function formatCodeLines(lines: ReadonlyArray<CodeLine>): {
  code: string;
  highlightLines: number[];
} {
  return {
    code: lines.map(line => line.text).join('\n'),
    highlightLines: lines
      .map((line, i) => (line.added === true ? i + 1 : 0))
      .filter(n => n > 0),
  };
}

/**
 * The token block. Semantic durations emit as `var(--primitive)` — the pattern
 * `typeScaleDefaults` already uses for type — so a theme retunes both layers at
 * once. A value tuned away from its primitive cannot alias, and says so.
 */
export function tokenBlockLines(
  rawToken: (token: string) => string,
): ReadonlyArray<CodeLine> {
  const durationLines = SEMANTIC_DURATIONS.map(duration => {
    const ms = parseMs(rawToken(duration.name));
    const primitiveMs =
      duration.primitive != null
        ? PRIMITIVE_MS.get(duration.primitive)
        : undefined;
    if (primitiveMs != null && primitiveMs === ms) {
      return {
        text: `  '${duration.name}': 'var(${duration.primitive})',`,
        added: true,
      };
    }
    const drift =
      primitiveMs != null
        ? ` // tuned off ${duration.primitive} (${primitiveMs}ms) — move the primitive or accept the fork`
        : ' // no primitive: the reduced-motion escape';
    return {text: `  '${duration.name}': '${ms}ms',${drift}`, added: true};
  });

  return [
    {text: '// @astryxdesign/core/src/theme/tokens.stylex.ts'},
    {
      text: '// Additions only. The nine primitives and --ease-standard do not move.',
    },
    {text: ''},
    {text: 'export const easeDefaults = {'},
    {
      text: `  '${CURRENT_EASE.name}': '${CURRENT_EASE.value}', // kept; deprecated in docs, not in code`,
    },
    ...SEMANTIC_EASES.map(ease => ({
      text: `  '${ease.name}': '${rawToken(ease.name)}',`,
      added: true,
    })),
    {text: '} as const;'},
    {text: ''},
    {text: 'export const easeVars = stylex.defineVars(easeDefaults);'},
    {text: ''},
    {text: 'export const durationDefaults = {'},
    ...PRIMITIVE_DURATIONS.map(([name, ms]) => ({
      text: `  '${name}': '${ms}ms',`,
    })),
    {text: ''},
    {
      text: '  // Semantic layer. Aliased, so the motion scale a theme sets still owns',
    },
    {text: '  // these — the same shape typeScaleDefaults uses for type.'},
    ...durationLines,
    {text: '} as const;'},
    {text: ''},
    {text: 'export const durationVars = stylex.defineVars(durationDefaults);'},
    {text: ''},
    {
      text: '// Stagger is a delay between siblings, not a duration, so it gets its own',
    },
    {text: '// group rather than widening DurationVarName.'},
    {text: 'export const staggerDefaults = {', added: true},
    ...STAGGERS.map(([name]) => ({
      text: `  '${name}': '${parseMs(rawToken(name))}ms',`,
      added: true,
    })),
    {text: '} as const;', added: true},
    {text: '', added: true},
    {
      text: 'export const staggerVars = stylex.defineVars(staggerDefaults);',
      added: true,
    },
  ];
}

/** Seconds and numbers — the shape Motion, WAAPI and canvas take. */
export function emitMirror(
  rawToken: (token: string) => string,
  springs: Readonly<Record<string, {duration: number; bounce: number}>>,
): string {
  const short = (name: string) =>
    name.replace(/^--(duration|ease|stagger)-/, '');
  const seconds = (name: string) =>
    Number((parseMs(rawToken(name)) / 1000).toFixed(3));
  const curve = (name: string) => {
    const value = rawToken(name);
    return isNamedCurve(value)
      ? JSON.stringify(value)
      : `[${parseBezier(value).join(', ')}]`;
  };

  return `// @generated from the Astryx theme by scripts/generate-motion-mirror.mjs.
// Values are resolved through resolveThemeTokens, so a theme that retunes the
// motion scale retunes this file too.

export const duration = {
${SEMANTIC_DURATIONS.map(d => `  ${short(d.name)}: ${seconds(d.name)},`).join('\n')}
} as const;

export const ease = {
${SEMANTIC_EASES.map(e => `  ${short(e.name)}: ${curve(e.name)},`).join('\n')}
} as const;

export const stagger = {
${STAGGERS.map(([name]) => `  ${short(name)}: ${seconds(name)},`).join('\n')}
} as const;

/** No CSS form, so authored here rather than mirrored. */
export const spring = {
${SPRINGS.map(
  s =>
    `  ${s.name}: {duration: ${(springs[s.name] ?? s).duration}, bounce: ${(springs[s.name] ?? s).bounce}},`,
).join('\n')}
} as const;`;
}

export const LINT_CODE = `// internal/eslint-plugin-xds/index.js — rule: xds/no-hardcoded-styles
//
// STYLE_PROPERTIES already covers type, spacing, radius and colour. It has no
// motion entry, which is why ${AUDIT_COUNTS.hardcodedTotal} hardcoded duration and easing values
// pass lint today. Six additions, in the shape the map already uses:

const STYLE_PROPERTIES = {
  // ...fontSize, padding, borderRadius, color — unchanged

  transitionDuration: {
    pattern: /^['"]?[\\d.]+m?s['"]?$/,
    tokenVar: 'durationVars',
    message: 'Use a duration token: var(--duration-*)',
    examples: ["durationVars['--duration-enter']"],
  },
  animationDuration: {
    pattern: /^['"]?[\\d.]+m?s['"]?$/,
    tokenVar: 'durationVars',
    message: 'Use a duration token: var(--duration-*)',
    examples: ["durationVars['--duration-continuous']"],
  },
  transitionDelay: {
    pattern: /^['"]?[\\d.]+m?s['"]?$/,
    tokenVar: 'staggerVars',
    message: 'Use var(--stagger-*) for a group offset, var(--duration-*) otherwise',
    examples: ["staggerVars['--stagger-base']"],
  },
  animationDelay: {
    pattern: /^['"]?[\\d.]+m?s['"]?$/,
    tokenVar: 'staggerVars',
    message: 'Use var(--stagger-*) for a group offset, var(--duration-*) otherwise',
    examples: ["staggerVars['--stagger-tight']"],
  },
  transitionTimingFunction: {
    pattern: /^['"]?(cubic-bezier\\([^)]*\\)|linear|ease(-in|-out|-in-out)?|steps\\([^)]*\\))['"]?$/,
    tokenVar: 'easeVars',
    message: 'Use an easing token: var(--ease-*)',
    examples: ["easeVars['--ease-entry']", "easeVars['--ease-exit']"],
  },
  animationTimingFunction: {
    pattern: /^['"]?(cubic-bezier\\([^)]*\\)|linear|ease(-in|-out|-in-out)?|steps\\([^)]*\\))['"]?$/,
    tokenVar: 'easeVars',
    message: 'Use an easing token: var(--ease-*)',
    examples: ["easeVars['--ease-linear']"],
  },
};

// One carve-out is needed. SKIP_VALUES lets '0', 'none' and 'auto' through for
// every property, which is right for padding and wrong for motion: it is what
// hides transitionProperty: 'none'. The structural rules below need to see it.`;

export const STRUCTURAL_CODE = `// A second visitor, because these are properties of the style object rather
// than of one value — the existing rule only ever looks at a single literal.

'motion/require-duration-with-property': {
  // transitionProperty with no duration in the same object inherits 0s and
  // animates nothing. Catches: ${AUDIT_COUNTS.noopTransitions} today.
},
'motion/require-curve-with-duration': {
  // A duration with no timing function silently gets the CSS default (ease),
  // which is a decision nobody made. Catches: ${AUDIT_COUNTS.durationWithoutCurve} today.
},
'motion/no-transition-all': {
  // transitionProperty: 'all' animates layout and paint properties nobody
  // intended. Catches: ${AUDIT_COUNTS.transitionAll} today — a ratchet, not a cleanup.
},`;

export const LINT_RULES: ReadonlyArray<{
  readonly rule: string;
  readonly allows: string;
  readonly catches: string;
  readonly kind: string;
}> = [
  {
    rule: 'transitionDuration / animationDuration',
    allows: 'var(--duration-*)',
    catches: `${AUDIT_COUNTS.hardcodedDuration} hardcoded durations`,
    kind: 'value',
  },
  {
    rule: 'transitionDelay / animationDelay',
    allows: 'var(--stagger-*), var(--duration-*)',
    catches: 'included in the count above',
    kind: 'value',
  },
  {
    rule: 'transitionTimingFunction / animationTimingFunction',
    allows: 'var(--ease-*)',
    catches: `${AUDIT_COUNTS.hardcodedEasing} hardcoded curves`,
    kind: 'value',
  },
  {
    rule: 'motion/require-duration-with-property',
    allows: 'a duration beside every transitionProperty',
    catches: `${AUDIT_COUNTS.noopTransitions} no-op transition`,
    kind: 'structural',
  },
  {
    rule: 'motion/require-curve-with-duration',
    allows: 'a curve beside every duration',
    catches: `${AUDIT_COUNTS.durationWithoutCurve} durations with no declared curve`,
    kind: 'structural',
  },
  {
    rule: 'motion/no-transition-all',
    allows: 'named properties only',
    catches: `${AUDIT_COUNTS.transitionAll} today — prevents regressions`,
    kind: 'structural',
  },
];

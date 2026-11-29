// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/theme/defineTheme.ts

/**
 * defineTheme — Create an Astryx theme from a flat token map.
 *
 * 移植范围（见 docs/parity/Theme.md）：
 * - 支持：`name`、`extends`、`tokens`（含 [light, dark] 元组）、`localTokens`、
 *   `components`、`palette`、`syntax`、`typography`、`radius`、`color`、`motion`、
 *   `onDark`/`onLight`及环境适配。
 * - 图标、图标槽和指示器由主题注册表解析。
 *
 * Token values can be:
 * - A string: used as-is for both light and dark modes
 * - A [light, dark] tuple: converted to light-dark(light, dark)
 */

import {deepMergeComponents} from './mergeComponents';
import {resolveLocalTokenContract} from './localTokens';
import type {
  ComponentIconMap,
  ComponentIconSlotName,
  ComponentIconStaticMap,
  IconEntry,
  IconName,
  IconNodeValue,
  NamespacedIconName,
  StoredComponentIconValue,
} from '../components/Icon/registry';
import type {IndicatorRegistry} from '../components/Indicator/Indicator.types';
import {resolveOnMedia, type OnMediaOverrides, type ResolvedOnMedia} from './onMediaTokens';
import {registerTheme} from './themeRegistry';
import {tokenDefaults} from './tokenDefaults';
import {
  normalizeThemeAdaptations,
  resolveThemeAdaptationRules,
  resolveThemeGenerativeAxes,
  type ThemeGenerativeAxes,
  type NormalizedThemeAdaptations,
  type ResolvedThemeAdaptationRule,
  type ThemeAdaptations,
} from './themeAdaptations';
import type {
  borderDefaults,
  colorDefaults,
  durationDefaults,
  easeDefaults,
  focusDefaults,
  fontWeightDefaults,
  radiusDefaults,
  shadowDefaults,
  sizeDefaults,
  spacingDefaults,
  textSizeDefaults,
  typeScaleDefaults,
  typographyDefaults,
} from './tokens.stylex';
import type {DomainTokenName} from './domainTokenDefaults';
import type {TypographyConfig} from './types';
import {resolveThemeValues} from './resolveThemeValues';
import type {RadiusScaleConfig} from './expandRadiusScale';
import type {ColorScaleConfig} from './expandColorScale';
import type {SyntaxThemeDefinition} from './syntax/defineSyntaxTheme';
import type {ThemePalette as GeneratedThemePalette} from './palette/types';
import {
  type ThemeMotionConfig,
  type MotionScaleConfig,
} from './themeMotion';

// =============================================================================
// Types
// =============================================================================

/** All valid Astryx core token names */
export type CoreTokenName =
  | keyof typeof colorDefaults
  | keyof typeof spacingDefaults
  | keyof typeof sizeDefaults
  | keyof typeof borderDefaults
  | keyof typeof focusDefaults
  | keyof typeof radiusDefaults
  | keyof typeof shadowDefaults
  | keyof typeof durationDefaults
  | keyof typeof easeDefaults
  | keyof typeof typographyDefaults
  | keyof typeof textSizeDefaults
  | keyof typeof fontWeightDefaults
  | keyof typeof typeScaleDefaults;

/** All valid Astryx token names — core + domain tokens */
export type TokenName = CoreTokenName | DomainTokenName;

/**
 * Token value — either a single string or a [light, dark] tuple.
 * Tuples are converted to CSS light-dark() at theme creation time.
 */
export type TokenValue = string | [light: string, dark: string];

/**
 * A style block: CSS properties and pseudo-class overrides, as in a style
 * key's value. A color-mode key (`@light`, `@dark`) of a style key holds one.
 */
export type StyleBlock = Record<string, string | Record<string, string>>;

/**
 * CSS property values for a style rule.
 *
 * Keys are camelCase CSS properties with string values, OR pseudo-class
 * selectors (starting with `:`) mapping to nested property objects.
 *
 * The `@light` and `@dark` keys hold a style block that applies only where the
 * element's color mode is that mode.
 */
export type StyleOverrides = Record<
  string,
  string | Record<string, string> | StyleBlock
>;

/**
 * Component style overrides.
 *
 * Each top-level key is a component name (lowercase). Values are objects
 * mapping style keys to CSS property overrides:
 * - `base` — styles applied to all instances of the component
 * - `prop:value` — styles when a visual prop matches (e.g. `variant:secondary`)
 * - `prop:value+prop:value` — intersection of multiple props
 */
export type ComponentStyleMap = Record<string, Record<string, StyleOverrides>>;

// Preserve support for pre-resolved palette payloads used by existing themes.
type ThemePaletteInput = Omit<GeneratedThemePalette, 'recipe' | 'tokens'> & {
  recipe?: GeneratedThemePalette['recipe'];
  tokens: Readonly<Record<string, string | readonly [string, string]>>;
};

/**
 * Input to defineTheme.
 */
type ThemeIconEntries<Variant extends string> = Partial<Record<IconName | NamespacedIconName, IconEntry<Variant>>>;
type ThemeIconNodes = Partial<Record<IconName | NamespacedIconName, IconNodeValue>>;

/**
 * The variant names a base theme lists: exact for a theme from `defineTheme`,
 * any string for another `DefinedTheme`, none without a base.
 */
type BaseThemeIconVariant<Base> = Base extends DefinedTheme
  ? '__iconVariant' extends keyof Base
    ? Base extends {name: string; __iconVariant?(variant: infer Variant): void}
      ? Extract<Variant, string>
      : string
    : string
  : never;

/**
 * The variant names a theme lists: its own `iconVariants` when it sets the
 * field, otherwise the list it inherits from `extends`.
 */
type ThemeIconVariant<
  IconVariants extends ReadonlyArray<string> | undefined,
  Base,
> = [IconVariants] extends [ReadonlyArray<infer Variant extends string>]
  ? Variant
  : BaseThemeIconVariant<Base>;

/**
 * The same names, as a type `defineTheme` does not infer from: only
 * `iconVariants` and `extends` decide a theme's names, never the parameter
 * types of its icon entry functions.
 */
type ThemeIconEntryVariant<
  IconVariants extends ReadonlyArray<string> | undefined,
  Base,
> = [ThemeIconVariant<IconVariants, Base>][IconVariants extends unknown
  ? 0
  : never];

export interface DefineThemeInput<
  IconVariants extends ReadonlyArray<string> | undefined =
    ReadonlyArray<string> | undefined,
  Base extends DefinedTheme | undefined = DefinedTheme | undefined,
> {
  /** Theme name — used for data-astryx-theme attribute and identification */
  name: string;

  /**
   * Base theme to extend. When provided, the new theme starts with everything
   * the base resolved to — tokens, component overrides and its
   * `onDark`/`onLight` surfaces — then applies this input on top. The base
   * theme's values have lowest precedence.
   */
  extends?: Base;

  /**
   * Unified typography configuration — fonts, scale, and weights.
   */
  typography?: TypographyConfig;

  /**
   * Motion configuration: the knobs (`tempo`, `character`) and/or a
   * `MotionScaleConfig`. `tempo` scales every duration token (clamped to
   * 0.75–1.5) and is written to `--_astryx-motion-tempo` for the animator;
   * `character` picks the entrance/move curves. Explicit `tokens` win.
   */
  motion?: ThemeMotionConfig;
  /** Generate the theme’s radius scale. */
  radius?: RadiusScaleConfig;
  /** Generate the theme’s accent and neutral ramps. */
  color?: ColorScaleConfig;
  /** Default syntax colors, overridden by explicit tokens or a SyntaxTheme provider. */
  syntax?: SyntaxThemeDefinition;

  /** Token overrides — flat map of CSS custom property names to values.
   *  Values can be a string or [light, dark] tuple.
   *  Only include tokens you want to override; defaults fill the rest. */
  tokens?: Partial<Record<TokenName, TokenValue>>;

  /**
   * Colors made from a few seeds by `themePalette()`: its resolved tokens and
   * part styles. `tokens` and `components` still win, one by one.
   */
  palette?: ThemePaletteInput;

  /** Theme-family-local values keyed by any valid CSS custom-property name. */
  localTokens?: Record<string, TokenValue>;

  /**
   * Component style overrides — keyed by component name (lowercase).
   * Each entry maps style keys to CSS property overrides, scoped under
   * the theme's data-astryx-theme attribute via @scope.
   */
  components?: ComponentStyleMap;

  /** Semantic icon entries, keyed by icon name. */
  icons?: ThemeIconEntries<ThemeIconEntryVariant<IconVariants, Base>>;
  /** This theme's supported requests. An omitted list inherits the base list. */
  iconVariants?: IconVariants;
  /** Replace individual icon slots used by components. */
  componentIcons?: ComponentIconMap<ThemeIconEntryVariant<IconVariants, Base>>;
  /** Replace individual selection indicator families. */
  indicators?: IndicatorRegistry;

  /** Overrides for content on a dark surface (e.g. inverted toast). */
  onDark?: OnMediaOverrides;
  /** Overrides for content on a light surface. */
  onLight?: OnMediaOverrides;

  /** Ordered environment-conditioned theme writes and viewport width points. */
  adaptations?: ThemeAdaptations;
}

/** A defined theme — ready to pass to <Theme> */
export interface DefinedTheme {
  /** Theme name */
  name: string;
  /** Token overrides — only the tokens the consumer specified */
  tokens: Record<string, string>;
  /** Resolved theme-family-local token declarations. */
  localTokens?: Record<string, string>;
  /** Component style overrides */
  components?: ComponentStyleMap;
  icons?: ThemeIconNodes;
  iconVariants?: readonly string[];
  componentIcons?: ComponentIconStaticMap;
  indicators?: IndicatorRegistry;
  /** @internal */
  __icons?: ThemeIconEntries<never>;
  /** @internal */
  __iconEntryVariants?: Record<string, readonly string[] | undefined>;
  /** @internal */
  __componentIcons?: Partial<Record<string, StoredComponentIconValue>>;
  /** Whether this theme has been pre-compiled by theme build CLI */
  __built?: true;
  /**
   * Raw input tokens preserved from defineTheme() input.
   * Keeps [light, dark] tuples intact for programmatic access
   * (e.g. data viz, canvas rendering) without parsing light-dark() strings.
   * @internal
   */
  __inputTokens?: Partial<Record<string, TokenValue>>;
  /** Exact owner theme for every inherited local-token declaration. @internal */
  __localTokenOwners?: Record<string, string>;
  /** Exact enrolled theme lineage; presence marks this theme as enrolled. @internal */
  __localTokenLineage?: string[];
  /**
   * Resolved on-media token overrides for dark surfaces.
   * @internal
   */
  __onDark?: ResolvedOnMedia;
  /** @internal */
  __onLight?: ResolvedOnMedia;
  /** @internal — built themes may carry resolved breakpoint metadata. */
  __adaptations?: NormalizedThemeAdaptations;
  /** @internal — built themes may carry resolved adaptation rules. */
  __adaptationRules?: ResolvedThemeAdaptationRule[];
  /** @internal — built themes may carry generative axes. */
  __axes?: ThemeGenerativeAxes;
}

/**
 * A theme produced by the current defineTheme implementation. `IconVariant`
 * is the names in its `iconVariants` list.
 */
export type ResolvedDefinedTheme<IconVariant extends string = string> =
  DefinedTheme & {
    __adaptations: NormalizedThemeAdaptations;
    __axes: ThemeGenerativeAxes;
    /**
     * Type-only: the names in `iconVariants`, so a theme that `extends` this
     * one types its icon entries by the list it inherits. Never set. Method
     * syntax keeps resolved themes with different lists assignable to each
     * other, as they were before the list existed. `astryx theme build` writes
     * the same marker into a built theme's declaration.
     * SYNC: packages/cli/api/theme/build/build.mjs (builtThemeType)
     * @internal
     */
    __iconVariant?(variant: IconVariant): void;
  };

// =============================================================================
// All defaults merged into a single flat map
// =============================================================================

export {tokenDefaults} from './tokenDefaults';
export type {ThemePalette} from './palette/types';

// =============================================================================
// Field validation
// =============================================================================

/**
 * Whether a theme carries a field the theme builders write (`__inputTokens`,
 * always present on the result of defineTheme()) or a built theme module's
 * `__built`. A plain object with a name and tokens is theme input, not a
 * theme: its values are not built (a light/dark pair is still an array), so
 * it is no base.
 */
function isBuiltTheme(theme: DefinedTheme): boolean {
  return '__inputTokens' in theme || theme.__built === true;
}

/**
 * Describe a rejected `extends` value for the error message — enough to tell a
 * missed import (`undefined`) from a module namespace or a plain object.
 */
function describeBadBase(value: unknown): string {
  if (value === undefined) {
    return 'undefined';
  }
  if (value === null) {
    return 'null';
  }
  if (typeof value !== 'object') {
    return typeof value;
  }
  const keys = Object.keys(value);
  return `an object with keys [${keys.slice(0, 4).join(', ')}${keys.length > 4 ? ', …' : ''}]`;
}

/**
 * The theme's palette, when it has one. A palette that `themePalette()` did
 * not make is refused.
 */
function readPalette(input: {
  name: string;
  palette?: unknown;
}): ThemePaletteInput | undefined {
  const {palette} = input;
  if (palette === undefined) {
    return undefined;
  }
  if (
    palette !== null &&
    typeof palette === 'object' &&
    (palette as {kind?: unknown}).kind === 'theme-palette' &&
    typeof (palette as {tokens?: unknown}).tokens === 'object'
  ) {
    return palette as ThemePaletteInput;
  }
  throw new Error(
    `defineTheme("${input.name}"): \`palette\` must be made by themePalette() from @astryxdesign/core/palette, got ${palette === null ? 'null' : typeof palette === 'object' ? 'a plain object' : typeof palette}. ` +
      `Wrap the seeds: palette: themePalette({accent: '#5b3cc4'}).`,
  );
}

/**
 * The palette's part styles under the theme's own: a part style the theme
 * sets wins, property by property.
 */
function withPaletteComponents(
  palette: ThemePaletteInput,
  own: ComponentStyleMap | undefined,
): ComponentStyleMap | undefined {
  const lifted: ComponentStyleMap = {};
  for (const [part, blocks] of Object.entries(palette.components ?? {})) {
    lifted[part] = {};
    for (const [block, lift] of Object.entries(blocks)) {
      const ownStyle = own?.[part]?.[block];
      const set = (property: string): boolean =>
        ownStyle != null && ownStyle[property] !== undefined;
      const style: Record<string, Record<string, string>> = {};
      for (const mode of ['@light', '@dark'] as const) {
        const values = Object.entries(lift[mode] ?? {}).filter(
          ([property]) => !set(property),
        );
        if (values.length) {
          style[mode] = Object.fromEntries(values);
        }
      }
      lifted[part]![block] = style;
    }
  }
  return deepMergeComponents(lifted, own);
}

/** Resolve a token value to a CSS string (`[light, dark]` → `light-dark(...)`). */
export function resolveTokenValue(value: TokenValue | readonly [string, string]): string {
  if (typeof value === 'string') {
    return value;
  }
  return `light-dark(${value[0]}, ${value[1]})`;
}

// =============================================================================
// Motion configuration
// =============================================================================

/** The slow band's duration tokens. */
const SLOW_BAND = [
  '--duration-slow-min',
  '--duration-slow',
  '--duration-slow-max',
] as const;

/**
 * The base's tokens for the duration-scale fields a child leaves unset
 * (spec:AST-108 FR5, field by field): a child that sets no `slow` of its own
 * regenerates only the fast and medium bands, so an inherited slow band stays
 * as the base's tokens hold it, at the ratio it was made with; and a child
 * that sets no `easing` keeps the base's `--ease-standard`, an explicit one
 * included, however many themes down either is inherited.
 */
function inheritedScaleTokens(
  base: DefinedTheme,
  baseMotion: ThemeMotionConfig,
  own: ThemeMotionConfig,
): Partial<Record<string, TokenValue>> | undefined {
  const names = [
    ...('slow' in baseMotion && !('slow' in own) ? SLOW_BAND : []),
    ...('easing' in baseMotion && !('easing' in own)
      ? (['--ease-standard'] as const)
      : []),
  ];
  if (names.length === 0) {
    return undefined;
  }
  const tokens = base.tokens as Record<string, string | undefined>;
  return Object.fromEntries(
    names.flatMap(name =>
      tokens[name] !== undefined ? [[name, tokens[name]]] : [],
    ),
  );
}

/**
 * Refuses a duration scale that is missing `fast`, `medium` or `ratio` after
 * inheritance. The scale applies only when all three are present, so a partial
 * one beside a knob (`{fast: 100, tempo: 1.2}`) would otherwise be dropped
 * silently, though its fields win over `tempo` (spec:AST-108 FR5). Adaptation
 * rules refuse the same in `completeMotion`.
 */
function assertCompleteMotionScale(
  motion: ThemeMotionConfig,
  themeName: string,
): void {
  const scale = motion as Partial<MotionScaleConfig>;
  const writesScale =
    scale.fast !== undefined ||
    scale.medium !== undefined ||
    scale.ratio !== undefined ||
    scale.slow !== undefined ||
    scale.easing !== undefined;
  if (
    writesScale &&
    (scale.fast === undefined ||
      scale.medium === undefined ||
      scale.ratio === undefined)
  ) {
    throw new Error(
      `defineTheme("${themeName}"): \`motion\` sets a duration scale field, so it must supply \`fast\`, \`medium\`, and \`ratio\` unless each missing field is inherited from \`extends\`.`,
    );
  }
}

// =============================================================================
// defineTheme
// =============================================================================

/**
 * Create an Astryx theme.
 *
 * Pass only the tokens you want to override — everything else inherits from
 * the Astryx defaults.
 */
const sourceParents = new WeakMap<DefinedTheme, DefinedTheme>();
const sourceTokens = new WeakMap<DefinedTheme, NonNullable<DefineThemeInput['tokens']>>();
const sourceComponentStyles = new WeakMap<DefinedTheme, NonNullable<DefineThemeInput['components']>>();
const sourceOnMedia = new WeakMap<DefinedTheme, {onDark?: OnMediaOverrides; onLight?: OnMediaOverrides}>();
const sourceAdaptations = new WeakMap<DefinedTheme, NonNullable<DefineThemeInput['adaptations']>>();

/** Immediate source parent, including families without local tokens. @internal */
export function definedThemeParent(theme: DefinedTheme): DefinedTheme | undefined {
  return sourceParents.get(theme);
}

/** Explicit page-wide tokens before inheritance. @internal */
export function definedThemeOwnTokens(theme: DefinedTheme): Readonly<NonNullable<DefineThemeInput['tokens']>> | undefined {
  return sourceTokens.get(theme);
}

/** Explicit component rules before inheritance or generated overrides. @internal */
export function definedThemeOwnComponents(theme: DefinedTheme): Readonly<NonNullable<DefineThemeInput['components']>> | undefined {
  return sourceComponentStyles.get(theme);
}

/**
 * Explicit on-dark/on-light surface overrides as authored, before the
 * defaults, the base surface and resolution are merged in. A theme that
 * sets neither surface has no entry, so a caller can tell "authored
 * nothing" apart from the resolved surface every theme carries.
 * @internal
 */
export function definedThemeOwnOnMedia(
  theme: DefinedTheme,
): Readonly<{onDark?: OnMediaOverrides; onLight?: OnMediaOverrides}> | undefined {
  return sourceOnMedia.get(theme);
}

/**
 * Explicit adaptation input as authored — width point overrides and rules
 * whose values are still the author's own shapes — before inheritance
 * prepends the base's rules and resolution lowers the values to concrete
 * CSS writes.
 * @internal
 */
export function definedThemeOwnAdaptations(theme: DefinedTheme): Readonly<NonNullable<DefineThemeInput['adaptations']>> | undefined {
  return sourceAdaptations.get(theme);
}

export function defineTheme<
  const IconVariants extends ReadonlyArray<string> | undefined = undefined,
  Base extends DefinedTheme | undefined = undefined,
>(
  input: DefineThemeInput<IconVariants, Base>,
): ResolvedDefinedTheme<ThemeIconVariant<IconVariants, Base>> {
  // A base that is not a theme is refused rather than ignored: `extends` used
  // to inherit nothing when its value was undefined, which is what a named
  // import silently resolving to the wrong module hands over, and the theme
  // then built into a plausible-looking stylesheet missing everything it was
  // supposed to inherit.
  if (
    'extends' in input &&
    isDefinedTheme(input.extends) &&
    !isBuiltTheme(input.extends)
  ) {
    throw new Error(
      `defineTheme("${input.name}"): \`extends\` must be a theme from defineTheme(), got a plain object named "${input.extends.name}", which is theme input, not a theme. ` +
        `Pass it through defineTheme() first (extends: defineTheme({...})), or import the theme its own file defines.`,
    );
  }
  if ('extends' in input && !isDefinedTheme(input.extends)) {
    throw new Error(
      `defineTheme("${input.name}"): \`extends\` must be a theme from defineTheme(), got ${describeBadBase(input.extends)}. ` +
        `Check that the import naming your base theme resolves to its source and exports that name — ` +
        `a generated \`<theme>.js\` artifact sitting next to the source exports \`<name>Theme\`, not the source's own export.`,
    );
  }

  const base = input.extends;
  const palette = readPalette(input);

  // Token precedence: base's resolved tokens (lowest), generated colors, palette tokens, then
  // this theme's explicit tokens (highest).
  const paletteTokens = Object.fromEntries(
    Object.entries(palette?.tokens ?? {}).map(([key, value]) => [key, resolveTokenValue(value)]),
  );
  const baseMotion = base?.__axes?.motion;
  const motionConfig = input.motion && baseMotion ? {...baseMotion, ...input.motion} : input.motion;
  if (motionConfig) assertCompleteMotionScale(motionConfig, input.name);
  const inheritedScale =
    input.motion && base && baseMotion
      ? inheritedScaleTokens(base, baseMotion, input.motion)
      : undefined;
  const ownComponents = palette
    ? withPaletteComponents(palette, input.components)
    : input.components;
  const {tokens, components} = resolveThemeValues({
    typography: input.typography,
    color: input.color,
    radius: input.radius,
    motion: motionConfig,
    syntax: input.syntax,
    tokens: {...inheritedScale, ...paletteTokens, ...input.tokens},
    components: ownComponents,
  }, base, {inheritedCharacter: baseMotion?.character});

  // On-media token overrides (base's resolved surface, then defaults, syntax colors, then
  // this theme's own overrides).
  const __onDark = resolveOnMedia('dark', input.onDark, base?.__onDark);
  const __onLight = resolveOnMedia('light', input.onLight, base?.__onLight);

  const localTokenContract = resolveLocalTokenContract(
    input,
    base,
    tokens,
    tokenDefaults,
  );

  const __inputTokens: Partial<Record<string, TokenValue>> | undefined =
    base?.__inputTokens || palette || input.tokens
      ? {
          ...base?.__inputTokens,
          ...(palette?.tokens as Partial<Record<string, TokenValue>> | undefined),
          ...input.tokens,
        }
      : undefined;

  const __axes = resolveThemeGenerativeAxes(base?.__axes, {
    typography: input.typography,
    color: input.color,
    radius: input.radius,
    motion: input.motion,
  });
  const __adaptations = normalizeThemeAdaptations(input.name, base?.__adaptations, input.adaptations);
  const __adaptationRules = resolveThemeAdaptationRules(
    input.name,
    __adaptations,
    __axes,
    tokens,
    localTokenContract?.localTokens,
    components,
  );

  const inheritedIcons = base?.__icons ?? base?.icons;
  const ownIcons: ThemeIconEntries<never> | undefined = input.icons;
  const entries = ownIcons && inheritedIcons ? {...inheritedIcons, ...ownIcons} : ownIcons ?? inheritedIcons;
  const icons = readThemeIconNodes(entries);
  const iconVariants = input.iconVariants !== undefined ? [...input.iconVariants] : base?.iconVariants;
  const entryVariants = inheritedIconVariants(entries, ownIcons, base, iconVariants);

  const inheritedSlots = base?.__componentIcons ?? base?.componentIcons;
  const slots = input.componentIcons === undefined
    ? inheritedSlots
    : {...inheritedSlots, ...withoutUndefined(input.componentIcons)};
  const componentIcons = staticComponentIcons(slots);
  const indicators = input.indicators && base?.indicators
    ? {...base.indicators, ...input.indicators}
    : input.indicators ?? base?.indicators;

  const theme: ResolvedDefinedTheme<ThemeIconVariant<IconVariants, Base>> = {
    name: input.name,
    tokens,
    ...(localTokenContract
      ? {
          localTokens: localTokenContract.localTokens,
          __localTokenOwners: localTokenContract.owners,
          __localTokenLineage: localTokenContract.lineage,
        }
      : {}),
    components,
    icons,
    ...(entries !== icons && {__icons: entries}),
    ...(iconVariants !== undefined && {iconVariants}),
    ...(entryVariants !== undefined && {__iconEntryVariants: entryVariants}),
    ...(componentIcons !== undefined && {componentIcons}),
    ...(slots !== componentIcons && {__componentIcons: slots}),
    indicators,
    __inputTokens,
    __onDark,
    __onLight,
    __adaptations,
    __adaptationRules,
    __axes,
  };

  if (base) sourceParents.set(theme, base);
  if (input.tokens) sourceTokens.set(theme, {...input.tokens});
  if (input.components) sourceComponentStyles.set(theme, {...input.components});
  if (input.onDark || input.onLight) {
    sourceOnMedia.set(theme, {
      ...(input.onDark ? {onDark: copyOnMediaOverrides(input.onDark)} : {}),
      ...(input.onLight ? {onLight: copyOnMediaOverrides(input.onLight)} : {}),
    });
  }
  if (input.adaptations) {
    sourceAdaptations.set(theme, {
      ...(input.adaptations.widthBreakpoints ? {widthBreakpoints: {...input.adaptations.widthBreakpoints}} : {}),
      ...(input.adaptations.rules ? {rules: [...input.adaptations.rules]} : {}),
    });
  }
  registerTheme(theme);
  return theme;
}

/**
 * A copy of a surface override's containers. The authored shape is what a
 * theme source check scans, so the capture keeps the maps the input held
 * rather than the resolved surface they merge into.
 */
function copyOnMediaOverrides(overrides: OnMediaOverrides): OnMediaOverrides {
  return {
    ...overrides,
    ...(overrides.tokens ? {tokens: {...overrides.tokens}} : {}),
    ...(overrides.components ? {components: {...overrides.components}} : {}),
  };
}

function withoutUndefined<T>(entries: Record<string, T | undefined>): Record<string, T> {
  return Object.fromEntries(Object.entries(entries).filter((entry): entry is [string, T] => entry[1] !== undefined));
}

function readThemeIconNodes(entries: ThemeIconEntries<never> | undefined): ThemeIconNodes | undefined {
  if (!entries) return undefined;
  if (!Object.values(entries).some(entry => typeof entry === 'function')) return entries as ThemeIconNodes;
  return Object.fromEntries(Object.entries(entries).map(([name, entry]) => [
    name,
    typeof entry === 'function' ? entry({size: 'md'}) : entry,
  ]));
}

function inheritedIconVariants(
  entries: ThemeIconEntries<never> | undefined,
  own: ThemeIconEntries<never> | undefined,
  base: DefinedTheme | undefined,
  variants: readonly string[] | undefined,
): DefinedTheme['__iconEntryVariants'] {
  if (!entries || !base) return undefined;
  const inherited = base.__iconEntryVariants;
  let result: DefinedTheme['__iconEntryVariants'];
  for (const [name, entry] of Object.entries(entries)) {
    if (typeof entry !== 'function' || (own && Object.hasOwn(own, name))) continue;
    const defining = inherited && Object.hasOwn(inherited, name) ? inherited[name] : base.iconVariants;
    if (defining !== variants) {
      result ??= {};
      result[name] = defining;
    }
  }
  return result;
}

function staticComponentIcons(
  slots: Partial<Record<string, StoredComponentIconValue>> | undefined,
): ComponentIconStaticMap | undefined {
  if (!slots || !Object.values(slots).some(value => typeof value === 'function')) {
    return slots as ComponentIconStaticMap | undefined;
  }
  const result: ComponentIconStaticMap = {};
  for (const [slot, value] of Object.entries(slots)) {
    if (typeof value !== 'function') result[slot as ComponentIconSlotName] = value;
  }
  return result;
}

// =============================================================================
// Type guard
// =============================================================================

/** Check if a theme object was created with defineTheme */
export function isDefinedTheme(theme: unknown): theme is DefinedTheme {
  return (
    typeof theme === 'object' &&
    theme !== null &&
    'name' in theme &&
    'tokens' in theme &&
    !('styles' in theme)
  );
}

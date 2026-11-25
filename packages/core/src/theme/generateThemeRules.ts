// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/theme/generateThemeRules.ts（裁剪版）

/**
 * @file generateThemeRules.ts
 * @input 一个 DefinedTheme（tokens / localTokens / components）
 * @output 主题 CSS 规则：`@scope ([data-astryx-theme="name"]) to ([data-astryx-theme])`
 *   内的 :scope 令牌块、稳定 `.astryx-*` + `data-*` 组件覆盖、prose 元素默认值。
 * @position 主题引擎唯一的 CSS 生成入口；运行时注入（Theme.vue）与测试共用。
 *
 * 与官方逐项对齐的部分：
 * - `THEME_LAYER_ORDER` / 两个 `@layer` 容器由 Theme.vue 拼装（与官方一致）
 * - `:scope` 令牌块（含状态角色别名）、`--font-family-body` 作用域根规则
 * - 组件覆盖：`base` / `prop:value` / `prop:value+prop:value` 选择器、
 *   `:hover` 等伪类（含 disabled 守卫）、`:active` 的按压模型、
 *   `@light`/`@dark` 颜色模式块（根 Theme 的 data-theme、html data-astryx-scheme、
 *   prefers-color-scheme 三条分支）
 * - derived var 展开（borderRadius → 内部变量 / 圆角 / padding → container 令牌）
 * - prose 元素默认值（h1-h6, p, small, code/pre, hr，全部 `:where()`）
 * - Text 颜色 prop 覆盖、Text size prop 覆盖、Heading weight prop 覆盖
 *
 * 根主题、适配及媒体覆盖都使用同一声明边界检查。
 */

import {dataAttrNamespace, classPrefix, cssVar} from '../utils/naming';
import {themeDataAttributeName} from '../utils/themeProps';
import {PRESS_BELIEVED_SELECTOR, ROOT_SCHEME_UNNAMED, rootSchemeIs} from './privateAttributes';
import type {ComponentStyleMap, DefinedTheme, StyleBlock, StyleOverrides} from './defineTheme';
import {
  getDerivedVars,
  LOGICAL_RADIUS_CORNERS,
  PHYSICAL_RADIUS_CORNERS,
} from './derivedVarRegistry';
import {withoutUnsetComponents} from './mergeComponents';
import {readerTextSizeEntries} from './dynamicType';
import {darkPageSides, type MediaSide} from './invertedSurfaceSide';
import {mediaDarkPageIs} from './mediaDarkPageAttribute';
import {resolveThemeTokens} from './tokens';
import {
  generatedScopedStatusRoleDefaults,
  assignTokenCascade,
  createTokenCascade,
  effectiveAdaptationTokenValues,
  reachableAdaptationMatchSets,
  tokenValuesWouldHaveCycleWithValue,
  SCOPED_REFERENCE_DEFAULTS,
  authoredStatusRoleEntries,
  stringifyTokenValue,
} from './statusRoleDefaults';
import {deriveStatusRoleTokens, STATUS_NAMES} from './statusRoleDerivation';
import {analyzeDeclarationValue, checkDeclarationName, checkDeclarationValue} from './declarationBoundary';
import {resolvedAdaptationRules, type ResolvedThemeAdaptationRule} from './themeAdaptations';
import {splitTopLevelWhitespace} from './tokenReferences';

/** 主题样式表注册的级联层顺序（官方 Theme.tsx `THEME_LAYER_ORDER`）。 */
export const THEME_LAYER_ORDER = '@layer reset, astryx-base, astryx-theme;';

/**
 * Theme @scope selectors.
 *
 * @example themeScopeStart('mytheme') -> '[data-astryx-theme="mytheme"]'
 */
function themeScopeStart(name: string): string {
  return `[data-${dataAttrNamespace}-theme="${name}"]`;
}

/** Scope limit matching the theme attribute (nested-theme boundary). */
const THEME_SCOPE_TO = `[data-${dataAttrNamespace}-theme]`;

/** Theme's own color-mode attribute (`<Theme mode>` and `<html data-theme>`). */
const THEME_MODE_ATTR = 'data-theme';

// =============================================================================
// Style-key / selector helpers
// =============================================================================

/** Escape a value for a double-quoted CSS attribute selector string. */
function escapeAttributeValue(value: string): string {
  let escaped = '';
  for (const char of value) {
    const codePoint = char.codePointAt(0) ?? 0;
    if (
      char === '"' ||
      char === '\\' ||
      codePoint < 0x20 ||
      codePoint === 0x7f
    ) {
      escaped += `\\${(codePoint === 0 ? 0xfffd : codePoint).toString(16)} `;
    } else {
      escaped += char;
    }
  }
  return escaped;
}

/**
 * Parse a component style key into a CSS data-attribute selector suffix.
 *
 * 与官方 `src/utils/parseStyleKey.ts` 逐字一致（该文件在共享 utils 目录，
 * 本代理不越界创建，故在主题目录内保留同语义实现）：
 * - `prop:value` → `[data-prop="value"]`
 * - 裸 state → `[data-state="state"]`
 * - `+` 组合多个选择器
 * - `base` → ''
 */
export function parseStyleKey(key: string): string {
  if (key === 'base') {
    return '';
  }

  return key
    .split('+')
    .map(part => {
      const separator = part.indexOf(':');
      const prop = separator === -1 ? part : part.slice(0, separator);
      const value = separator === -1 ? part : part.slice(separator + 1);
      return `[${themeDataAttributeName(prop)}="${escapeAttributeValue(value)}"]`;
    })
    .join('');
}

function mediaSelector(surface: MediaSurface): string {
  const [side, page] = surface.split('@') as [MediaSide, string | undefined];
  const own = `[data-${dataAttrNamespace}-media="${side}"]`;
  if (page === undefined) {
    return own;
  }
  if (page.startsWith('unflipped')) {
    // The side a surface names for a light page, except where a dark page
    // takes the other side on it: there, none of this side's rules applies.
    const other: MediaSide = side === 'dark' ? 'light' : 'dark';
    const flipped = [
      ...darkPageConditions(false),
      ...(page === 'unflipped-preference' ? darkPageConditions(true) : []),
    ].map(condition => `${condition} ${mediaDarkPageIs(other)}`);
    return `${own}:where(:not(${flipped.join(', ')}))`;
  }
  // The page's conditions add no specificity, as a root color-mode block's
  // do: the copy weighs what the surface's own side selector weighs.
  return darkPageConditions(page === 'dark-page-preference')
    .map(condition => `:where(${condition}) ${mediaDarkPageIs(side)}`)
    .join(', ');
}

/**
 * The ancestors that make a theme's page dark, inside its `@scope`: a forced
 * dark root, or a system root under no forced mode while the page root names
 * dark. With `preference`, the conditions where the reader's preference
 * decides instead, which a `prefers-color-scheme: dark` block wraps.
 */
function darkPageConditions(preference: boolean): string[] {
  const system = `:scope:not([${THEME_MODE_ATTR}="light"], [${THEME_MODE_ATTR}="dark"])`;
  const forcedAround = `:is([${THEME_MODE_ATTR}="light"], [${THEME_MODE_ATTR}="dark"])`;
  const unforced = `${system}:not(${forcedAround} *)`;
  return preference
    ? [
        `${unforced}:where(${ROOT_SCHEME_UNNAMED} *)`,
        `${forcedAround} ${system}`,
      ]
    : [
        `:scope[${THEME_MODE_ATTR}="dark"]`,
        `${unforced}:where(${rootSchemeIs('dark')} *)`,
      ];
}

/** The side a surface key draws. */
function sideOf(surface: MediaSurface): MediaSide {
  return surface.split('@')[0] as MediaSide;
}

/** Component base-class selector, e.g. '.astryx-button'. */
function componentClassSelector(component: string, suffix: string): string {
  return `.${classPrefix}-${component}${suffix}`;
}

/**
 * An on-media surface: a side, or a side a surface takes on a dark page
 * (written beside the light-page side when the two differ).
 */
type MediaSurface =
  | MediaSide
  | `${MediaSide}@dark-page`
  | `${MediaSide}@dark-page-preference`
  | `${MediaSide}@unflipped`
  | `${MediaSide}@unflipped-preference`;

/** Scope a component selector to an inverted media surface when requested. */
function componentSelector(
  component: string,
  suffix: string,
  surface?: MediaSurface,
): string {
  const selector = componentClassSelector(component, suffix);
  return surface ? `:is(${mediaSelector(surface)}) :is(${selector})` : selector;
}

/** Convert camelCase CSS property to kebab-case */
function toKebabCase(str: string): string {
  return str.replace(/[A-Z]/g, m => `-${m.toLowerCase()}`);
}

// =============================================================================
// Pseudo-class rules
// =============================================================================

const HOVER_DISABLED_GUARD = ':where(:not(:disabled,[aria-disabled="true"]))';

/**
 * Append a pseudo-class to every selector in a comma-separated selector list.
 */
function appendPseudoToSelectorList(selector: string, pseudo: string): string {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;

  for (let i = 0; i < selector.length; i++) {
    const char = selector[i];
    if (char === '(') {
      depth++;
    } else if (char === ')') {
      depth = Math.max(0, depth - 1);
    } else if (char === ',' && depth === 0) {
      parts.push(selector.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(selector.slice(start).trim());

  const guarded = guardHoverPseudo(pseudo);

  return parts.map(part => `${part}${guarded}`).join(', ');
}

/**
 * The touch press model (utils/interactionOverlay.stylex.ts, pressFeedback.ts).
 */
const COARSE_POINTER_QUERY = '(pointer: coarse)';
const ACTIVE_PSEUDO = /:active(?![-\w])/g;

/**
 * The rules for one themed pseudo-class override. A themed `:active` follows
 * the press model: the `:active` rule applies only off a coarse pointer, and
 * under one the press attribute takes `:active`'s place.
 */
function pseudoRules(
  baseSelector: string,
  pseudo: string,
  declarations: string,
): string[] {
  if (!new RegExp(ACTIVE_PSEUDO.source).test(pseudo)) {
    return [
      `  ${appendPseudoToSelectorList(baseSelector, pseudo)} {\n${declarations}\n  }`,
    ];
  }
  const pressed = pseudo.replace(ACTIVE_PSEUDO, PRESS_BELIEVED_SELECTOR);
  return [
    `  @media not all and ${COARSE_POINTER_QUERY} {\n  ${appendPseudoToSelectorList(baseSelector, pseudo)} {\n${declarations}\n  }\n  }`,
    `  @media ${COARSE_POINTER_QUERY} {\n  ${appendPseudoToSelectorList(baseSelector, pressed)} {\n${declarations}\n  }\n  }`,
  ];
}

/** Insert the disabled guard into a `:hover` pseudo, keeping any pseudo-element last. */
function guardHoverPseudo(pseudo: string): string {
  if (!/^:hover(?![-\w])/.test(pseudo) || pseudo.includes('[aria-disabled')) {
    return pseudo;
  }
  const pseudoElement = pseudo.indexOf('::');
  return pseudoElement === -1
    ? pseudo + HOVER_DISABLED_GUARD
    : pseudo.slice(0, pseudoElement) +
        HOVER_DISABLED_GUARD +
        pseudo.slice(pseudoElement);
}

// =============================================================================
// Derived var / padding / radius expansion
// =============================================================================

/** Padding properties that trigger container token mapping */
const PADDING_PROPS = new Set([
  'padding',
  'paddingBlock',
  'paddingInline',
  'paddingBlockStart',
  'paddingBlockEnd',
  'paddingInlineStart',
  'paddingInlineEnd',
]);

/** Physical block-axis longhands and the logical longhand each one is. */
const PHYSICAL_BLOCK_PADDING_PROPS: Record<string, string> = {
  paddingTop: 'paddingBlockStart',
  paddingBottom: 'paddingBlockEnd',
};

/** Every padding spelling the container expansion consumes. */
const CONTAINER_PADDING_PROPS = new Set([
  ...PADDING_PROPS,
  ...Object.keys(PHYSICAL_BLOCK_PADDING_PROPS),
]);

/** The corner longhands of `border-radius`, each with the corner name its var takes. */
const RADIUS_CORNER_PROPS: Record<string, string> = {
  borderTopLeftRadius: 'top-left',
  borderTopRightRadius: 'top-right',
  borderBottomRightRadius: 'bottom-right',
  borderBottomLeftRadius: 'bottom-left',
  borderStartStartRadius: 'start-start',
  borderStartEndRadius: 'start-end',
  borderEndStartRadius: 'end-start',
  borderEndEndRadius: 'end-end',
};

/**
 * The four corners of a `border-radius` value, as its longhands take them
 * (top-left first, clockwise; an elliptical corner keeps both radii,
 * `8px 4px`), or null when it is not one radius of one to four corners on
 * each side of an optional `/`.
 */
export function radiusCorners(value: string): string[] | null {
  // The `/` between the horizontal and the vertical radii, outside
  // parentheses (`calc(1rem / 2)` is one length).
  let depth = 0;
  let slash = -1;
  for (let i = 0; i < value.length; i++) {
    const char = value[i];
    if (char === '(') {
      depth++;
    } else if (char === ')') {
      depth--;
    } else if (char === '/' && depth === 0) {
      if (slash !== -1) {
        return null;
      }
      slash = i;
    }
  }
  const sides = (
    slash === -1 ? [value] : [value.slice(0, slash), value.slice(slash + 1)]
  ).map(side => {
    const parts = splitTopLevelWhitespace(side.trim());
    if (parts.length < 1 || parts.length > 4) {
      return null;
    }
    const [a, b = a, c = a, d = b] = parts;
    return [a, b, c, d];
  });
  if (sides.some(side => side == null)) {
    return null;
  }
  const [h, v] = sides as string[][];
  return (h as string[]).map((x, i) =>
    v && v[i] !== x ? `${x} ${v[i]}` : x,
  );
}

interface ParsedPadding {
  blockStart?: string;
  blockEnd?: string;
  inline?: string;
  inlineStart?: string;
  inlineEnd?: string;
}

/** Parse CSS padding shorthand/longhand into block/inline values. */
function parsePadding(props: [string, string][]): ParsedPadding {
  const result: ParsedPadding = {};

  for (const [rawProp, value] of props) {
    const prop = PHYSICAL_BLOCK_PADDING_PROPS[rawProp] ?? rawProp;
    switch (prop) {
      case 'padding': {
        const parts = splitTopLevelWhitespace(value);
        if (parts.length === 0) {
          break;
        }
        const [first, second, third] = parts as string[];
        if (parts.length === 1) {
          result.blockStart = first;
          result.blockEnd = first;
          result.inline = first;
        } else if (parts.length === 2) {
          result.blockStart = first;
          result.blockEnd = first;
          result.inline = second;
        } else if (parts.length >= 3) {
          result.blockStart = first;
          result.inline = second;
          result.blockEnd = third;
        }
        break;
      }
      case 'paddingBlock': {
        const parts = splitTopLevelWhitespace(value);
        if (parts.length === 0) {
          break;
        }
        result.blockStart = parts[0];
        result.blockEnd = parts[1] ?? parts[0];
        break;
      }
      case 'paddingInline': {
        const parts = splitTopLevelWhitespace(value);
        if (parts.length === 0) {
          break;
        }
        if (parts.length === 1) {
          result.inline = parts[0];
        } else {
          result.inlineStart = parts[0];
          result.inlineEnd = parts[1];
        }
        break;
      }
      case 'paddingBlockStart':
        result.blockStart = value;
        break;
      case 'paddingBlockEnd':
        result.blockEnd = value;
        break;
      case 'paddingInlineStart':
        result.inlineStart = value;
        break;
      case 'paddingInlineEnd':
        result.inlineEnd = value;
        break;
    }
  }

  return result;
}

/**
 * Expand parsed padding into component-scoped public tokens
 * (`--astryx-<component>-padding*`).
 */
function expandContainerPadding(
  component: string,
  parsed: ParsedPadding,
  resetInheritedSpecificity = false,
): [string, string][] {
  const prefix = cssVar(`${component}-padding`);
  const tokens: [string, string][] = [];

  const effectiveInlineStart = parsed.inlineStart ?? parsed.inline;
  const effectiveInlineEnd = parsed.inlineEnd ?? parsed.inline;
  const inlineSymmetric =
    effectiveInlineStart != null &&
    effectiveInlineEnd != null &&
    effectiveInlineStart === effectiveInlineEnd;

  const allSame =
    inlineSymmetric &&
    parsed.blockStart != null &&
    parsed.blockEnd != null &&
    effectiveInlineStart === parsed.blockStart &&
    parsed.blockStart === parsed.blockEnd;

  if (allSame) {
    tokens.push([prefix, effectiveInlineStart ?? '']);
  } else {
    if (parsed.inlineStart != null || parsed.inlineEnd != null) {
      if (effectiveInlineStart != null) {
        tokens.push([`${prefix}-inline-start`, effectiveInlineStart]);
      }
      if (effectiveInlineEnd != null) {
        tokens.push([`${prefix}-inline-end`, effectiveInlineEnd]);
      }
    } else if (parsed.inline != null) {
      tokens.push([`${prefix}-inline`, parsed.inline]);
    }
    if (parsed.blockStart != null) {
      tokens.push([`${prefix}-block-start`, parsed.blockStart]);
    }
    if (parsed.blockEnd != null) {
      tokens.push([`${prefix}-block-end`, parsed.blockEnd]);
    }
  }

  if (resetInheritedSpecificity) {
    const emitted = new Set(tokens.map(([name]) => name));
    const moreSpecific = emitted.has(prefix)
      ? [
          `${prefix}-inline`,
          `${prefix}-inline-start`,
          `${prefix}-inline-end`,
          `${prefix}-block-start`,
          `${prefix}-block-end`,
        ]
      : emitted.has(`${prefix}-inline`)
        ? [`${prefix}-inline-start`, `${prefix}-inline-end`]
        : [];
    for (const name of moreSpecific) {
      if (!emitted.has(name)) {
        tokens.push([name, 'initial']);
      }
    }
  }

  return tokens;
}

/** @internal Source compiler hook for inspecting the container padding CSS actually emitted. */
export function expandEditorPaddingDeclarations(
  component: string,
  declarations: [string, string][],
): [string, string][] {
  const prefix = cssVar(`${component}-padding`);
  const padding = declarations.filter(([prop]) => CONTAINER_PADDING_PROPS.has(prop) ||
    prop === prefix || prop.startsWith(`${prefix}-`));
  return expandComponentDeclarations(component, padding, false);
}

/**
 * Expand authored component declarations using the derived-var registry:
 * radius corners, derived vars, and padding → container tokens.
 */
function expandComponentDeclarations(
  component: string,
  props: [string, string][],
  resetInheritedPaddingSpecificity: boolean,
): [string, string][] {
  let finalProps = props;
  const derivedProps: [string, string][] = [];
  let containerExpanded = false;
  const replacedProps = new Set<string>();

  const cornerProps = new Map<string, string>();
  const cornerVarRoots = getDerivedVars(component, 'borderRadius')
    .filter(entry => entry.corners)
    .flatMap(entry => entry.vars ?? []);

  for (const [prop, value] of props) {
    if (cornerVarRoots.length > 0) {
      if (prop === 'borderRadius') {
        const corners = radiusCorners(value);
        for (const varName of cornerVarRoots) {
          for (const name of Object.values(RADIUS_CORNER_PROPS)) {
            cornerProps.delete(`${varName}-${name}`);
          }
          if (corners) {
            PHYSICAL_RADIUS_CORNERS.forEach((name, i) => {
              cornerProps.set(`${varName}-${name}`, corners[i] as string);
            });
            for (const name of LOGICAL_RADIUS_CORNERS) {
              cornerProps.set(`${varName}-${name}`, 'initial');
            }
          }
        }
      } else if (prop in RADIUS_CORNER_PROPS) {
        for (const varName of cornerVarRoots) {
          const name = `${varName}-${RADIUS_CORNER_PROPS[prop]}`;
          cornerProps.delete(name);
          cornerProps.set(name, value);
        }
      }
    }
    const derived = getDerivedVars(component, prop);
    const paddingDerived =
      PADDING_PROPS.has(prop) && prop !== 'padding'
        ? getDerivedVars(component, 'padding')
        : [];
    for (const entry of [...derived, ...paddingDerived]) {
      if (entry.expand === 'container' && PADDING_PROPS.has(prop)) {
        containerExpanded = true;
      }
      if (entry.replaces) {
        replacedProps.add(prop);
      }
      if (entry.vars) {
        for (const varName of entry.vars) {
          derivedProps.push([varName, value]);
        }
      }
    }
    if (
      prop in PHYSICAL_BLOCK_PADDING_PROPS &&
      getDerivedVars(component, 'padding').some(e => e.expand === 'container')
    ) {
      containerExpanded = true;
    }
  }

  if (containerExpanded) {
    const paddingProps = props.filter(([p]) => CONTAINER_PADDING_PROPS.has(p));
    const nonPaddingProps = props.filter(
      ([p]) => !CONTAINER_PADDING_PROPS.has(p),
    );
    const parsed = parsePadding(paddingProps);
    const containerTokens = expandContainerPadding(
      component,
      parsed,
      resetInheritedPaddingSpecificity,
    );
    finalProps = [...nonPaddingProps, ...containerTokens];
  }

  if (replacedProps.size > 0) {
    finalProps = finalProps.filter(([p]) => !replacedProps.has(p));
  }

  derivedProps.push(...cornerProps);
  if (derivedProps.length > 0) {
    finalProps = [...finalProps, ...derivedProps];
  }
  return finalProps;
}

// =============================================================================
// Declaration assembly
// =============================================================================

type DeclarationReporter = (property: string, value: string, location: string, reason: string) => void;

function declarationReporter(warnings?: string[]): DeclarationReporter {
  const seen = new Set<string>();
  return (property, value, location, reason) => {
    const encoded = JSON.stringify(value);
    const preview = encoded.length > 80 ? `${encoded.slice(0, 77)}..."` : encoded;
    const message = `dropped "${property}" in ${location}: ${reason} (value: ${preview})`;
    if (seen.has(message)) return;
    seen.add(message);
    if (warnings) warnings.push(message);
    else console.warn(`[astryx theme] ${message}`);
  };
}

function acceptsDeclaration(property: string, value: string, location: string, report?: DeclarationReporter): boolean {
  const reason = checkDeclarationName(property) ?? analyzeDeclarationValue(value).reason;
  if (reason === null) return true;
  report?.(property, value, location, reason);
  return false;
}

/** Assemble declaration lines and drop values that cannot stay inside one declaration. */
function joinDeclarations(
  entries: [string, unknown][],
  mapProp: (prop: string) => string = p => p,
  location = 'tokens',
  report?: DeclarationReporter,
): string {
  const lines: string[] = [];
  for (const [rawProp, rawValue] of entries) {
    if (rawValue === undefined) {
      continue;
    }
    const value = stringifyTokenValue(rawValue);
    const property = mapProp(rawProp);
    if (acceptsDeclaration(property, value, location, report)) {
      lines.push(`    ${property}: ${value};`);
    }
  }
  return lines.join('\n');
}

// =============================================================================
// Token block
// =============================================================================

/** The parts of a theme that turn into CSS rules. */
export interface ThemeRuleSource {
  /** Resolved portable token values. */
  tokens: Record<string, string>;
  /** Resolved theme-local token values. */
  localTokens?: Record<string, string>;
  /** Resolved component style overrides. */
  components?: ComponentStyleMap;
}

const SCOPED_REFERENCE_SOURCES = new Map(SCOPED_REFERENCE_DEFAULTS);

/** Colours INV17's derivation measures; a scope that sets one re-derives. */
const STATUS_MEASURED =
  /^--color-(?:info|success|warning|error|on-|background-surface|background-card)/;

function retainedAdaptationRules(
  theme: ThemeRuleSource,
): ResolvedThemeAdaptationRule[] {
  if (!('__adaptations' in theme) && !('__adaptationRules' in theme)) {
    return [];
  }
  return resolvedAdaptationRules(theme as DefinedTheme);
}

function tokenValueIsAliasOf(value: unknown, source: string): boolean {
  return (
    analyzeDeclarationValue(stringifyTokenValue(value)).singleVarReference ===
    source
  );
}

function mediaRoleRestorationValue(role: string, value: string): string {
  const source = SCOPED_REFERENCE_SOURCES.get(role);
  return source !== undefined && tokenValueIsAliasOf(value, source)
    ? value
    : 'inherit';
}

function generatedAdaptationStatusRoleDefaults(
  rootTokens: Record<string, string>,
  rootLocalTokens: Record<string, string> | undefined,
  rules: ReadonlyArray<ResolvedThemeAdaptationRule>,
  rootAliases: ReadonlyArray<readonly [string, string]>,
): [string, string][][] {
  const aliases = rules.map((): [string, string][] => []);
  const rootValues = createTokenCascade(
    rootTokens,
    Object.fromEntries(rootAliases),
    rootLocalTokens,
  ).values;
  const states = reachableAdaptationMatchSets(rules).map(indexes => ({
    indexes,
    values: effectiveAdaptationTokenValues(
      rootTokens,
      rootLocalTokens,
      rootAliases,
      rules,
      indexes,
      aliases,
    ),
  }));

  for (const [index, rule] of rules.entries()) {
    const authoredRule = createTokenCascade(
      rule.tokens,
      rule.localTokens,
    ).values;
    // INV17 in an adaptation: a rule that changes a colour the derivation
    // measures gets the roles derived from the root and that rule together.
    if (Object.keys(authoredRule).some(token => STATUS_MEASURED.test(token))) {
      const ruleDerived = new Map(
        deriveStatusRoleTokens(
          {...rootTokens, ...rule.tokens},
          {...rootLocalTokens, ...rule.localTokens},
        ),
      );
      for (const [role, value] of ruleDerived) {
        if (authoredRule[role] === undefined && rootValues[role] !== value) {
          aliases[index].push([role, value]);
        }
      }
    }
    // Roles this rule derived count as set: they are not overwritten by an
    // alias, and roles that follow them (icon and border) alias them here.
    const ruleRoles = new Map(aliases[index]);
    const ruleSources = {...authoredRule, ...Object.fromEntries(ruleRoles)};
    for (const [role, source] of SCOPED_REFERENCE_DEFAULTS) {
      const alias = `var(${source})`;
      const rootRole = rootValues[role];
      if (
        ruleRoles.has(role) ||
        authoredRule[role] !== undefined ||
        (ruleSources[source] === undefined &&
          !aliases[index].some(([emitted]) => emitted === source)) ||
        rootRole !== undefined
      ) {
        continue;
      }

      const matchingStates = states.filter(({indexes}) =>
        indexes.includes(index),
      );
      const isSafe = matchingStates.every(
        ({values}) =>
          values[role] !== undefined ||
          !tokenValuesWouldHaveCycleWithValue(values, role, alias),
      );
      if (isSafe) {
        aliases[index].push([role, alias]);
        for (const {values} of matchingStates) {
          if (values[role] === undefined) {
            values[role] = alias;
          }
        }
      }
    }
  }
  return aliases;
}

function generatedMediaStatusRoleDefaults(
  tokens: Record<string, string>,
  rootTokens: Record<string, string>,
  rootLocalTokens: Record<string, string> | undefined,
  rules: ReadonlyArray<ResolvedThemeAdaptationRule>,
  rootAliases: ReadonlyArray<readonly [string, string]>,
): [string, string][] {
  const aliases: [string, string][] = [];
  const rootValues = createTokenCascade(
    rootTokens,
    Object.fromEntries(rootAliases),
    rootLocalTokens,
  ).values;
  // A media surface sits on content the compiler cannot measure, so a status
  // colour set there reaches its roles as an INV16 alias, even where the root
  // holds an INV17-derived value.
  const rootDerived = new Set(
    deriveStatusRoleTokens(rootTokens, rootLocalTokens).map(([role]) => role),
  );
  const authoredMedia = createTokenCascade(tokens).values;
  const authoredRolesByRule = rules.map(
    rule => new Map(authoredStatusRoleEntries(rule.tokens)),
  );
  const states = reachableAdaptationMatchSets(rules).map(indexes => ({
    indexes,
    values: {...authoredMedia},
  }));
  const candidateValueFor = (
    role: string,
    alias: string,
    matchingRuleIndexes: ReadonlyArray<number>,
  ): string => {
    const candidate = createTokenCascade({[role]: alias});
    for (const index of matchingRuleIndexes) {
      const authoredValue = authoredRolesByRule[index].get(role);
      if (authoredValue !== undefined) {
        assignTokenCascade(candidate, {
          [role]: mediaRoleRestorationValue(role, authoredValue),
        });
      }
    }
    return stringifyTokenValue(candidate.values[role]);
  };

  for (const [role, source] of SCOPED_REFERENCE_DEFAULTS) {
    const alias = `var(${source})`;
    const rootRole = rootValues[role];
    if (
      authoredMedia[role] !== undefined ||
      (authoredMedia[source] === undefined &&
        !aliases.some(([emitted]) => emitted === source)) ||
      (rootRole !== undefined &&
        !tokenValueIsAliasOf(rootRole, source) &&
        !rootDerived.has(role))
    ) {
      continue;
    }

    const candidateValues = states.map(({indexes, values}) => ({
      values,
      candidate: candidateValueFor(role, alias, indexes),
    }));
    const isSafe = candidateValues.every(
      ({values, candidate}) =>
        values[role] === candidate ||
        !tokenValuesWouldHaveCycleWithValue(values, role, candidate),
    );
    if (isSafe) {
      aliases.push([role, alias]);
      for (const {values, candidate} of candidateValues) {
        values[role] = candidate;
      }
    }
  }
  // Content on a fill does not depend on the surface beneath it, so a status
  // fill set here gets its INV17 content colour (theme-compilation INV17).
  const mediaFills = new Set(
    STATUS_NAMES.filter(
      status =>
        authoredMedia[`--color-${status}`] !== undefined &&
        authoredMedia[`--color-on-${status}`] === undefined,
    ).map(status => `--color-on-${status}`),
  );
  if (mediaFills.size > 0) {
    for (const [role, value] of deriveStatusRoleTokens(
      {...rootTokens, ...tokens},
      rootLocalTokens,
    )) {
      if (mediaFills.has(role) && rootValues[role] !== value) {
        aliases.push([role, value]);
      }
    }
  }
  return aliases;
}

/** The `:scope` token block for portable and theme-local token values. */
function tokenBlock(
  source: ThemeRuleSource,
  tokenEntries: [string, string][],
  location = '',
  report?: DeclarationReporter,
): string | null {
  const prefix = location ? `${location}.` : '';
  const declarations = [
    joinDeclarations(readerTextSizeEntries(tokenEntries), undefined, `${prefix}tokens`, report),
    joinDeclarations(Object.entries(source.localTokens ?? {}), undefined, `${prefix}localTokens`, report),
  ]
    .filter(block => block.length > 0)
    .join('\n');
  return declarations ? `  :scope {\n${declarations}\n  }` : null;
}

// =============================================================================
// Prose rules
// =============================================================================

/**
 * Generate prose HTML element default rules (h1-h6, p, small, code, hr).
 * Wrapped in :where() for zero specificity — these are defaults that
 * any class-based style should beat.
 */
function generateProseRules(
  val: (key: string) => string,
  parts: string[],
): void {
  parts.push(`  :where(h1, h2, h3, h4, h5, h6) {
    font-family: var(--font-family-heading);
    color: var(--color-text-primary);
  }`);

  for (let level = 1; level <= 6; level++) {
    parts.push(`  :where(h${level}) {
    font-size: ${val(`--text-heading-${level}-size`)};
    font-weight: ${val(`--text-heading-${level}-weight`)};
    line-height: ${val(`--text-heading-${level}-leading`)};
  }`);
  }

  parts.push(`  :where(p) {
    font-family: var(--font-family-body);
    font-size: ${val('--text-body-size')};
    font-weight: ${val('--text-body-weight')};
    line-height: ${val('--text-body-leading')};
    color: var(--color-text-primary);
  }`);

  parts.push(`  :where(small) {
    font-size: ${val('--text-supporting-size')};
    font-weight: ${val('--text-supporting-weight')};
    line-height: ${val('--text-supporting-leading')};
    color: var(--color-text-secondary);
  }`);

  parts.push(`  :where(code, pre) {
    font-family: var(--font-family-code);
    font-size: ${val('--text-code-size')};
    line-height: ${val('--text-code-leading')};
  }`);

  parts.push(`  :where(hr) {
    border: none;
    border-top: 1px solid var(--color-border);
  }`);
}

// =============================================================================
// Prop-level overrides
// =============================================================================

/**
 * The Link color props whose color Core tints on hover.
 * <!-- SYNC: packages/core/src/Link/Link.tsx (linkColorStyles) -->
 */
const LINK_HOVER_TINTED = new Set(['primary', 'secondary', 'accent']);

/**
 * Generate prop-level color override rules for text/heading/link components.
 */
function generateColorOverrides(
  components: Record<string, unknown>,
  parts: string[],
  surface?: MediaSurface,
): void {
  const TEXT_COLOR_MAP: Record<string, string> = {
    primary: 'var(--color-text-primary)',
    secondary: 'var(--color-text-secondary)',
    disabled: 'var(--color-text-disabled)',
    placeholder: 'var(--color-text-secondary)',
    accent: 'var(--color-text-accent)',
    inherit: 'inherit',
  };

  const touchesText = 'text' in components;
  const touchesHeading = 'heading' in components;
  const touchesLink = 'link' in components;

  if (touchesText || touchesHeading || touchesLink) {
    for (const [colorName, colorValue] of Object.entries(TEXT_COLOR_MAP)) {
      if (touchesText) {
        parts.push(
          `  ${componentSelector('text', parseStyleKey(`color:${colorName}`), surface)} { color: ${colorValue}; }`,
        );
      }
      if (touchesHeading) {
        parts.push(
          `  ${componentSelector('heading', parseStyleKey(`color:${colorName}`), surface)} { color: ${colorValue}; }`,
        );
      }
      if (touchesLink) {
        const pin = componentSelector(
          'link',
          parseStyleKey(`color:${colorName}`),
          surface,
        );
        parts.push(`  ${pin} { color: ${colorValue}; }`);
        if (LINK_HOVER_TINTED.has(colorName)) {
          parts.push(
            `  @media (hover: hover) {\n    ${pin}:where(:hover)${HOVER_DISABLED_GUARD} { color: color-mix(in srgb, ${colorValue}, var(--color-tint-hover) 15%); }\n  }`,
          );
        }
      }
    }
  }
}

/**
 * Map a Text `size` prop value to its raw font-size token.
 * <!-- SYNC: packages/core/src/Text/text.stylex.ts (sizeStyles) -->
 */
const TEXT_SIZE_TOKEN_MAP: Record<string, string> = {
  '4xs': 'var(--font-size-4xs)',
  '3xs': 'var(--font-size-3xs)',
  '2xs': 'var(--font-size-2xs)',
  xsm: 'var(--font-size-xs)',
  sm: 'var(--font-size-sm)',
  base: 'var(--font-size-base)',
  lg: 'var(--font-size-lg)',
  xl: 'var(--font-size-xl)',
  '2xl': 'var(--font-size-2xl)',
  '3xl': 'var(--font-size-3xl)',
  '4xl': 'var(--font-size-4xl)',
};

/** Generate `size`-prop font-size overrides for the Text component. */
function generateSizeOverrides(
  components: Record<string, unknown>,
  parts: string[],
  surface?: MediaSurface,
): void {
  if (!('text' in components)) {
    return;
  }
  for (const [sizeName, sizeValue] of Object.entries(TEXT_SIZE_TOKEN_MAP)) {
    parts.push(
      `  ${componentSelector('text', parseStyleKey(`size:${sizeName}`), surface)} { font-size: ${sizeValue}; }`,
    );
  }
}

/** Named Heading/Text weight props and their theme-owned token values. */
const HEADING_WEIGHT_TOKEN_MAP: Record<string, string> = {
  normal: 'var(--font-weight-normal)',
  medium: 'var(--font-weight-medium)',
  semibold: 'var(--font-weight-semibold)',
  bold: 'var(--font-weight-bold)',
};

/**
 * The `fontWeight` a heading rule authors for `styleKey`, or undefined when it
 * has none.
 */
function getAuthoredHeadingWeight(
  headingRuleMap: Record<string, unknown>,
  styleKey: string,
): string | undefined {
  const rule = headingRuleMap[styleKey];
  if (rule == null || typeof rule !== 'object' || Array.isArray(rule)) {
    return undefined;
  }
  const fontWeight = (rule as Record<string, unknown>).fontWeight;
  return typeof fontWeight === 'string' && checkDeclarationValue(fontWeight) === null
    ? fontWeight
    : undefined;
}

/** Re-emit Heading's explicit weight choices in the theme layer. */
function generateHeadingWeightOverrides(
  components: Record<string, unknown>,
  parts: string[],
  surface?: MediaSurface,
  inheritedComponents?: ComponentStyleMap,
  authoredOnly = false,
): void {
  const headingRules = components.heading;
  const headingRuleMap =
    headingRules &&
    typeof headingRules === 'object' &&
    !Array.isArray(headingRules)
      ? (headingRules as Record<string, unknown>)
      : undefined;
  if (!headingRuleMap) {
    return;
  }
  for (const [weightName, weightValue] of Object.entries(
    HEADING_WEIGHT_TOKEN_MAP,
  )) {
    const styleKey = `weight:${weightName}`;
    const authoredWeight = getAuthoredHeadingWeight(headingRuleMap, styleKey);
    if (authoredOnly && authoredWeight === undefined) continue;
    const effectiveWeight = authoredWeight ?? getAuthoredHeadingWeight(inheritedComponents?.heading ?? {}, styleKey) ?? weightValue;
    parts.push(
      `  ${componentSelector('heading', parseStyleKey(styleKey), surface)} { font-weight: ${effectiveWeight}; }`,
    );
  }
}

// =============================================================================
// Component rules
// =============================================================================

/**
 * Generate component override rules using stable `.astryx-*` target classes
 * and reflected `data-*` selectors for prop/state keys.
 *
 * Mode blocks follow the theme root or the nearest media surface.
 */
function generateComponentRules(
  components: ComponentStyleMap,
  parts: string[],
  surface?: MediaSurface,
  flipped: ReadonlySet<MediaSide> = new Set(),
  resetInheritedPaddingSpecificity = surface !== undefined,
  report?: DeclarationReporter,
  source = 'components',
): void {
  for (const [component, rules] of Object.entries(components)) {
    for (const [key, styles] of Object.entries(rules)) {
      const location = `${source}.${component}.${key}`;
      const emit = (
        block: StyleOverrides,
        selector: string,
        wrap: (rule: string) => string,
        withModes: boolean,
        blockLocation: string,
      ): void => {
        const props: [string, string][] = [];
        const nested: [string, StyleBlock][] = [];
        for (const [prop, value] of Object.entries(block)) {
          const isObject = value !== null && typeof value === 'object';
          if (
            isObject &&
            (prop.startsWith(':') ||
              (withModes && (prop === '@light' || prop === '@dark')))
          ) {
            nested.push([prop, value as StyleBlock]);
            continue;
          }
          const text =
            typeof value === 'object' && value !== null
              ? JSON.stringify(value)
              : `${value}`;
          if (acceptsDeclaration(toKebabCase(prop), text, blockLocation, report)) {
            props.push([prop, text]);
          }
        }
        const finalProps = expandComponentDeclarations(component, props, resetInheritedPaddingSpecificity);
        if (finalProps.length > 0) {
          const declarations = joinDeclarations(finalProps, toKebabCase);
          if (declarations) parts.push(wrap(`  ${selector} {\n${declarations}\n  }`));
        }
        for (const [pseudo, pseudoStyles] of nested) {
          if (!pseudo.startsWith(':')) {
            continue;
          }
          const pseudoClass =
            !pseudo.includes('::') &&
            !/:(before|after|first-line|first-letter)(?![-\w])/i.test(pseudo);
          const accepted: [string, string][] = [];
          for (const [prop, value] of Object.entries(pseudoStyles)) {
            if (value === undefined) continue;
            const text = stringifyTokenValue(value);
            if (acceptsDeclaration(toKebabCase(prop), text, `${blockLocation}.${pseudo}`, report)) {
              accepted.push([prop, text]);
            }
          }
          const pseudoEntries = pseudoClass
            ? expandComponentDeclarations(component, accepted, resetInheritedPaddingSpecificity)
            : accepted;
          if (pseudoEntries.length > 0) {
            const declarations = joinDeclarations(pseudoEntries, toKebabCase);
            if (!declarations) continue;
            for (const rule of pseudoRules(selector, pseudo, declarations)) {
              parts.push(wrap(rule));
            }
          }
        }
        if (!withModes) {
          return;
        }
        // Color-mode blocks follow the rules they refine at the same weight.
        for (const name of ['dark', 'light'] as const) {
          const modeStyles = nested.find(([k]) => k === `@${name}`)?.[1];
          if (!modeStyles) {
            continue;
          }
          const modeEmit = (at: string, modeWrap: (rule: string) => string) =>
            emit(modeStyles, at, modeWrap, false, `${blockLocation}.@${name}`);
          if (surface) {
            if (sideOf(surface) === name) modeEmit(selector, wrap);
            continue;
          }
          const inside = (ancestor: string) =>
            `:is(${selector}):where(${ancestor} *)`;
          const outsideSurfaces = `:where(:not(:scope [data-${dataAttrNamespace}-media] *))`;
          modeEmit(
            `${inside(`:scope[${THEME_MODE_ATTR}="${name}"]`)}${outsideSurfaces}`,
            wrap,
          );
          // A system root under no forced mode draws in the page's scheme.
          const system = `:scope:not([${THEME_MODE_ATTR}="light"], [${THEME_MODE_ATTR}="dark"])`;
          const forcedAround = `:is([${THEME_MODE_ATTR}="light"], [${THEME_MODE_ATTR}="dark"])`;
          const preference = (rule: string) =>
            wrap(`  @media (prefers-color-scheme: ${name}) {\n${rule}\n  }`);
          const unforcedSystem = `${inside(`${system}:not(${forcedAround} *)`)}${outsideSurfaces}`;
          modeEmit(`${unforcedSystem}:where(${rootSchemeIs(name)} *)`, wrap);
          modeEmit(
            `${unforcedSystem}:where(${ROOT_SCHEME_UNNAMED} *)`,
            preference,
          );
          modeEmit(
            `${inside(`${forcedAround} ${system}`)}${outsideSurfaces}`,
            preference,
          );
          const nearest = `:is(${selector}):where(${nearestSurfaceIs(name).join(', ')})`;
          // A surface that takes another side on a dark page draws
          // that side's block inside it there, and not this one, before any
          // script names its side in `data-astryx-media`. A surface nested
          // in it keeps its own side, as on the nearest-surface chain.
          const onDarkPage = (side: MediaSide, preference: boolean) =>
            darkPageConditions(preference).flatMap(condition =>
              darkPageNearestIs(`${condition} ${mediaDarkPageIs(side)}`, side),
            );
          const byPreference = (rule: string) =>
            wrap(`  @media (prefers-color-scheme: dark) {\n${rule}\n  }`);
          const others = [...flipped].filter(side => side !== name);
          if (others.length === 0) {
            modeEmit(nearest, wrap);
          } else {
            const plain = others.flatMap(side => onDarkPage(side, false));
            const preferred = others.flatMap(side => onDarkPage(side, true));
            modeEmit(`${nearest}:where(:not(${plain.join(', ')}))`, rule =>
              wrap(
                `  @media not all and (prefers-color-scheme: dark) {\n${rule}\n  }`,
              ),
            );
            modeEmit(
              `${nearest}:where(:not(${[...plain, ...preferred].join(', ')}))`,
              byPreference,
            );
          }
          if (flipped.has(name)) {
            modeEmit(
              `:is(${selector}):where(${onDarkPage(name, false).join(', ')})`,
              wrap,
            );
            modeEmit(
              `:is(${selector}):where(${onDarkPage(name, true).join(', ')})`,
              byPreference,
            );
          }
        }
      };
      emit(
        styles,
        componentSelector(component, parseStyleKey(key), surface),
        rule => rule,
        true,
        location,
      );
    }
  }
}

/**
 * How many media surfaces of alternating modes, one inside another, a
 * color-mode block tells apart. CSS has no selector for an element's nearest
 * ancestor with an attribute: `@scope (A) to (B)` finds it, but a scoped rule
 * beats an unscoped or farther-scoped one of equal specificity by scope
 * proximity, so on a surface the block would override the theme root's
 * equal-weight rules (an explicit Heading weight) that win over it at the
 * root. The nearest surface is read from ancestor chains instead, one
 * condition per depth. Core nests a surface in a surface (a toast or a
 * lightbox over a MediaTheme) well within this; deeper, the block writes
 * nothing.
 */
const NEAREST_SURFACE_DEPTH = 5;

/**
 * Ancestor conditions (for `:where()`) that hold where the element's
 * nearest media surface in the theme is of `mode`. The surfaces around an
 * element, outermost first, form R runs of one mode; the nearest surface is
 * the last run's. Condition k is a chain of k surfaces alternating in mode
 * and ending in `mode` around the element, with no such chain one longer
 * ending in the other mode. When the last run is `mode`, the longest chain
 * ending in `mode` is R long and the longest ending in the other mode R - 1,
 * so condition R - 1 or R holds; when it is not, no condition holds. With
 * conditions 1 to NEAREST_SURFACE_DEPTH - 1, that reads R up to
 * NEAREST_SURFACE_DEPTH.
 */
/**
 * Selectors for elements whose nearest surface draws `side`, where `outer`
 * is a surface that draws `side` (a flipped surface on a dark page): inside
 * it and no nearer surface of the other side, or inside a nested surface of
 * `side` that follows one of the other side, down to the same depth as
 * nearestSurfaceIs.
 */
function darkPageNearestIs(outer: string, side: MediaSide): string[] {
  const other: MediaSide = side === 'dark' ? 'light' : 'dark';
  const pair = `${mediaSelector(other)} ${mediaSelector(side)}`;
  return Array.from(
    {length: Math.floor((NEAREST_SURFACE_DEPTH - 1) / 2)},
    (_, depth) => {
      const chain = [outer, ...Array.from({length: depth}, () => pair)].join(
        ' ',
      );
      return `${chain} *:not(${chain} ${mediaSelector(other)} *)`;
    },
  );
}

function nearestSurfaceIs(mode: MediaSide): string[] {
  const other: MediaSide = mode === 'dark' ? 'light' : 'dark';
  const chain = (length: number, last: MediaSide) =>
    Array.from({length}, (_, i) =>
      mediaSelector(
        (length - 1 - i) % 2 === 0 ? last : last === mode ? other : mode,
      ),
    ).join(' ');
  return Array.from(
    {length: NEAREST_SURFACE_DEPTH - 1},
    (_, i) =>
      `:scope ${chain(i + 1, mode)} *:not(:scope ${chain(i + 2, other)} *)`,
  );
}

// =============================================================================
// Public API
// =============================================================================

/**
 * Generate the intermediary CSS rules for a theme.
 *
 * Returns an array of CSS rule strings — the shared format used by both
 * the runtime path (Theme.vue style injection) and tests.
 */
export function generateThemeRules(
  theme: ThemeRuleSource,
  warnings?: string[],
): string[] {
  const parts: string[] = [];
  const report = declarationReporter(warnings);

  // Bare prose rules reference semantic variables instead of baking the root
  // value.
  const val = (key: string): string => `var(${key})`;

  // 1. Token block — CSS custom properties on :scope, including the status
  // role aliases the theme's own token writes imply.
  const rootAliases = generatedScopedStatusRoleDefaults(
    theme.tokens,
    theme.localTokens,
    retainedAdaptationRules(theme),
  );
  const tokenRules = tokenBlock(theme, [
    ...Object.entries(theme.tokens),
    ...rootAliases,
  ], '', report);
  if (tokenRules !== null) {
    parts.push(tokenRules);
  }

  // 1b. Base font — apply the theme's declared body font to the scope root.
  if (theme.tokens['--font-family-body']) {
    parts.push(`  :scope {\n    font-family: var(--font-family-body);\n  }`);
  }

  // 2. Component overrides
  const components = withoutUnsetComponents(theme.components);
  if (components) {
    generateComponentRules(components, parts, undefined, themeDarkPageSides(theme), false, report);
  }

  // 3. Prose HTML element rules (h1-h6, p, small, code, hr)
  generateProseRules(val, parts);

  // 4. Prop-level color overrides (for text/heading/link specificity)
  generateColorOverrides(components || {}, parts);

  // 5. Text `size`-prop font-size overrides
  generateSizeOverrides(components || {}, parts);

  // 6. Heading `weight`-prop overrides
  generateHeadingWeightOverrides(components || {}, parts);

  return parts;
}

/**
 * Structured output from generateThemeRulesSplit.
 * Separates prose element defaults from component/token overrides
 * so callers can place them in different CSS layers.
 */
export interface ThemeRulesSplit {
  /** Token overrides + component .astryx-* overrides + prop-level color rules */
  component: string[];
  /** Prose element defaults (h1-h6, p, small, code, hr) — belongs in reset layer */
  prose: string[];
}

/**
 * Generate theme rules split into component and prose groups.
 *
 * Prose element rules (h1-h6, p, small, code, hr) style bare HTML elements
 * as themed defaults — conceptually the same tier as the CSS reset.
 */
export function generateThemeRulesSplit(
  theme: DefinedTheme,
  warnings?: string[],
): ThemeRulesSplit {
  const allRules = generateThemeRules(theme, warnings);

  const prose: string[] = [];
  const component: string[] = [];

  for (const rule of allRules) {
    if (rule.trimStart().startsWith(':where(')) {
      prose.push(rule);
    } else {
      component.push(rule);
    }
  }

  return {component, prose};
}

/**
 * Output from generateThemeCSS — two CSS blocks for different layers.
 */
export interface ThemeCSSOutput {
  /**
   * Prose element defaults (p, h1-h6, small, code, hr) scoped to the theme.
   * Should be injected into @layer reset — lowest priority, any class wins.
   * Empty string if no prose rules.
   */
  prose: string;
  /**
   * Token overrides + component target/data-attribute overrides scoped to the theme.
   * Should be injected into @layer astryx-theme.
   * Empty string if no rules.
   */
  component: string;
}

/**
 * Generate layered CSS for a theme — runtime path.
 *
 * Returns two CSS blocks for injection into different layers:
 * - `prose`: @scope'd element defaults → inject into @layer reset
 * - `component`: @scope'd token + .astryx-* overrides → inject into @layer astryx-theme
 */
export function generateThemeCSS(
  theme: DefinedTheme,
  warnings?: string[],
): ThemeCSSOutput {
  const {component, prose} = generateThemeRulesSplit(theme, warnings);
  const scopeSelector = themeScopeStart(theme.name);
  const scopeTo = THEME_SCOPE_TO;

  let proseCss = '';
  if (prose.length > 0) {
    const proseInner = prose.join('\n\n');
    proseCss = `@scope (${scopeSelector}) to (${scopeTo}) {\n${proseInner}\n}`;
  }

  let componentCss = '';
  if (component.length > 0) {
    const componentInner = component.join('\n\n');
    componentCss = `@scope (${scopeSelector}) to (${scopeTo}) {\n${componentInner}\n}`;
  }

  const onMediaCss = generateOnMediaCSS(theme, warnings);
  const adaptation = generateAdaptationCSS(theme, warnings);
  return {
    prose: [proseCss, adaptation.prose].filter(Boolean).join('\n\n'),
    component: [componentCss, adaptation.component, onMediaCss].filter(Boolean).join('\n\n'),
  };
}

/** The side of each inverted surface in the theme's two page modes. */
function themeDarkPageSides(theme: ThemeRuleSource): Set<MediaSide> {
  const source = {name: '', ...theme};
  return darkPageSides({
    light: resolveThemeTokens(source, {mode: 'light'}),
    dark: resolveThemeTokens(source, {mode: 'dark'}),
  });
}

/** Generate token and component rules for media surfaces inside a theme. */
export function generateOnMediaCSS(
  theme: DefinedTheme,
  warnings?: string[],
): string {
  if (!theme.__onDark && !theme.__onLight) return '';
  const parts: string[] = [];
  const report = declarationReporter(warnings);
  const scopeSelector = themeScopeStart(theme.name);
  const rules = resolvedAdaptationRules(theme);
  const rootAliases = generatedScopedStatusRoleDefaults(theme.tokens, theme.localTokens, rules);
  const mediaStatusRoleDefaults = new Map<MediaSide, [string, string][]>();
  for (const side of ['dark', 'light'] as const) {
    const onMedia = side === 'dark' ? theme.__onDark : theme.__onLight;
    if (!onMedia) continue;
    mediaStatusRoleDefaults.set(side, generatedMediaStatusRoleDefaults(
      onMedia.tokens,
      theme.tokens,
      theme.localTokens,
      rules,
      rootAliases,
    ));
  }
  const emitSurface = (surface: MediaSurface, out: string[]): void => {
    const side = sideOf(surface);
    const location = side === 'dark' ? 'onDark' : 'onLight';
    const onMedia = side === 'dark' ? theme.__onDark : theme.__onLight;
    if (!onMedia) return;
    const declarations = joinDeclarations(readerTextSizeEntries([
      ...Object.entries(onMedia.tokens),
      ...(mediaStatusRoleDefaults.get(side) ?? []),
    ]), undefined, `${location}.tokens`, report);
    if (declarations) {
      out.push(`  ${mediaSelector(surface)} {\n${declarations}\n  }`);
    }

    const components = withoutUnsetComponents(onMedia.components);
    if (components) {
      generateComponentRules(components, out, surface, undefined, true, report, `${location}.components`);
      generateColorOverrides(components, out, surface);
      generateSizeOverrides(components, out, surface);
      generateHeadingWeightOverrides(components, out, surface, theme.components);
    }
  };

  const flipped = themeDarkPageSides(theme);
  /** Every token this side writes, the other side's copy writes again. */
  const coveredBy = (side: MediaSide, other: MediaSide): boolean => {
    const own = side === 'dark' ? theme.__onDark : theme.__onLight;
    const its = other === 'dark' ? theme.__onDark : theme.__onLight;
    if (!own) {
      return true;
    }
    if (!its || own.components) {
      return false;
    }
    return Object.keys(own.tokens).every(token => token in its.tokens);
  };
  for (const side of ['dark', 'light'] as const) {
    const other: MediaSide = side === 'dark' ? 'light' : 'dark';
    if (!flipped.has(other) || coveredBy(side, other)) {
      emitSurface(side, parts);
      continue;
    }
    // Where a dark page flips the surface to the other side, this side's
    // rules leave it out, so what only this side sets (a fill it gives a
    // button) never reaches it there and the theme root's rules apply.
    const byScheme: string[] = [];
    emitSurface(`${side}@unflipped`, byScheme);
    if (byScheme.length > 0) {
      parts.push(
        `  @media not all and (prefers-color-scheme: dark) {\n${byScheme.join('\n\n')}\n  }`,
      );
    }
    const byPreference: string[] = [];
    emitSurface(`${side}@unflipped-preference`, byPreference);
    if (byPreference.length > 0) {
      parts.push(
        `  @media (prefers-color-scheme: dark) {\n${byPreference.join('\n\n')}\n  }`,
      );
    }
  }
  for (const side of flipped) {
    emitSurface(`${side}@dark-page`, parts);
    const byPreference: string[] = [];
    emitSurface(`${side}@dark-page-preference`, byPreference);
    if (byPreference.length > 0) {
      parts.push(
        `  @media (prefers-color-scheme: dark) {\n${byPreference.join('\n\n')}\n  }`,
      );
    }
  }

  const adaptationMediaRoleBlocks: string[] = [];
  for (const rule of rules) {
    const authoredRoles = authoredStatusRoleEntries(rule.tokens);
    if (authoredRoles.length === 0) {
      continue;
    }
    const roleParts: string[] = [];
    for (const surface of ['dark', 'light'] as const) {
      const onMedia = surface === 'dark' ? theme.__onDark : theme.__onLight;
      if (!onMedia) {
        continue;
      }
      const generatedRoles = new Set(
        (mediaStatusRoleDefaults.get(surface) ?? []).map(([role]) => role),
      );
      const restorationEntries: [string, string][] = authoredRoles
        .filter(([role]) => generatedRoles.has(role))
        .map(([role, value]) => [role, mediaRoleRestorationValue(role, value)]);
      if (restorationEntries.length === 0) {
        continue;
      }
      const declarations = joinDeclarations(restorationEntries);
      roleParts.push(`  ${mediaSelector(surface)} {\n${declarations}\n  }`);
      if (flipped.has(surface)) {
        roleParts.push(
          `  ${mediaSelector(`${surface}@dark-page`)} {\n${declarations}\n  }`,
          `  @media (prefers-color-scheme: dark) {\n  ${mediaSelector(`${surface}@dark-page-preference`)} {\n${declarations}\n  }\n  }`,
        );
      }
    }
    if (roleParts.length > 0) {
      adaptationMediaRoleBlocks.push(
        generateAdaptationMediaBlock(rule.query, roleParts, scopeSelector),
      );
    }
  }

  if (parts.length === 0 && adaptationMediaRoleBlocks.length === 0) {
    return '';
  }

  const blocks: string[] = [];
  if (parts.length > 0) {
    const inner = parts.join('\n\n');
    blocks.push(
      `@scope (${scopeSelector}) to (${THEME_SCOPE_TO}) {\n${inner}\n}`,
    );
  }
  blocks.push(...adaptationMediaRoleBlocks);
  return blocks.join('\n\n');
}

/** Emit a single condition outside the theme scope, as in authored order. */
function generateAdaptationMediaBlock(query: string, parts: string[], scopeSelector: string): string {
  const inner = parts.map(part => `  ${part}`).join('\n\n');
  return `@media ${query} {\n  @scope (${scopeSelector}) to (${THEME_SCOPE_TO}) {\n${inner}\n  }\n}`;
}

/** Compile environment-conditioned rules in the order their theme authored them. */
export function generateAdaptationCSS(
  theme: DefinedTheme,
  warnings?: string[],
): ThemeCSSOutput {
  const rules = resolvedAdaptationRules(theme);
  if (rules.length === 0) return {prose: '', component: ''};
  const report = declarationReporter(warnings);

  const scope = `@scope (${themeScopeStart(theme.name)}) to (${THEME_SCOPE_TO})`;
  const scopeSelector = themeScopeStart(theme.name);
  const inMedia = (query: string, parts: string[]) =>
    generateAdaptationMediaBlock(query, parts, scopeSelector);

  const darkPageSides = themeDarkPageSides(theme);
  const rootAliases = generatedScopedStatusRoleDefaults(theme.tokens, theme.localTokens, rules);
  const conditionalAliases = generatedAdaptationStatusRoleDefaults(
    theme.tokens, theme.localTokens, rules, rootAliases,
  );
  const components: string[] = [];
  for (const [index, rule] of rules.entries()) {
    const parts: string[] = [];
    const location = `adaptations.rules[${index}].value`;
    const block = tokenBlock(rule, [...Object.entries(rule.tokens), ...conditionalAliases[index]], location, report);
    if (block !== null) parts.push(block);
    const styles = withoutUnsetComponents(rule.components);
    if (styles) {
      generateComponentRules(styles, parts, undefined, darkPageSides, true, report, `${location}.components`);
      generateColorOverrides(styles, parts);
      generateSizeOverrides(styles, parts);
    }
    if (parts.length > 0) components.push(inMedia(rule.query, parts));
  }

  for (const rule of rules) {
    const authored = authoredStatusRoleEntries(rule.tokens);
    const block = tokenBlock({tokens: {}}, authored);
    if (block) components.push(inMedia(rule.query, [block]));
  }

  // Keep the public Heading weight prop above conditional type/level defaults.
  if (rules.some(rule => rule.components?.heading != null)) {
    const rootWeights: string[] = [];
    generateHeadingWeightOverrides({heading: {}, ...theme.components}, rootWeights);
    components.push(`${scope} {\n${rootWeights.join('\n')}\n}`);
    for (const rule of rules) {
      const weights: string[] = [];
      generateHeadingWeightOverrides(rule.components ?? {}, weights, undefined, undefined, true);
      if (weights.length > 0) components.push(inMedia(rule.query, weights));
    }
  }
  return {prose: '', component: components.join('\n\n')};
}

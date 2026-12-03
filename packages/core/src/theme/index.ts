// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对齐 @astryxdesign/core@0.7.17 src/theme/index.ts 的公开 API（裁剪版）

/**
 * Astryx Theme System — Vue 3 版
 *
 * Exports:
 * - Theme: Provider component that applies theme
 * - defineTheme: Create themes with token + component overrides
 * - Token exports for direct use in StyleX-free styling
 * - useTheme / useThemeName: 读取当前主题令牌与模式
 *
 * 剩余差异见 docs/parity/Theme.md。
 */

export {default as Theme} from './Theme.vue';
export type {BuiltTheme, ThemeInput} from './Theme.types';
// 注意：官方 barrel 不导出 ThemeProps（只在 Theme.tsx 内部使用）；Vue 版同理，
// 因为 utils 的 themeProps/ThemeProps 已占用该名字（`export *` 会冲突）。

export {defineSyntaxTheme, SyntaxTheme, useSyntaxTheme} from './syntax';
export type {
  SyntaxThemeDefinition,
  SyntaxThemeInput,
  SyntaxThemeTokenKey,
  SyntaxThemeTokenMap,
  SyntaxThemeTokenInput,
  SyntaxTokenValue,
  UseSyntaxThemeReturn,
} from './syntax';

export {default as MediaTheme} from './MediaTheme.vue';
export type {MediaThemeProps, MediaThemeMode} from './MediaTheme.types';

export {
  compactDefinition,
  DEFAULT_COMPACT_DEFINITION,
  DEFAULT_WIDTH_BREAKPOINTS,
  WIDTH_BREAKPOINT_NAMES,
  type CompactDefinition,
  type ThemeAdaptationCondition,
  type ThemeAdaptationRule,
  type ThemeAdaptationValue,
  type ThemeAdaptationTypographyConfig,
  type ThemeAdaptationWidthCondition,
  type ThemeAdaptations,
  type WidthBreakpointName,
  type WidthBreakpoints,
} from './themeAdaptations';
export {expandTypeScale, generateTypeScaleComponents, type TypeScaleConfig, type TypeScaleTokens} from './expandTypeScale';
export {expandRadiusScale, type RadiusScaleConfig, type RadiusScaleTokens} from './expandRadiusScale';
export {expandColorScale, type ColorScaleConfig, type ColorScaleTokens} from './expandColorScale';
export {useCompactDefinition} from './useTheme';
export {defineTheme, isDefinedTheme, tokenDefaults} from './defineTheme';
export {compileThemeFamily, type CompiledThemeFamily, type ThemeFamilyReceipt, type ThemeFamilySource} from './compileThemeFamily';
export {
  CHARACTER_EASE,
  MOTION_TEMPO_PROPERTY,
  REDUCED_MOTION_PROPERTY,
  TEMPO_RANGE,
  durationTokensAt,
  expandMotionScale,
  expandThemeMotion,
  preTempoName,
  resolveMotionKnobs,
  resolveThemeMotion,
  type MotionCharacter,
  type MotionScaleConfig,
  type MotionScaleTokens,
  type ResolvedMotionKnobs,
  type ThemeMotion,
  type ThemeMotionConfig,
  type ThemeMotionKnobs,
  type ThemeReducedMotion,
} from './themeMotion';
export {
  generateThemeCSS,
  generateOnMediaCSS,
  generateAdaptationCSS,
  generateThemeRules,
  generateThemeRulesSplit,
  THEME_LAYER_ORDER,
  type ThemeCSSOutput,
  type ThemeRulesSplit,
} from './generateThemeRules';
export {
  registerTheme,
  getRegisteredTheme,
  getRegisteredThemes,
  resetThemes,
} from './themeRegistry';
export type {
  DefineThemeInput,
  DefinedTheme,
  ResolvedDefinedTheme,
  CoreTokenName,
  TokenName,
  TokenValue,
  ComponentStyleMap,
  StyleBlock,
  StyleOverrides,
  ThemePalette,
} from './defineTheme';

export type {
  SyntaxTokenName,
  DomainTokenName,
  DataTokenName,
} from './domainTokenDefaults';

export {
  syntaxTokenDefaults,
  domainTokenDefaults,
  dataTokenDefaults,
} from './domainTokenDefaults';

// Export token defaults and vars for use in custom components and themes
export {
  colorDefaults,
  spacingDefaults,
  sizeDefaults,
  borderDefaults,
  focusDefaults,
  radiusDefaults,
  shadowDefaults,
  durationDefaults,
  easeDefaults,
  typographyDefaults,
  textSizeDefaults,
  fontWeightDefaults,
  typeScaleDefaults,
  colorVars,
  spacingVars,
  sizeVars,
  borderVars,
  focusVars,
  radiusVars,
  shadowVars,
  durationVars,
  easeVars,
  typographyVars,
  textSizeVars,
  fontWeightVars,
  typeScaleVars,
} from './tokens.stylex';

// Export token key types for theme authoring
export type {
  ColorVarName,
  SpacingVarName,
  SizeVarName,
  BorderVarName,
  RadiusVarName,
  ShadowVarName,
  DurationVarName,
  EaseVarName,
  TypographyVarName,
  TextSizeVarName,
  FontWeightVarName,
  TypeScaleVarName,
} from './tokens.stylex';

export {useTheme, useThemeName, useThemeDefinition} from './useTheme';
export type {UseThemeReturn, ThemeContextValue} from './useTheme';
// Vue 惯用写法：注入 key 就叫 ThemeContextKey；`ThemeContext` 别名仅用于 API 命名对齐。
export {ThemeContextKey, ThemeContextKey as ThemeContext} from './useTheme';

export {
  resolveThemeToken,
  resolveThemeTokens,
  tokenVar,
  tokenVars,
} from './tokens';
export type {
  ResolveThemeTokenOptions,
  ResolveThemeTokensOptions,
  ResolvedThemeMode,
} from './tokens';

export type {
  IndicatorComponent,
  IndicatorFamily,
  IndicatorFamilyMap,
  IndicatorMap,
  IndicatorName,
  IndicatorNameOfFamily,
  IndicatorProps,
  IndicatorRegistry,
  IndicatorSize,
  IndicatorState,
} from '../components/Indicator';

export type {TextColorMap} from '../components/Text';
export type {
  BuiltinTextColor,
  BuiltinTextType,
  CustomTextTypes,
  TextColor,
  TextSize,
  TextType,
  TextWeight,
  ThemeMode,
  FontWeight,
  TypographyConfig,
  TypographyRole,
  HeadingTag,
} from './types';

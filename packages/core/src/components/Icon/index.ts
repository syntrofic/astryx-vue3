// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Icon/index.ts（141 行）

/**
 * @file index.ts
 * @input Icon 组件、图标注册表、全局注册、尺寸上下文、生成的图标数据
 * @output 与官方 Icon/index.ts 对齐的公开 API + Vue 版上下文 API + 图标数据/主题注册表
 * @position 组件入口；由 packages/core/src/index.ts 重新导出（Lead 统一生成）
 *
 * 官方导出集合：Icon / renderIconSlot / useIcon / IconProps / IconColor / IconSize /
 * IconType / registerIcons / getIconRegistry / getIcon / getExtendedIcon / resetIcons /
 * IconName / ExtendedIconName / NamespacedIconName / IconRegistry / IconRegistrySource /
 * IconEntry / IconRequest / IconVariantMap / IconVariant / ComponentIcon* 类型。
 *
 * Vue 版增补（官方为内部模块或其它包）：
 * - ComponentIcon / useComponentIcon（官方内部渲染器，Vue 组件目录间只能经 index 引用）
 * - provideIconThemeSource / useIconThemeSource（官方 `<Theme>` 的图标面）
 * - IconDefaultSizeProvider / provideIconDefaultSize / useIconSize（尺寸上下文）
 * - 生成的图标数据与 7 套主题注册表（官方由 theme-* 包提供，Vue 主题包本波次仅 vendor CSS）
 */

export {default as Icon} from './Icon.vue';
export {ComponentIcon} from './ComponentIcon';
export {renderIconSlot} from './renderIconSlot';
export {useIcon, useComponentIcon} from './useIcon';
export {
  IconDefaultSizeProvider,
  IconDefaultSizeKey,
  provideIconDefaultSize,
  useIconSize,
} from './IconDefaultSizeContext';
export {
  registerIcons,
  getIconRegistry,
  getIcon,
  getExtendedIcon,
  resetIcons,
  resolveIcon,
  resolveComponentIcon,
  provideIconThemeSource,
  useIconThemeSource,
  IconThemeSourceKey,
  warnOnce,
  resetWarnings,
} from './registry';
export type {
  IconName,
  ExtendedIconName,
  NamespacedIconName,
  IconRegistry,
  ExtendedIconRegistry,
  IconRegistrySource,
  IconThemeSource,
  IconEntry,
  IconRequest,
  IconNodeValue,
  ComponentIconSlotMap,
  ComponentIconSlotName,
  ComponentIconRequest,
  ComponentIconValue,
  ComponentIconMap,
  ComponentIconStaticMap,
  ComponentIconSlotState,
  ComponentIconFallback,
  ResolvedComponentIcon,
} from './registry';
export {iconSizeValues, ICON_COLORS, ICON_SIZES} from './Icon.types';
export type {
  IconProps,
  IconColor,
  IconSize,
  IconType,
  IconVariant,
  IconVariantMap,
  IconSlotProps,
} from './Icon.types';

// 生成的图标数据 / 主题图标注册表（官方由 theme-* 包提供；Vue 版集中导出，见 README）。
export {
  defaultIconGlyphs,
  lucideIconGlyphs,
  themeIconMappings,
  iconGeneration,
  defaultIconRegistry,
  lucideIconRegistry,
  themeIconRegistries,
  neutralIconRegistry,
  butterIconRegistry,
  chocolateIconRegistry,
  gothicIconRegistry,
  matchaIconRegistry,
  stoneIconRegistry,
  y2kIconRegistry,
  createIconGlyphRegistry,
  renderIconGlyph,
  isIconGlyph,
  THEME_ICON_SLUGS,
} from '../../icons';
export type {
  IconGlyph,
  IconGlyphNode,
  IconGlyphTable,
  IconGenerationInfo,
  IconThemeSlug,
  IconRenderable,
} from '../../icons';

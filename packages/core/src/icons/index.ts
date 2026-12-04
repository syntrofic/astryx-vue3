// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Icon/defaultIcons.tsx + theme-<slug>/src/icons.tsx

/**
 * @file icons/index.ts
 * @input packages/core/src/icons/generated.ts（scripts/gen-icons.mjs 生成的数据表）
 * @output 官方内置兜底图标、lucide 主题图标的 Vue 数据注册表、图形渲染函数、生成元信息
 * @position 图标数据层：与组件层（components/Icon）解耦，数据由脚本从官方源码生成，勿手改。
 *
 * 官方两套图标来源：
 * - `@astryxdesign/core` 的 `defaultIcons`：31 个内联 SVG 兜底图标（其中 1 个 namespaced 键
 *   `numberInput:stepperDown`），24x24 viewBox、stroke 1.5、currentColor。
 * - 7 套官方主题的 `<theme>IconRegistry`：30 个语义名 → lucide-react 组件；SVG 由
 *   lucide-react@1.78 的图标数据按其默认属性渲染（2px stroke、24 viewBox、class="lucide …"）。
 *
 * 数据形状 `IconGlyph = {viewBox, attrs, nodes}` 是官方「图标条目 = React 元素」的 Vue 等价物：
 * 纯数据 + renderIconGlyph() 渲染，避免为 200+ 图标生成独立 .vue 文件。
 */

import {h, type VNode, type VNodeChild} from 'vue';
import {
  defaultIconGlyphs,
  iconGeneration,
  lucideIconGlyphs,
  themeIconMappings,
} from './generated';
import type {
  IconGenerationInfo,
  IconGlyph,
  IconGlyphNode,
  IconGlyphTable,
  IconThemeSlug,
} from './generated';

export {defaultIconGlyphs, lucideIconGlyphs, themeIconMappings, iconGeneration};
export type {IconGenerationInfo, IconGlyph, IconGlyphNode, IconGlyphTable, IconThemeSlug};

/** 渲染一个图标子元素（path / rect / circle / g …）。 */
function renderIconGlyphNode(node: IconGlyphNode): VNode {
  return h(
    node.tag,
    {...node.attrs},
    node.children ? node.children.map(renderIconGlyphNode) : undefined,
  );
}

/**
 * 把图标数据渲染成 `<svg>` VNode。
 * 属性/子元素与官方 SSR 输出逐字符一致（见 docs/parity/Icon.md 的核对结论）。
 */
export function renderIconGlyph(glyph: IconGlyph): VNode {
  return h('svg', {viewBox: glyph.viewBox, ...glyph.attrs}, glyph.nodes.map(renderIconGlyphNode));
}

/** 运行时判定：一个对象是否是生成的图标数据（而非 VNode / 组件）。 */
export function isIconGlyph(value: unknown): value is IconGlyph {
  return (
    typeof value === 'object' &&
    value !== null &&
    'viewBox' in value &&
    'attrs' in value &&
    'nodes' in value &&
    Array.isArray((value as IconGlyph).nodes)
  );
}

/** 图标条目可渲染的 Vue 值。 */
export type IconRenderable = IconGlyph | VNodeChild;

/** 官方内置兜底图标注册表（31 个，含 namespaced 键）。 */
export const defaultIconRegistry: IconGlyphTable = defaultIconGlyphs;

/** 主题图标用到的 lucide 图形表（30 个，按 lucide 图形名索引）。 */
export const lucideIconRegistry: IconGlyphTable = lucideIconGlyphs;

/** 官方主题 slug 列表。 */
export const THEME_ICON_SLUGS: readonly IconThemeSlug[] = iconGeneration.themes as readonly IconThemeSlug[];

/** 用「语义名 → lucide 图形名」映射构建可直接给注册表使用的数据注册表。 */
export function createIconGlyphRegistry(
  mapping: Readonly<Record<string, string>>,
  glyphs: IconGlyphTable = lucideIconGlyphs,
): Readonly<Record<string, IconGlyph>> {
  const registry: Record<string, IconGlyph> = {};
  for (const [semanticName, glyphName] of Object.entries(mapping)) {
    const glyph = glyphs[glyphName];
    if (glyph) registry[semanticName] = glyph;
  }
  return registry;
}

/** 7 套官方主题的图标注册表（`<theme>IconRegistry` 的 Vue 等价物，纯数据）。 */
export const themeIconRegistries: Readonly<
  Record<IconThemeSlug, Readonly<Record<string, IconGlyph>>>
> = Object.fromEntries(
  (Object.keys(themeIconMappings) as IconThemeSlug[]).map((slug) => [
    slug,
    createIconGlyphRegistry(themeIconMappings[slug]),
  ]),
) as Record<IconThemeSlug, Readonly<Record<string, IconGlyph>>>;

/** 官方 `@astryxdesign/theme-neutral` 的 `neutralIconRegistry`。 */
export const neutralIconRegistry = themeIconRegistries.neutral;
/** 官方 `@astryxdesign/theme-butter` 的 `butterIconRegistry`。 */
export const butterIconRegistry = themeIconRegistries.butter;
/** 官方 `@astryxdesign/theme-chocolate` 的 `chocolateIconRegistry`。 */
export const chocolateIconRegistry = themeIconRegistries.chocolate;
/** 官方 `@astryxdesign/theme-gothic` 的 `gothicIconRegistry`。 */
export const gothicIconRegistry = themeIconRegistries.gothic;
/** 官方 `@astryxdesign/theme-matcha` 的 `matchaIconRegistry`。 */
export const matchaIconRegistry = themeIconRegistries.matcha;
/** 官方 `@astryxdesign/theme-stone` 的 `stoneIconRegistry`。 */
export const stoneIconRegistry = themeIconRegistries.stone;
/** 官方 `@astryxdesign/theme-y2k` 的 `y2kIconRegistry`。 */
export const y2kIconRegistry = themeIconRegistries.y2k;

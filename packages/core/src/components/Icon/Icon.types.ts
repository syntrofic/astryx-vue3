// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Icon/Icon.tsx（类型部分）+ IconSize.stylex.ts

/**
 * @file Icon.types.ts
 * @input 无（纯类型 + 尺寸常量）
 * @output IconProps / IconColor / IconSize / IconType / IconVariant 等官方导出类型，
 *   IconSize.stylex.ts 的尺寸值表（Vue 版以 CSS 规则实现，取值常量供其它组件复用）
 * @position Icon 组件与图标槽所有者的公共类型面；与官方 .d.ts 对齐
 */

import type {Component, CSSProperties} from 'vue';
import type {XStyle} from '../../utils';
import type {IconName, NamespacedIconName} from './registry';

/**
 * 官方 IconSize.stylex.ts 的尺寸值：rem 表达，随根字号缩放；
 * 16px 根字号下分别 12 / 16 / 20 / 24px。
 */
export const iconSizeValues = {
  xsm: '0.75rem',
  sm: '1rem',
  md: '1.25rem',
  lg: '1.5rem',
} as const;

/** 官方 `IconSize`：图标尺寸刻度。 */
export type IconSize = keyof typeof iconSizeValues;

/** 运行时尺寸集合（官方 `ICON_SIZES`，用于组件图标槽参数校验）。 */
export const ICON_SIZES: ReadonlySet<IconSize> = new Set<IconSize>([
  'xsm',
  'sm',
  'md',
  'lg',
]);

/**
 * 官方 Icon.tsx `colorStyles` 的键集合（20 个）。
 * 语义色（primary…warning）+ inherit + 非语义调色板色。
 */
export type IconColor =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'disabled'
  | 'accent'
  | 'info'
  | 'success'
  | 'error'
  | 'warning'
  | 'inherit'
  | 'blue'
  | 'red'
  | 'green'
  | 'gray'
  | 'cyan'
  | 'teal'
  | 'yellow'
  | 'orange'
  | 'pink'
  | 'purple';

/** 运行时颜色集合（顺序与官方 colorStyles 声明一致，测试与校验用）。 */
export const ICON_COLORS: readonly IconColor[] = [
  'primary',
  'secondary',
  'tertiary',
  'disabled',
  'accent',
  'info',
  'success',
  'error',
  'warning',
  'inherit',
  'blue',
  'red',
  'green',
  'gray',
  'cyan',
  'teal',
  'yellow',
  'orange',
  'pink',
  'purple',
];

/**
 * 可传给 Icon 的图标组件类型（官方 `IconType = ComponentType<SVGProps<SVGSVGElement>>`）。
 * 其它组件若接受图标 prop，应使用该类型。
 */
export type IconType = Component;

/**
 * 应用扩展的图标变体名。Astryx 自身不定义任何变体；主题在 `iconVariants` 中列出支持的名称，
 * 应用通过模块增强声明它要请求的名称。
 *
 * 官方用法（`declare module '@astryxdesign/core/Icon'`）在 Vue 版对应
 * `declare module '@syntrofic/core/Icon' { interface IconVariantMap { filled: true } }`。
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- augmentation point
export interface IconVariantMap {}

/** 来自可增强 {@link IconVariantMap} 的变体名。 */
export type IconVariant = keyof IconVariantMap & string;

/**
 * Icon 组件 props（官方 `IconProps extends Omit<SVGProps<SVGSVGElement>, 'ref' | 'color'>`）。
 *
 * Vue 版差异（ADR-5，登记于 docs/parity/Icon.md）：
 * - 官方接口 `extends SVGProps<SVGSVGElement>`；Vue `<script setup>` 的编译器无法解析外部
 *   Omit 基类生成运行时 props，因此这里显式列出官方声明的 props。其余 SVG 属性
 *   （fill/stroke/aria-* 等）仍可传入——它们作为 Vue fallthrough attrs 透传到根元素，
 *   行为与官方 spread `{...props}` 一致，只是 TypeScript 类型面未穷举。
 * - `children` 无（图标本身没有子内容）；
 * - `ref` 转发改为组件实例的 `el`（defineExpose），见 README；
 * - `xstyle` 接受普通 CSS 属性对象（官方为 StyleX 样式）。
 */
export interface IconProps {
  /**
   * 要渲染的图标：
   * - 语义名（如 `'close'`、`'chevronDown'`）—— 从主题/全局注册表或内置兜底解析；
   * - namespaced 扩展键（如 `'richtext:bold'`）—— 由某个组件或库注册，主题可按键替换；
   * - SVG 图标组件（Vue 组件，如 lucide-vue-next 的图标）—— 直接以组件模式渲染。
   *
   * 官方要求必须传 `icon`（而不是 `name`）；仅传 `name` 时 Vue 版同样回退渲染并在开发环境告警。
   */
  icon: IconType | IconName | NamespacedIconName;
  /**
   * 颜色变体。语义色跟随角色（`--color-icon-*` / `--color-accent` 令牌），
   * `inherit` 继承周围文字颜色；调色板色选择非语义色相。
   * @default 'inherit'
   */
  color?: IconColor;
  /**
   * 图标尺寸：`xsm` / `sm` / `md` / `lg` = 0.75 / 1 / 1.25 / 1.5rem（16px 根字号下 12/16/20/24px）。
   *
   * 主题在 `components.icon['size:sm']` 等选择器上写 `width`/`height` 即可改写该尺寸，
   * 官方推导为私有变量 `--_icon-width` / `--_icon-height`。
   *
   * 显式值优先；省略时使用所属 Astryx 组件提供的最接近默认尺寸（IconDefaultSizeProvider），
   * 再回退 `'md'`。
   */
  size?: IconSize;
  /**
   * 请求当前主题为语义图标提供的替代图稿（如 `'filled'`）。名称来自可增强的 IconVariantMap。
   *
   * 只有主题在 `iconVariants` 中列出该变体（继承条目还需定义它的主题也列出）时，
   * 条目才会收到它；否则绘制常规图稿。直接传入的图标组件忽略它，且它**绝不写入 DOM**、
   * 没有主题选择器。
   */
  variant?: IconVariant;
  /**
   * 有含义的独立图标的可访问名称。设置后以 `role="img"` + `aria-label` 暴露给辅助技术，
   * 并移除默认的 `aria-hidden`；空字符串等同省略（装饰性）。装饰性图标不要设置。
   */
  label?: string;
  /**
   * 自定义样式（官方为 StyleX 样式）。Vue 版接受普通 CSS 属性对象或数组，
   * 合并到图标自身的内联样式之后。
   */
  xstyle?: XStyle;
  /** 追加到渲染图标上的类名（与 `astryx-icon` 稳定类名并列）。 */
  className?: string;
  /** 合并到渲染图标上的内联样式（在 Icon 自身尺寸/颜色样式之后）。 */
  style?: CSSProperties;
}

/** `renderIconSlot` 的 props（官方 `{size?, color?}`）。 */
export interface IconSlotProps {
  size?: IconSize;
  color?: IconColor;
}

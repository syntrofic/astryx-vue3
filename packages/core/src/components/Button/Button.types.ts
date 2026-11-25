// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Button/Button.tsx（类型部分）
//           + src/Button/index.ts（ButtonVariantMap / ButtonVariant / ButtonSize）

/**
 * @file Button.types.ts
 * @input 官方 ButtonProps / ButtonVariantMap / ButtonVariant / ButtonSize
 * @output ButtonProps、ButtonVariantMap、ButtonVariant、ButtonSize、
 *   ButtonSemanticType 等公共类型
 * @position Button 家族公共类型；Vue 版按 ADR-5「props 同名同类型」逐条对齐
 *   官方 .d.ts，children / icon / endContent 等 ReactNode 内容型 props 额外允许
 *   以 Vue 插槽提供（见 README「props → 插槽映射表」）。
 */

import type {Component, VNode} from 'vue';
import type {Elevation, SizeValue, XStyle} from '../../utils';
import type {LinkComponentType} from '../Link';

/**
 * Extensible variant map for Button.
 *
 * Theme builds can add custom variants via TypeScript module augmentation:
 * @example
 * ```
 * declare module '@syntrofic/core/Button' {
 *   interface ButtonVariantMap {
 *     'primary-muted': true;
 *   }
 * }
 * ```
 */
export interface ButtonVariantMap {
  primary: true;
  secondary: true;
  ghost: true;
  destructive: true;
}

/** Button variant type derived from ButtonVariantMap. */
export type ButtonVariant = keyof ButtonVariantMap;

/** Button size type derived from官方 sizeStyles（sm/md/lg）。 */
export type ButtonSize = 'sm' | 'md' | 'lg';

/** 官方 `type` 属性的三种取值。 */
export type ButtonSemanticType = 'button' | 'submit' | 'reset';

/**
 * 内容型 prop（官方 ReactNode）的 Vue 形态：
 * 组件 / VNode / 文本 / 数字。可渲染判定与官方 `isRenderable()` 一致——
 * `null`、`undefined`、布尔值、空字符串不渲染。
 */
export type ButtonContent = Component | VNode | string | number | boolean | null | undefined;

/**
 * Button 的公共 props。
 *
 * 与官方 ButtonProps 的差异仅在 Vue 机制层（见 README）：
 * - `children`（官方 ReactNode）→ 默认插槽；
 * - `icon` / `endContent` 可继续作为 prop 传入（parity fixtures 与迁移兼容），
 *   也可用同名插槽（`icon` / `end-content`）提供，插槽优先；
 * - 原生事件（click / keydown / pointerdown…）与 `class` / `style` /
 *   `aria-*` / `data-*` 走 attrs 透传，不声明 emits。
 */
export interface ButtonProps {
  /** HTML button type attribute. @default 'button' */
  type?: ButtonSemanticType;
  /** HTML name attribute for form submission. */
  name?: string;
  /** HTML value attribute for form submission. */
  value?: string | number | ReadonlyArray<string>;
  /** Associates the button with a form element by ID. */
  form?: string;
  /**
   * Accessible label for the button (required for accessibility).
   * Rendered as visible text by default. When `isIconOnly` is true,
   * used as aria-label instead.
   */
  label: string;
  /**
   * The visual style variant of the button.
   * @default 'secondary'
   */
  variant?: ButtonVariant;
  /**
   * The size of the button.
   * @default 'md'
   */
  size?: ButtonSize;
  /**
   * Resting elevation — the shadow depth the button sits at. Use for floating
   * buttons (FABs) that hover above content. `none` is the default flat button.
   * @default 'none'
   */
  elevation?: Elevation;
  /**
   * Whether the button is disabled.
   * @default false
   */
  isDisabled?: boolean;
  /**
   * Whether the button is in a loading state. Loading prevents interaction
   * without dimming the spinner; explicit disabled states remain dimmed.
   * @default false
   */
  isLoading?: boolean;
  /**
   * Keep the button interactive while a `clickAction` is pending. The loading
   * state still renders the spinner and `aria-busy`, but the button is not
   * disabled and the in-flight action is not deduped — so a re-click lands and
   * interrupts the previous action with a fresh one.
   * @default false
   */
  isInterruptible?: boolean;
  /**
   * Click handler. For async actions that should show a loading state,
   * use `clickAction` instead.
   */
  onClick?: (event: MouseEvent) => void;
  /**
   * Async click action. Shows loading state while pending.
   * （Vue 版把 React transition 展开为 `isPending` ref + `await`；语义差异见
   * README「已登记偏差」。）
   */
  clickAction?: (event: MouseEvent) => void | Promise<void>;
  /**
   * Icon element rendered before the label text.
   * 也可用 `icon` 插槽提供（插槽优先）。
   */
  icon?: ButtonContent;
  /**
   * When true, renders as a square icon-only button with `label` as aria-label.
   * Requires `icon` to be provided.
   * @default false
   */
  isIconOnly?: boolean;
  /**
   * Width of the button. Numbers are treated as pixels, strings are used as-is
   * (e.g. `'100%'` for a full-width button). By default the button sizes to
   * its content.
   */
  width?: SizeValue;
  /**
   * Content rendered after the label text (badge, icon, chevron, etc.).
   * Ignored when `isIconOnly` is true to preserve square aspect ratio.
   * 也可用 `end-content` 插槽提供（插槽优先）。
   */
  endContent?: ButtonContent;
  /**
   * Tooltip text shown on hover. 官方由 useTooltip 注入 hover/focus 行为与
   * `aria-describedby`；Vue 版当前仅接受该 prop（Tooltip 子系统未移植，
   * 见 README「未覆盖 / TEMP-PENDING」）。
   */
  tooltip?: string;
  /**
   * When provided, renders the button as a link (`<a>` or custom component).
   * When the button is disabled, still renders as `<button>` regardless of href
   * (disabled links are an accessibility anti-pattern).
   */
  href?: string;
  /**
   * Custom link component to use when `href` is provided.
   * Overrides the provider-level default set by LinkProvider.
   */
  as?: LinkComponentType;
  /** HTML target attribute for the link. Only applies when `href` is provided. */
  target?: string;
  /** HTML rel attribute for the link. Only applies when `href` is provided. */
  rel?: string;
  /**
   * 普通 CSS 属性对象（官方 StyleXStyles 的 Vue 等价物）。
   * Button 自身不消费 xstyle（官方把 xstyle 作为 stylex.props 的最后一项合并，
   * ToggleButton 借此叠加按压底色）；Vue 版改由 ToggleButton 用内部类 + data-*
   * 实现，xstyle 仍合并到根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
  /** Additional CSS class on the rendered button or link. */
  className?: string;
}

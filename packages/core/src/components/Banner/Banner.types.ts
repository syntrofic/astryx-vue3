// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Banner/Banner.tsx（895 行）+ Banner/index.ts（类型部分）

/**
 * @file Banner.types.ts
 * @output BannerStatusMap / BannerStatus / BannerContainerMap / BannerContainer /
 *   CollapsibleConfig / BannerProps
 * @position Banner 组件公共类型，与官方 .d.ts 逐条对齐。
 */

import type {VNodeChild} from 'vue';
import type {Elevation, XStyle} from '../../utils';
import type {VueRef} from '../../composables/useMergedRefs';

/**
 * 扩展点：主题包通过 module augmentation 增加自定义状态（官方 BannerStatusMap）。
 * 未知状态回落到基础视觉（无状态底色、无默认图标）。
 *
 * @example
 * ```ts
 * declare module '@syntrofic/core/Banner' {
 *   interface BannerStatusMap {
 *     critical: true;
 *   }
 * }
 * ```
 */
export interface BannerStatusMap {
  info: true;
  warning: true;
  error: true;
  success: true;
}

/** 控制图标与配色的状态类型。 */
export type BannerStatus = keyof BannerStatusMap;

/**
 * 扩展点：主题包通过 module augmentation 增加自定义容器类型。
 *
 * @example
 * ```ts
 * declare module '@syntrofic/core/Banner' {
 *   interface BannerContainerMap {
 *     inline: true;
 *   }
 * }
 * ```
 */
export interface BannerContainerMap {
  card: true;
  section: true;
}

/**
 * 容器类型：
 * - `card`：独立卡片（圆角 + 阴影）；
 * - `section`：整宽区块（无圆角）。
 */
export type BannerContainer = keyof BannerContainerMap;

/**
 * 折叠行为配置（官方 `CollapsibleConfig`，与 Collapsible 共享形状）。
 */
export interface CollapsibleConfig {
  /** 非受控时的初始展开状态。@default true */
  defaultIsOpen?: boolean;
  /** 受控展开状态；提供即受控。 */
  isOpen?: boolean;
  /** 展开状态变化回调。 */
  onOpenChange?: (isOpen: boolean) => void;
}

/**
 * 官方 `BannerProps` 的 Vue 映射。
 *
 * 富内容可用 VNode props 或对应插槽（`endContent` 对应 `end-content`）。
 */
export interface BannerProps {
  className?: string;
  /** Receives the native banner frame while mounted. */
  elementRef?: VueRef<HTMLDivElement>;
  children?: VNodeChild;
  /** 控制图标与配色的状态类型（必填）。 */
  status: BannerStatus;

  /**
   * 头部主标题（也可使用 `title` 插槽）。
   */
  title?: VNodeChild;

  /** 标题下方的可选描述（也可使用 `description` 插槽）。 */
  description?: VNodeChild;

  /** 覆盖默认状态图标（也可使用 `icon` 插槽）。 */
  icon?: VNodeChild;

  /**
   * 是否可关闭。为 true 时显示关闭按钮并内部管理 dismissed 状态。
   *
   * @default false
   */
  isDismissable?: boolean;
  /** Called when the user dismisses the banner. */
  onDismiss?: () => void;

  /**
   * 关闭按钮的无障碍名与可见 tooltip（替换默认）。
   * 默认：`title` 为字符串时为 "Dismiss {title}"，否则为 "Dismiss"。
   */
  dismissLabel?: string;

  /**
   * 头部末尾（end-aligned）的操作内容（也可使用 `end-content` 插槽）。
   * 通常是一个 secondary/ghost Button。
   */
  endContent?: VNodeChild;

  /**
   * 容器类型。
   *
   * @default 'card'
   */
  container?: BannerContainer;

  /**
   * 静止海拔（阴影深度）。`none` 为默认的内联横幅。
   *
   * @default 'none'
   */
  elevation?: Elevation;

  /**
   * 内容区（默认插槽）是否由头部右侧的展开/收起开关控制。默认开启、初始收起：
   * - 省略 / `true`：可折叠，初始收起；
   * - `{defaultIsOpen: true}`：可折叠，初始展开；
   * - `{isOpen, onOpenChange}`：受控；
   * - `false`：不折叠（内容始终可见、无开关、无 aria-expanded）。
   *
   * @default true
   */
  collapsible?: boolean | CollapsibleConfig;

  /**
   * 覆盖根元素的 ARIA role。传 `'alert'` 时（官方行为）：根元素不输出 role，
   * `aria-*` 与 role 落到**消息元素**（标题 + 描述），操作/内容区不参与播报。
   */
  role?: string;

  /**
   * 布局自定义样式（外边距、定位、尺寸）。官方是 StyleXStyles；Vue 版接受
   * 普通 CSS 属性对象或数组，合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}

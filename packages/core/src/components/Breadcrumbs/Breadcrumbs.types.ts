// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Breadcrumbs/Breadcrumbs.tsx + index.ts（类型部分）

/**
 * @file Breadcrumbs.types.ts
 * @output BreadcrumbsVariantMap / BreadcrumbsVariant / BreadcrumbsProps
 * @position Breadcrumbs 模块类型入口；与官方 .d.ts 对齐。
 */

import type {CSSProperties, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';

/**
 * Breadcrumbs 的可扩展变体映射（官方 `BreadcrumbsVariantMap`）。
 * 主题包可通过 TypeScript 模块增强追加自定义变体。
 */
export interface BreadcrumbsVariantMap {
  default: true;
  supporting: true;
}

/** 视觉变体：`default` 标准文本；`supporting` 更小、次要文本（官方 `BreadcrumbsVariant`）。 */
export type BreadcrumbsVariant = keyof BreadcrumbsVariantMap;

/**
 * Breadcrumbs props（官方 `BreadcrumbsProps`）。
 * `children` → 默认插槽；`separator` 的 ReactNode → `separator` prop（字符串/数字）
 * 或 `#separator` 插槽；其余 BaseProps 走 attrs 透传。
 */
export interface BreadcrumbsProps {
  /**
   * 分隔符：仅装饰用途（`aria-hidden`）。默认 `/`，内置斜杠在 RTL 下自动镜像。
   * 自定义元素分隔符用 `#separator` 插槽。
   * @default '/'
   */
  separator?: VNodeChild;

  /**
   * 视觉变体。
   * - `'default'`：标准文本样式
   * - `'supporting'`：更小、次要文本，用于密集界面
   * @default 'default'
   */
  variant?: BreadcrumbsVariant;

  /**
   * 导航 landmark 的无障碍名称（`aria-label`）。
   * @default 'Breadcrumb'（官方 i18n 英文回退；i18n 子系统未移植，见 README）
   */
  label?: string;

  /** 普通 CSS 属性对象/数组，合并进根元素内联样式（官方 `xstyle`）。 */
  xstyle?: XStyle;

  /** 迁移别名：React 的 className → Vue 的 class。 */
  className?: string;

  /** 根元素内联样式。 */
  style?: CSSProperties;
}

// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Outline/{types.ts,Outline.tsx}（类型部分）

/**
 * @file Outline.types.ts
 * @output OutlineItem / OutlineProps / OutlineDensity
 * @position Outline 的公开类型入口（对应官方 `src/Outline/types.ts` 与
 *   `src/Outline/Outline.tsx` 的 `OutlineProps`）。
 */

import type {MaybeRefOrGetter} from 'vue';
import type {XStyle} from '../../utils';

/** 大纲条目：对应官方 `OutlineItem`。 */
export interface OutlineItem {
  /** 唯一 id，通常与目标标题元素的 DOM id 一致。 */
  id: string;

  /** 条目展示文案。 */
  label: string;

  /** 标题深度（1-6），决定缩进层级。 */
  level: number;
}

/** 密度变体：对应官方 `density`。 */
export type OutlineDensity = 'default' | 'compact';

/**
 * 官方 `OutlineProps` 的 Vue 映射。
 *
 * BaseProps（className、style、id、aria-*、data-*、原生事件）由 Vue attrs 透传承担；
 * 非原生回调映射为 emits（见 `Outline.vue`）：
 * - `onActiveIdChange` → `@active-id-change`（同时发 `update:activeId` 供 v-model）
 * - `onNavigateStart` → `@navigate-start`
 * - `onNavigateEnd` → `@navigate-end`
 */
export interface OutlineProps {
  'data-testid'?: string;
  /** Additional class on the outline navigation. */
  className?: string;

  /** 有序标题项；`id` 应匹配目标标题元素的 id。 */
  items: OutlineItem[];

  /** 当前激活项 id。提供即受控，并关闭内置滚动监听。 */
  activeId?: string;
  /** Reports a newly active outline item. */
  onActiveIdChange?: (id: string) => void;

  /** nav 地标的无障碍标签；调用方传入的 aria-label 优先。默认取 catalog `@astryx.outline.label`。 */
  label?: string;

  /** 密度变体，默认 `default`。 */
  density?: OutlineDensity;

  /** 覆盖滚动根顶部的固定顶栏高度（px），默认 0。 */
  offset?: number;

  /**
   * 要跟踪的滚动容器，替代自动探测最近的可滚动祖先。
   * Vue 版接受元素本身、`Ref` 或 getter（官方为 `React.RefObject`）。
   */
  scrollContainerRef?: MaybeRefOrGetter<HTMLElement | null | undefined>;

  /** 激活条目时是否执行滚动，默认 true。 */
  hasScrollOnClick?: boolean;

  /** Reports the destination before navigation begins. */
  onNavigateStart?: (id: string) => void;
  /** Reports the destination when navigation ends or is interrupted. */
  onNavigateEnd?: (id: string) => void;

  /** 普通 CSS 属性对象（ADR-5；官方为 StyleXStyles）。 */
  xstyle?: XStyle;
}

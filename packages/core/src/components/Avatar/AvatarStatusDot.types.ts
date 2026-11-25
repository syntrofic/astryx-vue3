// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Avatar/AvatarStatusDot.tsx（类型部分）

/**
 * @file AvatarStatusDot.types.ts
 * @output AvatarStatusDotVariantMap / AvatarStatusDotVariant / AvatarStatusDotProps
 * @position 状态点公共类型，与官方 `.d.ts` 逐条对齐。
 */

import type {VNodeChild} from 'vue';
import type {BaseProps} from '../../BaseProps';
import type {VueRef} from '../../composables/useMergedRefs';
import type {XStyle} from '../../utils';
import type {AvatarStatusDotVariantMap} from './index';

/** 状态点 variant（可经 {@link AvatarStatusDotVariantMap} 扩展）。 */
export type AvatarStatusDotVariant = keyof AvatarStatusDotVariantMap;

/**
 * 官方 `AvatarStatusDotProps` 的 Vue 映射。
 *
 * - `icon` 可通过 prop 或默认插槽提供。
 * - 其余 `BaseProps` 走 Vue attrs 透传（ADR-5）。
 */
export interface AvatarStatusDotProps extends /* @vue-ignore */ BaseProps<HTMLDivElement> {
  icon?: VNodeChild;
  className?: string;
  /** Receives the native status-dot div. */
  elementRef?: VueRef<HTMLDivElement>;

  /**
   * 语义 variant。每个 variant 同时表达颜色与独特形状，状态不只靠颜色传达
   * （WCAG 2.1 SC 1.4.1）：
   * - `success` — 实心绿点（在线、已接受）
   * - `neutral` — 灰色圆环（离开、离线、待定）
   * - `error` — 红色点 + 横杠（忙碌、勿扰）
   * @default 'success'
   */
  variant?: AvatarStatusDotVariant;

  /**
   * 状态点的无障碍标签，说明指示器含义（如 "Online"、"Busy"）。
   *
   * 注意：在 Avatar 内状态点位于 `role="img"` 子树里（后代语义被裁剪），
   * 它不是独立停靠点；Avatar 读取该 `label` 并合成进自己的可访问名
   * （如 "Jane Doe, Online"）。独立使用时状态点自身以 `role="img"` + `label`
   * 暴露。
   */
  label?: string;

  /**
   * 布局自定义样式（官方 StyleXStyles → Vue 普通 CSS 对象/数组，ADR-5）。
   */
  xstyle?: XStyle;
}

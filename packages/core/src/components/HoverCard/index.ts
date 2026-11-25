// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/HoverCard/index.ts

/**
 * @file HoverCard 模块导出
 *
 * 与官方 `src/HoverCard/index.ts` 的导出集合对齐：
 * - `HoverCard`（组件）
 * - `useHoverCard`（低层挂载 API：positionRef / interactionRef / renderHoverCard 等，
 *   用于把卡片挂到既有元素上而不改变其 DOM）
 *
 * 官方 index 另导出 `HoverCardOptions` / `HoverCardReturn` / `HoverCardFocusTrigger` /
 * `HoverCardTouchTrigger`；Vue 版同样导出（选项值支持响应式 getter）。
 */

export {default as HoverCard} from './HoverCard.vue';
export {useHoverCard} from './useHoverCard';
export type {
  HoverCardContent,
  HoverCardFocusTrigger,
  HoverCardOptions,
  HoverCardProps,
  HoverCardRenderProps,
  HoverCardReturn,
  HoverCardTouchTrigger,
  LayerAlignment,
  LayerPlacement,
} from './HoverCard.types';

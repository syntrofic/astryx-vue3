// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Swipe/index.ts

/**
 * @file Swipe 模块导出
 * @output 对应官方 `src/Swipe/index.ts` 的公共导出：`createSwipe` +
 *   `CreateSwipeOptions` / `SwipeAction` / `Swipe` 类型。
 *   额外导出内部接缝（`@internal`）：`swipeHostOf` / `makeSwipe` /
 *   `swipeWithItemKey` / `SwipeActionsLayer` / 行根样式 / 释放规则纯函数，
 *   供同包 `Item` / `List` 接线与单测使用。
 * @position `@syntrofic/core/Swipe` 子路径入口。
 */

// 面板/轨道/条目的声明（官方在 SwipeActionsLayer.tsx 的 stylex.create 里）。
import './swipe.css';

export {createSwipe} from './createSwipe';
export type {CreateSwipeOptions, SwipeAction, Swipe} from './Swipe.types';

// ---------------------------------------------------------------------------
// 内部接缝（官方不导出；Vue 版因「组件目录之间禁止 import 私有文件」必须在
// index 上暴露，供 Item / List / ListItem 接线）。@internal
// ---------------------------------------------------------------------------

/** @internal */
export {
  makeSwipe,
  swipeHostOf,
  swipeWithItemKey,
  swipeHostRootClass,
} from './swipeHost';

/** @internal 行内滑动层组件（`createSwipe` 携带；Item deprecated 路径懒加载）。 */
export {SwipeActionsLayer} from './SwipeActionsLayer';

/** @internal 层 props（Item deprecated 路径构造条目时使用）。 */
export type {
  ItemSwipeActionVariant,
  ItemSwipeBehavior,
  SwipeAttachment,
  SwipeBridge,
  SwipeEntry,
  SwipeHost,
  SwipeLayerProps,
  SwipeRowFacts,
} from './Swipe.types';

/** @internal 释放规则（官方 `swipeRelease.test.ts` 覆盖的纯函数）。 */
export {
  SWIPE,
  confirmPoint,
  confirmedOffset,
  isSwipeOpen,
  physicalSign,
  resolveRelease,
  useSwipeAction,
} from './useSwipeAction';
export type {
  SwipeLayout,
  SwipePanelRefs,
  SwipePhase,
  SwipeRelease,
  SwipeReleaseBehavior,
  SwipeSide,
  SwipeState,
  UseSwipeActionOptions,
  UseSwipeActionResult,
} from './useSwipeAction';

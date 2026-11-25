// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Swipe/swipeHost.ts（运行时部分）
//          + src/Swipe/swipeHost.stylex.ts（root 样式）

/**
 * @file swipeHost.ts
 * @input 无（运行时不依赖组件/手势/动画）
 * @output `makeSwipe` / `swipeHostOf` / `swipeWithItemKey`、行根样式
 *   `swipeHostRootClass`，以及公共类型 re-export
 * @position 行唯一在运行时 import 的 swipe 模块：不含手势、动画、渲染代码，
 *   也不含 swipe 规则。`createSwipe.ts` 带来这些，因此只有真正使用滑动操作的
 *   调用方才打包它们。
 */

import type {Swipe, SwipeHost} from './Swipe.types';

// 官方 `swipeHost.ts` 同时承载类型与三个运行时助手；Vue 版把类型拆到
// `Swipe.types.ts`（便于 `index.ts` 只导出官方公共类型），这里 re-export
// 使 `./swipeHost` 与官方模块形状一致。
export type {
  CreateSwipeOptions,
  ItemSwipeActionVariant,
  ItemSwipeBehavior,
  Swipe,
  SwipeAction,
  SwipeAttachment,
  SwipeBridge,
  SwipeEntry,
  SwipeHost,
  SwipeLayerProps,
  SwipeRowFacts,
} from './Swipe.types';

/**
 * 被服务行根上的稳定修饰类（官方 `swipeHostStyles.root` 的等价物）：
 * 官方是 StyleX 静态样式，编译成类；Vue 版同样用类（`swipe.css` 里声明），
 * 不用内联样式——避免 `@style` 与官方编译产物不一致。
 * - `touch-action: pan-y pinch-zoom` 让浏览器继续滚动列表，行只拥有水平移动；
 * - `transform: translate3d(var(--_item-swipe-travel, 0px), 0, 0)` 把
 *   `useSwipeAction` 每帧写到根上的位移画出来。
 */
export const swipeHostRootClass = 'astryx-item--swipe-host';

// 每个 Swipe 值以这个 key 携带它的 host：不可枚举、不可写。包内每份副本都生成
// 同一个 key，所以 swizzle 过的 Item 能找到包生成的值的 host；手搓的值没有。
const HOST = Symbol.for('@astryxdesign/core/swipe/host');

/** 从制造者视角读取的 Swipe 值。 */
interface HostedSwipe {
  readonly [HOST]?: SwipeHost;
}

/** 为一个 host 制造 Swipe 值（`createSwipe.ts`）。 */
export function makeSwipe<Id extends string = string>(
  host: SwipeHost,
): Swipe<Id> {
  const swipe: Swipe<Id> = Object.freeze(
    Object.defineProperty({}, HOST, {value: host}),
  );
  return swipe;
}

/** 取 Swipe 值的 host；不是本包生成的值返回 null。 */
export function swipeHostOf(swipe: Swipe): SwipeHost | null {
  return (swipe as HostedSwipe)[HOST] ?? null;
}

/**
 * `ListItem` 交给 `Item` 的 Swipe 值：同样的操作与运行时，带着行的 key。
 */
export function swipeWithItemKey(
  swipe: Swipe,
  itemKey: string | number | undefined,
): Swipe {
  const host = swipeHostOf(swipe);
  if (host == null || itemKey == null) {
    return swipe;
  }
  return makeSwipe({
    ...host,
    attach: (facts, onBridge) => host.attach({...facts, itemKey}, onBridge),
  });
}

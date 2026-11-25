// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Swipe/swipeHost.ts（类型部分）

/**
 * @file Swipe.types.ts
 * @input —
 * @output 官方 `Swipe/index.ts` 的公共类型：`SwipeAction` / `CreateSwipeOptions` /
 *   `Swipe`，以及内部契约 `SwipeEntry` / `SwipeRowFacts` / `SwipeHost` /
 *   `SwipeBridge` / `SwipeLayerProps` / `SwipeAttachment`
 * @position Swipe 子系统的类型面。逐条对齐官方 `swipeHost.ts`；公开导出只有
 *   `SwipeAction` / `CreateSwipeOptions` / `Swipe`（见 `Swipe/index.ts`）。
 */

import type {Component, VNodeChild} from 'vue';

/**
 * 操作的外观：普通、你意图的那一个、危险的那一个。不是状态集——动词不是状态。
 */
export type ItemSwipeActionVariant = 'neutral' | 'accent' | 'destructive';

/**
 * 一个动词。行把它渲染成 `variant` 颜色的填充面，图标在标签上方。
 * 每个字段在手势开始前已知，所以定义可放在模块作用域。
 */
export interface SwipeAction<Id extends string = string> {
  /** 命名操作。`onActivate` 收到它，行按操作的 id 给面板设 key。 */
  id: Id;
  /** 动词的名字，行停在打开状态时也是按钮的可访问名。 */
  label: string;
  /** 画在标签上方。 */
  icon?: VNodeChild;
  /**
   * 在静止条目上点击、全滑确认、或 `commit` 释放时触发。行滑出时
   * （全滑、commit、带 `hasRemoval` 的点击条目），在行内容离开盒子后触发一次。
   */
  onActivate: (event: {
    id: Id;
    itemKey: string | number | undefined;
  }) => void;
  isDisabled?: boolean;
  /** @default 'accent' */
  variant?: ItemSwipeActionVariant;
  /** 此操作触发后，行保持在外部而不是弹回。@default false */
  hasRemoval?: boolean;
}

/**
 * `reveal`：快速释放沿运动方向，慢速释放超过面板一半时打开；打开的行的条目是
 * 真按钮；甩动从不触发条目；长拖触发最外层条目。`commit`：越过确认点释放时
 * 行滑出并触发该侧唯一条目；没有静止状态，面板是表现性的；一侧有两个及以上
 * 条目时 commit 不触发任何条目。
 */
export type ItemSwipeBehavior = 'reveal' | 'commit';

/**
 * 每侧被横向拖拽揭开的动词（最外层在最后），以及滑动行为。
 * `leading` 由朝 inline 末端拖拽揭开，`trailing` 由朝 inline 起点拖拽揭开。
 */
export interface CreateSwipeOptions<Id extends string = string> {
  /** 朝 inline 末端（LTR 向右）拖动揭开；最外层在最后。 */
  leading?: ReadonlyArray<SwipeAction<Id>>;
  /** 朝 inline 起点（LTR 向左）拖动揭开；最外层在最后。 */
  trailing?: ReadonlyArray<SwipeAction<Id>>;
  /** 滑动做什么，两侧共享。@default 'reveal' */
  swipeBehavior?: ItemSwipeBehavior;
}

/**
 * 配置好的滑动操作。调用方只通过 `createSwipe` 创建，只传给 `swipe`；
 * 内容不公开，类型携带操作的 id。
 */
export interface Swipe<Id extends string = string> {
  /** 永不存在的 brand，使包里与 swizzle 副本的 swipe 类型互相匹配。 */
  readonly '@astryxdesign/core/swipe/v1'?: never;
  /** 操作 id，仅用于类型：永不实际存在。 */
  readonly '@astryxdesign/core/swipe/ids'?: Id;
}

/**
 * 行运行时的操作：`createSwipe` 生成的一个，或已废弃 `swipeActions` 的条目。
 * 后者 id 可选，其处理函数不接收参数；行以条目的 id 与行的 key 调用。
 */
export interface SwipeEntry {
  readonly id?: string;
  readonly label: string;
  readonly icon?: VNodeChild;
  onActivate(event: {
    id: string;
    itemKey: string | number | undefined;
  }): unknown;
  readonly isDisabled?: boolean;
  readonly variant?: ItemSwipeActionVariant;
  readonly hasRemoval?: boolean;
}

/**
 * 行交给运行时的自述：它是否被 swipe 服务由运行时决定。
 */
export interface SwipeRowFacts {
  /** 根元素的 role（若有）。 */
  readonly role: string | undefined;
  readonly isDisabled: boolean;
  /** 行是嵌套控件的放大命中目标（委托模式）。 */
  readonly isDelegate: boolean;
  /** 根元素本身就是链接。 */
  readonly isLinkRoot: boolean;
  /** `ListItem` 的 `itemKey`；普通 `Item` 没有。 */
  readonly itemKey?: string | number;
}

/**
 * 运行时交给被服务行的东西。行根元素采用 `rootStyle`（位移与留给浏览器的
 * 触摸），行在根内渲染 `layer`（面板与手势），根把键盘事件转发进 `bridge`。
 */
export interface SwipeAttachment {
  /**
   * 加到行根上的稳定修饰类（官方 `swipeHostStyles.root` 是 StyleX 静态样式，
   * 编译成类；Vue 版同样用类，声明在 `Swipe/swipe.css`）。
   */
  readonly rootClass: string;
  /** 面板 + 手势，作为行根的最后一个子节点渲染。 */
  readonly layer: {
    readonly component: Component;
    readonly props: SwipeLayerProps;
  };
}

/**
 * 行读取的 Swipe 值：声明好的操作，以及值携带的运行时。
 */
export interface SwipeHost {
  readonly leading: ReadonlyArray<SwipeEntry>;
  readonly trailing: ReadonlyArray<SwipeEntry>;
  readonly behavior: ItemSwipeBehavior;
  /** 该行是否被服务。 */
  readonly serves: (facts: SwipeRowFacts) => boolean;
  /** 行是否被服务；若被服务，如何服务。 */
  readonly attach: (
    facts: SwipeRowFacts,
    onBridge?: (bridge: SwipeBridge | null) => void,
  ) => SwipeAttachment | null;
}

/**
 * 行根转发键盘事件的桥（Escape 关闭静止打开的行）。层挂载时写入、离开时清空。
 */
export interface SwipeBridge {
  onKeyDown: (event: KeyboardEvent) => void;
}

/** 滑动层接收的 props。 */
export interface SwipeLayerProps {
  /** 层挂载时以桥调用；离开时以 `null` 调用。 */
  onBridge?: (bridge: SwipeBridge | null) => void;
  leading: ReadonlyArray<SwipeEntry>;
  trailing: ReadonlyArray<SwipeEntry>;
  behavior: ItemSwipeBehavior;
  /** 行的 key，传给每个 `onActivate`。 */
  itemKey?: string | number;
}

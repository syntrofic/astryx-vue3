// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/List/listReorderContext.ts 的跨副本身份协议

/**
 * @file listReorderContext.ts
 * @input utils/sharedRealm.ts 的注册键
 * @output `REORDER_ENGINE`：reorderable 对象携带其重排机械的共享键；以及
 *   List、createReorderable 与 internal/reorder 之间共享的内部类型。
 * @position List 重排内部协议。与官方相同，键名与协议版本通过
 *   `sharedKey('list/reorder-engine', 1)` 注册，因此 Core 的不同副本读取同一个
 *   symbol。Vue 的会话本身由消费组件的 composable 拥有；携带的 engine 暴露的是
 *   身份敏感的两步：把会话的 start binding 登记到创建对象那一副本的注册表，
 *   以及按 owner options 查找已登记会话。
 */

import {sharedKey} from '../../utils/sharedRealm';
import type {ReorderHandleOptions} from '../../reorderable/createReorderable';

/**
 * reorderable 对象携带其机械的键。`sharedKey` 注册它，所以一个副本的 List 能
 * 读取另一个副本创建的对象，适配后的对象也把会话登记回 owner 的注册表。
 */
export const REORDER_ENGINE = sharedKey('list/reorder-engine', 1);

export type ListReorderKey = string | number;

/** List 重排向 owner 报告并询问的内容（createReorderable 的选项形状）。 */
export interface ListReorderOptions {
  /** 每次提交的移动：行的 key 与移动后的位置。 */
  readonly onReorder: (move: {readonly key: ListReorderKey; readonly to: unknown}) => void;
  /** 该 key 的行是否可移动；缺省时每行都可移动。 */
  readonly isReorderable?: (key: ListReorderKey) => boolean;
  readonly handle?: ReorderHandleOptions;
  /**
   * 适配对象的 owner options（internal/reorder 的 `adaptReorderable`）：owner 的
   * `start` 凭它找到这个列表，而移动仍走适配后的这些选项。
   */
  readonly startedBy?: ListReorderOptions;
}

/** 一个已挂载重排会话向 engine 登记的键盘模式入口。 */
export interface ListReorderBinding {
  start(key: ListReorderKey): boolean;
}

/**
 * reorderable 对象携带的机械。官方 React 的 engine 还负责创建会话；Vue 的
 * 会话创建必须留在消费组件的 composable 生命周期里，所以这里携带的是同一本
 * 副本的会话注册表入口。关键是 engine 随对象跨副本旅行：读取它的副本把
 * binding 登进创建者那本 engine 的 registry，`start` 因而查到同一个 registry。
 */
export interface ListReorderEngine {
  /** 把一个已挂载会话登记到 `options`（或其 owner）名下；返回注销函数。 */
  attach(options: ListReorderOptions, binding: ListReorderBinding): () => void;
  /** 在 `options` 最近挂载的集合中为 `key` 开启重排模式。 */
  start(options: ListReorderOptions, key: ListReorderKey): void;
}

/** reorderable 对象承载的内容（reorderable/createReorderable.ts）。 */
export interface ReorderableInternals {
  readonly options: ListReorderOptions;
  readonly [REORDER_ENGINE]: ListReorderEngine;
  /** 从应用自己的 UI 为 `key` 开启重排模式。 */
  start(key: ListReorderKey): void;
}

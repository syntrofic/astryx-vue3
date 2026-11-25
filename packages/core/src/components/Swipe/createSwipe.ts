// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Swipe/createSwipe.ts（112 行）

/**
 * @file createSwipe.ts
 * @input 每侧声明的操作与行为；`SwipeActionsLayer`（面板与手势）；行根样式
 * @output `createSwipe`：生成行作为 `swipe` 接收的 Swipe 值，携带行交给的运行时
 * @position 滑动操作的公共入口。模块带来手势内核、面板，以及哪些行被服务的规则；
 *   不使用滑动操作的调用方不打包它们。
 */

import {devWarn} from '../../composables';
import {SwipeActionsLayer} from './SwipeActionsLayer';
import {
  makeSwipe,
  swipeHostRootClass,
  type CreateSwipeOptions,
  type Swipe,
  type SwipeEntry,
  type SwipeRowFacts,
} from './swipeHost';

/**
 * 内容模型允许交互后代的 role，所以滑动面板的按钮可以放在行内。没有 role 的行
 * 也符合；`option`、`menuitem*` 等不符合。
 */
const SWIPE_ROLES = new Set(['listitem']);

/**
 * 滑动操作是否服务某行：role 允许交互后代（面板按钮是后代）时服务。
 * 禁用的行、嵌套控件放大命中目标的行（委托模式）、根元素本身是链接的行不服务。
 */
function serves({
  role,
  isDisabled,
  isDelegate,
  isLinkRoot,
}: SwipeRowFacts): boolean {
  return (
    !isDisabled &&
    !isDelegate &&
    !isLinkRoot &&
    (role == null || SWIPE_ROLES.has(role))
  );
}

/**
 * 生成一行的滑动操作：每侧横向拖拽揭开的动词，声明为数据，以及滑动做什么。
 * 把结果作为 `swipe` 传给 `Item` / `ListItem`。普通函数、非 hook、纯且廉价：
 * 可在模块作用域、渲染之外、服务端调用；导入或调用都不做 DOM 工作。每个操作的
 * `onActivate` 收到它的 `id` 与行的 `itemKey`，所以一个模块级定义服务所有行。
 * 处理函数需要组件状态的定义放 `useMemo`。swipe 本身不含内置文案：它暴露的
 * 每个名字都是调用方的 `label`。
 *
 * @example
 * ```
 * const mailSwipe = createSwipe({
 *   trailing: [
 *     {id: 'archive', label: 'Archive', onActivate: ({itemKey}) => archive(itemKey)},
 *     {id: 'delete', label: 'Delete', onActivate: ({itemKey}) => remove(itemKey), variant: 'destructive', hasRemoval: true},
 *   ],
 * });
 *
 * <ListItem label="Inbox" itemKey={message.id} :swipe="mailSwipe" />
 * ```
 */
export function createSwipe<const Id extends string>(
  options: CreateSwipeOptions<Id>,
): Swipe<Id> {
  // 类型收窄：SwipeEntry.onActivate 的 id 是 `string`，SwipeAction 的是 `Id`
  // （函数参数逆变）。运行时字段完全相同，官方在 `makeSwipe` 处也按结构相容
  // 传递；这里显式 cast 以表达「SwipeAction 就是带 id 的 SwipeEntry」。
  const leading = Object.freeze([
    ...(options.leading ?? []),
  ]) as ReadonlyArray<SwipeEntry>;
  const trailing = Object.freeze([
    ...(options.trailing ?? []),
  ]) as ReadonlyArray<SwipeEntry>;
  const behavior = options.swipeBehavior ?? 'reveal';
  if (behavior === 'commit' && (leading.length > 1 || trailing.length > 1)) {
    devWarn(
      'createSwipe',
      "`swipeBehavior: 'commit'` fires no entry on a side with two or more " +
        "entries. Give a committing side one entry, or use `swipeBehavior: 'reveal'`.",
    );
  }
  const hasEntries = leading.length > 0 || trailing.length > 0;
  return makeSwipe<Id>({
    behavior,
    leading,
    serves: facts => hasEntries && serves(facts),
    // 行交出它的自述与 key 桥：运行时决定是否服务它，并带来服务它的一切。
    // 每个值都用同一层类型，所以内联调用产生的新值保持手势与打开的行的状态。
    attach: (facts, onBridge) =>
      hasEntries && serves(facts)
        ? {
            rootClass: swipeHostRootClass,
            layer: {
              component: SwipeActionsLayer,
              props: {
                behavior,
                itemKey: facts.itemKey,
                leading,
                onBridge,
                trailing,
              },
            },
          }
        : null,
    trailing,
  });
}

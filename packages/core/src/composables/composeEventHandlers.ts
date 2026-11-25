// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/composeEventHandlers.ts

/**
 * @file composeEventHandlers.ts
 * @output composeEventHandlers
 * @position 组件既要拥有某个交互（点击即选中、键盘驱动方向导航），又要接受
 *   消费者通过 `...rest` 传入的同一事件处理函数时，按顺序组合它们，避免互相
 *   覆盖。
 *
 * 官方语义：按参数顺序调用；任一 handler 调用 `event.preventDefault()` 后，
 * 其余 handler 跳过。顺序即调用顺序：第一个参数先运行。把消费者的 handler
 * 放前面，它就能用 `preventDefault()` 退订组件内建行为；把组件自己的放前面，
 * 则内建行为总是执行。
 *
 * 语义差异（Vue ↔ React）：官方约束 `<E extends SyntheticEvent>`；Vue/DOM 用
 * 原生 `Event`（`defaultPrevented` 语义相同）。Vue 模板里通过 attrs 透传的
 * 原生监听可直接绑定返回的函数。
 */

/**
 * 把多个事件处理函数组合成一个。每个 handler 按参数顺序执行；任一调用
 * `event.preventDefault()` 后，剩余 handler 跳过。
 *
 * @example
 * ```ts
 * // 消费者在前：消费者的 click 可以 preventDefault 阻止选中。
 * el.addEventListener('click', composeEventHandlers(props.onClick, handleSelect));
 *
 * // 组件在前：内建键盘导航总是执行。
 * el.addEventListener('keydown', composeEventHandlers(handleArrowKeys, props.onKeyDown));
 * ```
 */
export function composeEventHandlers<E extends Event>(
  ...handlers: (((event: E) => void) | undefined)[]
): (event: E) => void {
  return (event: E) => {
    for (const handler of handlers) {
      handler?.(event);
      if (event.defaultPrevented) {
        return;
      }
    }
  };
}

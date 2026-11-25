// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useInteractiveRole.ts +
//   src/InteractiveRoleContext/InteractiveRoleContext.ts

/**
 * @file useInteractiveRole.ts
 * @output useInteractiveRole / InteractiveRole /
 *   UseInteractiveRoleOptions / INTERACTIVE_ROLE_CONTEXT /
 *   useInteractiveRoleContext / provideInteractiveRoleContext
 * @position 多态组件（Token、Thumbnail、Item、ClickableCard 等）的
 *   「该渲染成 link / button / inert」判定集中点。新增基于 context 的触发器
 *   只需改这里，所有消费组件自动继承。
 *
 * 官方语义（逐条保留）：
 * - `href` 且未 disabled → `'link'`（最高优先，link 总是导航）。
 * - 提供 `onClick` → `'button'`（优先于 context）。
 * - context 提供的 role 覆盖 → 该 role。
 * - 否则 `'inert'`。
 * - disabled 时忽略 `href`（禁用的 link 是无障碍反模式），于是禁用 + 无 onClick
 *   且无 context → `'inert'`。
 *
 * 语义差异（Vue ↔ React）：
 * - Vue 的 `InteractiveRoleContext` 是同一运行时共享的 InjectionKey。
 *   provider 提供静态值或 Ref。`INTERACTIVE_ROLE_CONTEXT` 是原 Vue 入口的别名。
 * - options 接受 `MaybeRefOrGetter`，返回 `ComputedRef<InteractiveRole>`
 *   （React 每次渲染返回 string）。
 */

import {
  computed,
  inject,
  provide,
  toValue,
  type ComputedRef,
  type MaybeRef,
  type MaybeRefOrGetter,
} from 'vue';
import {InteractiveRoleContext} from './interactiveRoleContext';

export {InteractiveRoleContext, useInteractiveRoleContext} from './interactiveRoleContext';

/**
 * 解析后的交互 role：
 * - `'link'` — 渲染为 `<a>`（通过 LinkComponent）
 * - `'button'` — 渲染为 `<button>`
 * - `'inert'` — 渲染为 `<span>`/`<div>`（非交互）
 */
export type InteractiveRole = 'link' | 'button' | 'inert';

/** InteractiveRole 覆盖的注入 key（官方 InteractiveRoleContext 的 Vue 等价物）。 */
export const INTERACTIVE_ROLE_CONTEXT = InteractiveRoleContext;

/** `useInteractiveRole` 的选项。 */
export interface UseInteractiveRoleOptions {
  /**
   * link 导航 URL。提供时组件渲染为 link，优先级最高。
   */
  href?: MaybeRefOrGetter<string | undefined>;
  /**
   * 点击处理函数。提供时组件渲染为 button，优先于 context 触发器。
   */
  onClick?: MaybeRefOrGetter<((...args: never[]) => unknown) | null | undefined>;
  /**
   * 组件是否禁用。为 true 时 `href` 不参与 role 判定（禁用 link 是无障碍反
   * 模式），role 由其余输入决定：`onClick` → `'button'`，context → 其 role，
   * 否则 `'inert'`。
   * @default false
   */
  isDisabled?: MaybeRefOrGetter<boolean>;
}

/**
 * 为后代提供 role 覆盖（官方 `InteractiveRoleContext` provider 的 Vue 等价物）。
 * Popover → 'button'、DropdownMenu → 'button'，以及任何需要子组件可交互的容器。
 */
export function provideInteractiveRoleContext(
  role: MaybeRef<InteractiveRole | null>,
): void {
  provide(INTERACTIVE_ROLE_CONTEXT, role);
}

/**
 * 判定多态组件的交互 role。
 *
 * @example
 * ```ts
 * const role = useInteractiveRole({href: () => props.href, onClick: handlers.onClick});
 * // role.value === 'link' | 'button' | 'inert'
 * ```
 */
export function useInteractiveRole({
  href,
  onClick,
  isDisabled = false,
}: UseInteractiveRoleOptions): ComputedRef<InteractiveRole> {
  const contextRole = inject(INTERACTIVE_ROLE_CONTEXT, null);
  return computed<InteractiveRole>(() => {
    // 禁用的 href 被跳过，由下面的检查决定 role。
    const linkHref = toValue(href);
    if (linkHref != null && !toValue(isDisabled)) {
      return 'link';
    }
    if (toValue(onClick) != null) {
      return 'button';
    }
    // 3. context 提供的 role 覆盖（如 Popover 提供 'button'）。
    const provided = contextRole == null ? null : toValue(contextRole);
    if (provided != null) {
      return provided;
    }
    return 'inert';
  });
}

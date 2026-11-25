// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/AppShell/AppShell.tsx（接线部分）

/**
 * @file appShellNavProviders.ts
 * @input mode / mobileContent / node（VNode / 文本 / 组件）
 * @output 无 DOM 的 Provider 组件：`AppShellTopNavRegion`（TopNavRenderContext +
 *   TopNavMobileContentContext）、`AppShellSideNavRegion`（SideNavRenderContext）、
 *   `AppShellRenderNode`（ReactNode → Vue 投影，用于 `mobileNav.content`）
 * @position AppShell 私有接线件。
 *
 * 官方 AppShell 直接以 JSX context provider 包裹槽内容：
 * ```
 * <TopNavMobileContentContext value={mobileContentValue}>
 *   <TopNavRenderContext value="mobile-bar">{topNav}</TopNavRenderContext>
 * </TopNavMobileContentContext>
 * <SideNavRenderContext value="drawer-content">{sideNav}</SideNavRenderContext>
 * ```
 * Vue 的 provide/inject 必须由组件实例承载，因此把每个 provider 抽成无 DOM 的
 * 组件：`<slot />` 渲染位置与官方 ReactNode 的 DOM 位置一致（不产生包装元素）。
 *
 * 上下文契约直接 import 自 `../TopNav/topNavContexts` / `../SideNav/sideNavContexts`：
 * 官方同样从 `../TopNav/TopNavRenderContext` / `../SideNav/SideNavRenderContext`
 * 这些内部模块 import（AppShell 是这些上下文的 provide 方）。走公开 index 会引入
 * AppShell ↔ TopNav/SideNav 的模块环（TopNav.vue / MobileNav.vue 都反向 import
 * AppShell 的移动上下文），故沿用官方的直接路径。
 */

import {
  createTextVNode,
  computed,
  defineComponent,
  h,
  isVNode,
  provide,
  type PropType,
  type VNodeChild,
} from 'vue';
import {TopNavMobileContentContext, TopNavRenderContext, TopNavUnreadRegionContext, type TopNavRenderMode} from '../TopNav/topNavContexts';
import {SideNavRenderContext, type SideNavRenderMode} from '../SideNav/sideNavContexts';
import {isRenderableValue} from '../../utils/isRenderable';

/** 把 ReactNode 投影值转成 VNodeChild（文本节点不额外包元素，DOM 与官方一致）。 */
function toRenderable(node: unknown): VNodeChild {
  if (!isRenderableValue(node)) return null;
  if (isVNode(node)) return node;
  if (Array.isArray(node)) return node.map(toRenderable);
  if (typeof node === 'string' || typeof node === 'number' || typeof node === 'bigint') {
    return createTextVNode(String(node));
  }
  if (typeof node === 'function') return h(node as never);
  if (
    typeof node === 'object' &&
    node !== null &&
    ('render' in node || 'setup' in node)
  ) {
    return h(node as never);
  }
  return null;
}

/**
 * 官方 `TopNavRenderContext` + `TopNavMobileContentContext` 的 provide 者。
 *
 * - `mode`：`'default'`（完整顶栏）/ `'mobile-bar'`（移动顶栏）/ `'drawer'`（移动抽屉）；
 * - `mobileContent`：抽屉里的附加内容（AppShell 传 SideNav 内容），官方 ReactNode
 *   通过 context 传值，Vue 用 `RenderNode` 消费同一个 VNode。
 */
export const AppShellTopNavRegion = defineComponent({
  name: 'AstryxAppShellTopNavRegion',
  inheritAttrs: false,
  props: {
    mode: {type: String as PropType<TopNavRenderMode>, default: 'default'},
    unreadRegionClass: String,
  },
  setup(props, {attrs, slots}) {
    provide(
      TopNavRenderContext,
      computed<TopNavRenderMode>(() => props.mode as TopNavRenderMode),
    );
    provide(TopNavUnreadRegionContext, computed(() => props.unreadRegionClass ?? null));
    // `mobileContent` 走 attr（不声明 prop）：值可以是任意 ReactNode 投影，
    // 声明 prop 会让 Vue 推断出受限的运行时类型；attrs 同样参与响应式追踪。
    provide(
      TopNavMobileContentContext,
      computed<VNodeChild | null>(() => {
        // 模板里写 `:mobile-content` 时 attr 键是 kebab-case，写 `:mobileContent`
        // 时是 camelCase；两者都接受（该 attr 不会落到 DOM）。
        const raw = attrs as {'mobile-content'?: VNodeChild; mobileContent?: VNodeChild};
        return raw['mobile-content'] ?? raw.mobileContent ?? null;
      }),
    );
    return () => slots.default?.() ?? null;
  },
});

/**
 * 官方 `SideNavRenderContext` 的 provide 者：
 * `'default'`（桌面内联）/ `'topbar'`（移动顶栏）/ `'drawer'` / `'drawer-content'`。
 *
 * 注：SideNav 已于 2026-11-25 消费该 context（topbar / drawer / drawer-content），
 * AppShell 的 sideNav-only 自动抽屉也走本 provider。
 */
export const AppShellSideNavRegion = defineComponent({
  name: 'AstryxAppShellSideNavRegion',
  inheritAttrs: false,
  props: {
    mode: {type: String as PropType<SideNavRenderMode>, default: 'default'},
  },
  setup(props, {slots}) {
    provide(
      SideNavRenderContext,
      computed<SideNavRenderMode>(() => props.mode as SideNavRenderMode),
    );
    return () => slots.default?.() ?? null;
  },
});

/**
 * `<AppShellRenderNode :node="mobileNav.content" />`：官方 `{mobileNavConfigContent}`
 * 的 Vue 投影（`mobileNav.content` 为 ReactNode → 接受文本 / VNode / 组件）。
 */
export const AppShellRenderNode = defineComponent({
  name: 'AstryxAppShellRenderNode',
  inheritAttrs: false,
  setup(_props, {attrs}) {
    return () => toRenderable((attrs as {node?: unknown}).node);
  },
});

// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layout/{LayoutAreaContext,LayoutContainerContext,
// LayoutDividerContext,LayoutSlotsContext}.ts

/**
 * @file contexts.ts
 * @output Layout 家族的 provide/inject 契约（Area / Slots / Divider / Container）
 * @position 官方四个 layout context 的 Vue 等价物。官方 context 为 layer-scoped
 *   （Layer 边界会把值重置为默认）；Vue 版是普通 InjectionKey，见 TEMP-PENDING。
 *
 * TEMP-PENDING Layer：官方 `createLayerScopedContext` 在 Layer 边界重置。Vue 版
 *   Layer 模块尚未提供等价的 scoped-context 工具，此处用普通 `InjectionKey`
 *   + 显式 provide；AppShell 在根上重新 provide 默认值以模拟官方重置。
 */

import {createLayerScopedContext} from '../Layer/layerScopedContext';
import {computed, defineComponent, inject, provide, type ComputedRef, type InjectionKey} from 'vue';

/** 官方 `LayoutArea`：组件位于 Layout 的哪个槽位。 */
export type LayoutArea = 'header' | 'footer' | 'content' | 'start' | 'end' | null;

/** 官方 `LayoutSlots`：哪些槽位实际有内容。 */
export interface LayoutSlots {
  hasHeader: boolean;
  hasFooter: boolean;
  hasStart: boolean;
  hasEnd: boolean;
}

/** Layout 之外（没有 Layout 祖先）的默认槽位状态。 */
export const DEFAULT_LAYOUT_SLOTS: LayoutSlots = {
  hasHeader: false,
  hasFooter: false,
  hasStart: false,
  hasEnd: false,
};

/** `LayoutDividerContext` 的值：容器控制的默认分隔线可见性。 */
export interface LayoutDividerContextValue {
  defaultHasDividers: boolean;
}

/** 容器名：Layout 位于 Card / Dialog / BottomSheet 内时由其提供。 */
export type LayoutContainer = 'card' | 'dialog' | 'bottom-sheet';

export const LayoutAreaContext: InjectionKey<ComputedRef<LayoutArea>> =
  Symbol('LayoutAreaContext');
export const LayoutSlotsContext = createLayerScopedContext<ComputedRef<LayoutSlots>>(
  'LayoutSlotsContext',
  1,
  computed(() => DEFAULT_LAYOUT_SLOTS),
);
export const LayoutDividerContext = createLayerScopedContext<ComputedRef<LayoutDividerContextValue | null>>(
  'LayoutDividerContext',
  1,
  computed(() => null),
);
export const LayoutContainerContext = createLayerScopedContext<ComputedRef<LayoutContainer | null>>(
  'LayoutContainerContext',
  1,
  computed(() => null),
);

const DEFAULT_SLOTS_REF = computed(() => DEFAULT_LAYOUT_SLOTS);
const DEFAULT_DIVIDER_REF = computed(() => null);
const DEFAULT_CONTAINER_REF = computed(() => null);
const DEFAULT_AREA_REF = computed<LayoutArea>(() => null);

/** 读取当前槽位状态（无 Layout 祖先时返回官方默认值）。 */
export function useLayoutSlots(): ComputedRef<LayoutSlots> {
  return inject(LayoutSlotsContext, DEFAULT_SLOTS_REF);
}

/** 读取分隔线默认值（无 Layout 祖先时为 null）。 */
export function useLayoutDivider(): ComputedRef<LayoutDividerContextValue | null> {
  return inject(LayoutDividerContext, DEFAULT_DIVIDER_REF);
}

/** 读取容器名（无容器时为 null）。 */
export function useLayoutContainer(): ComputedRef<LayoutContainer | null> {
  return inject(LayoutContainerContext, DEFAULT_CONTAINER_REF);
}

/** 读取当前 slot 区域（无 Layout 祖先时为 null）。 */
export function useLayoutArea(): ComputedRef<LayoutArea> {
  return inject(LayoutAreaContext, DEFAULT_AREA_REF);
}

/**
 * 官方 `AreaProvider`：给一个槽位的内容提供 `LayoutAreaContext`，**不产生 DOM**。
 * Vue 的 provide 是组件级的，无法只作用于某个 slot 子树，因此用这个无渲染
 * 包装组件按槽位分别 provide（渲染结果就是 slot 内容）。
 */
export const LayoutAreaProvider = defineComponent({
  name: 'LayoutAreaProvider',
  props: {
    area: {
      type: String as () => Exclude<LayoutArea, null>,
      required: true,
    },
  },
  setup(props, {slots}) {
    provide(
      LayoutAreaContext,
      computed<LayoutArea>(() => props.area),
    );
    return () => slots.default?.() ?? null;
  },
});

/**
 * 无渲染节点渲染器：Vue 中「元素型 slot」用命名插槽，字符串型 ReactNode
 * （parity fixtures 的 props 只能是 JSON）用该组件回退渲染，保持与 React 一致。
 */
export const RenderNode = defineComponent({
  name: 'AstryxRenderNode',
  props: {
    node: {type: null, default: undefined},
  },
  setup(props) {
    return () => props.node as never;
  },
});

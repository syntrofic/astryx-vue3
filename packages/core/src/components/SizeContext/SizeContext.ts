// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/SizeContext/SizeContext.ts（57 行）

/**
 * @file SizeContext.ts
 * @input Vue provide/inject（官方 Layer-scoped React context）
 * @output SizeContext / SizeProvider / useSize / provideSize / ElementSize
 * @position 尺寸级联上下文；被 Button / ButtonGroup / InputGroup / TextInput /
 *   TabList / SegmentedControl / MoreMenu 等消费，容器的默认尺寸沿组件树下传。
 *
 * 官方语义（逐条保留）：
 * - 上下文值是 `ElementSize | null`；`null` = 没有容器提供尺寸，组件用自己的默认值；
 * - 解析顺序：**显式 `size` prop > 最近容器提供的尺寸 > 组件默认值**（官方 `useSize`）；
 * - Provider 自身不产出 DOM（官方 `SizeContext.Provider`）。
 *
 * Vue 形态：
 * - `SizeContext` 是 `InjectionKey<MaybeRef<ElementSize | null>>`（官方是 React Context
 *   对象）；provide 一个 ref 即可让下游随容器尺寸变化重算；
 * - `useSize` 返回 `ComputedRef<T>`（官方同步返回 `T`）；调用处用 `size.value`，
 *   模板里自动解包。与本仓库 `useIconSize` / 迁移前的 `InputGroup.useSize` 形状一致；
 * - `provideSize` 是 Vue 增补（官方只暴露 `SizeProvider` 组件）；
 * - useSize 读取 Layer 作用域上下文，浮层边界把尺寸复位为默认值。
 */

import {
  computed,
  defineComponent,
  inject,
  provide,
  toRef,
  toValue,
  unref,
  type ComputedRef,
  type MaybeRef,
  type MaybeRefOrGetter,
  type PropType,
} from 'vue';
import {createLayerScopedContext} from '../Layer/layerScopedContext';

/**
 * Standard element sizes used across interactive components.
 * 官方同名类型（`SizeContext.ts` 第 24 行）。
 */
export type ElementSize = 'sm' | 'md' | 'lg';

/** 上下文值：最近容器提供的默认尺寸，`null` = 没有容器提供。 */
export type SizeContextValue = ElementSize | null;

/**
 * Context for cascading a default size from container to children.
 *
 * `null` 表示没有容器提供尺寸 —— 组件使用自己的默认值。
 * 用 `Symbol.for` 与官方 `createSharedContext` 的跨副本共享注册表对齐：
 * 同一 realm 内的多份 Core 互相可见（不会各持一个 key）。
 */
export const SizeContext = createLayerScopedContext<MaybeRef<SizeContextValue>>(
  'SizeContext',
  1,
  null,
);

/**
 * Resolve the effective size from an explicit prop, inherited context, or default.
 *
 * 官方 `useSize<T extends string = ElementSize>(sizeProp?: T, defaultSize?: T): T`
 * 的 Vue 形态：参数接受 ref / getter 以保持响应式，返回 `ComputedRef`。
 *
 * @param size - 组件显式 size prop（显式值优先；省略/undefined 时看上下文）
 * @param defaultSize - prop 与上下文都没有时的兜底（官方默认 `'md'`）
 * @returns 解析后的尺寸（`size.value`）
 *
 * @example
 * ```ts
 * const size = useSize(() => props.size, 'md');
 * ```
 */
export function useSize<T extends string = ElementSize>(
  size?: MaybeRefOrGetter<T | undefined>,
  defaultSize: T = 'md' as T,
): ComputedRef<T> {
  const inherited = inject(SizeContext, null);
  return computed<T>(() => {
    const explicit = toValue(size);
    if (explicit != null) return explicit;
    const fromContext = inherited == null ? null : (unref(inherited) as T | null);
    return fromContext ?? defaultSize;
  });
}

/**
 * 向子树提供默认尺寸（官方 `SizeContext.Provider` 的 Vue 形态）。
 *
 * @example
 * ```ts
 * // 在 setup 里：
 * provideSize(size); // size: Ref<ElementSize | null>
 * ```
 */
export function provideSize(size: MaybeRef<SizeContextValue>): void {
  provide(SizeContext, size);
}

/**
 * 官方 `SizeContext.Provider` 的 Vue 等价物（renderless）：
 * 向默认插槽内容提供 `value` 作为后代交互控件的默认尺寸；自身不产出 DOM。
 *
 * @example
 * ```vue
 * <SizeProvider :value="size"><Button label="OK" /></SizeProvider>
 * ```
 */
export const SizeProvider = defineComponent({
  name: 'AstryxSizeProvider',
  props: {
    /** 默认尺寸；`null` = 不提供（后代回退到自己的默认值）。 */
    value: {type: String as PropType<ElementSize | null>, default: null},
  },
  setup(props, {slots}) {
    provideSize(toRef(props, 'value'));
    return () => slots.default?.() ?? null;
  },
});

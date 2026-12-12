// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Item/{ItemDescriptionContext,ItemLabelContext,
//   ItemListRowContext,ItemMarkerColumnsContext,ItemTrailingContext}.tsx

/**
 * @file ItemContext.ts
 * @input 无（只依赖 vue 的 provide/inject）
 * @output Item 的 5 个内部接缝上下文 + provide/use 助手
 * @position Item 与「在 Item 插槽里渲染的控件」之间的内部 seam（官方用
 *   `createSharedContext`）。Item 自己消费 ItemLabelNeeded / ItemMarkerColumns /
 *   ItemListRow / ItemTrailing；并对自己的子树重新 provide 默认值。
 *
 * 这些上下文**不是**公共 API：官方放在 `src/Item/*Context.tsx` 内部模块，只有
 * 同包组件 import。Vue 版组件目录之间禁止互相 import 私有文件（契约 §1），因此
 * 由 `Item/index.ts` 显式导出这些接缝，供 CheckboxList / RadioList / List /
 * 菜单等已移植组件改为复用 Item 时注入（官方同名 seam 的等价物）。
 *
 * Vue 形态：值统一为 `ComputedRef`（官方 context 在每次 render 时读最新值；
 * Vue 用 computed 保持同样的响应性）。`provide*` 接受裸值或 computed/ref。
 *
 * 语义差异（TEMP-PENDING Layer）：官方 `createSharedContext` 是 layer-scoped，
 * Layer 边界会把上下文复位为默认值；Vue 版用普通 `InjectionKey` + 默认值。
 * 由于每个 Item 都会为自己的子树重新 provide，嵌套 Item 的「复位」语义已保留；
 * 只有跨 Layer 边界的复位待 Layer composable 统一后补。
 */

import {
  computed,
  inject,
  isRef,
  provide,
  type ComputedRef,
  type InjectionKey,
} from 'vue';
import type {VNodeChild} from 'vue';

/** provide 可接受的形式：裸值或响应式引用。 */
export type ItemContextValue<T> = T | ComputedRef<T>;

function asComputed<T>(value: ItemContextValue<T>): ComputedRef<T> {
  return isRef(value) ? (value as ComputedRef<T>) : computed(() => value);
}

function defaultComputed<T>(value: T): ComputedRef<T> {
  return computed(() => value);
}

/**
 * 行的描述元素 id。在 Item 插槽里渲染的控件（如 CheckboxListItem 的复选框）
 * 用 `aria-describedby` 指向它。`null` 表示该行没有渲染描述（避免悬挂引用）。
 */
export const ItemDescriptionContext: InjectionKey<
  ComputedRef<string | null>
> = Symbol('ItemDescriptionContext');

export function provideItemDescription(
  value: ItemContextValue<string | null>,
): void {
  provide(ItemDescriptionContext, asComputed(value));
}

export function useItemDescription(): ComputedRef<string | null> {
  return inject(ItemDescriptionContext, defaultComputed<string | null>(null))!;
}

/**
 * 行的标签元素 id：控件用 `aria-labelledby` 以任意形状的标签为控件命名。
 * `null` 表示该行没有标签，或没有控件需要它（见 ItemLabelNeededContext）。
 */
export const ItemLabelContext: InjectionKey<ComputedRef<string | null>> =
  Symbol('ItemLabelContext');

export function provideItemLabel(value: ItemContextValue<string | null>): void {
  provide(ItemLabelContext, asComputed(value));
}

export function useItemLabel(): ComputedRef<string | null> {
  return inject(ItemLabelContext, defaultComputed<string | null>(null))!;
}

/**
 * 行内是否有控件以行的标签命名：只有此时 Item 才给标签元素 id 并发布它。
 * @default false
 */
export const ItemLabelNeededContext: InjectionKey<boolean> = Symbol(
  'ItemLabelNeededContext',
);

export function provideItemLabelNeeded(value: boolean): void {
  provide(ItemLabelNeededContext, value);
}

export function useItemLabelNeeded(): boolean {
  return inject(ItemLabelNeededContext, false);
}

/**
 * ListItem 把它的 Item 标记为「List 行」：粗指针下整行的触摸目标跟随链接。
 * Item 为自己的内容清掉该标记；独立 Item 没有标记。
 * @default false
 */
export const ItemListRowContext: InjectionKey<boolean> =
  Symbol('ItemListRowContext');

export function provideItemListRow(value: boolean): void {
  provide(ItemListRowContext, value);
}

export function useItemListRow(): boolean {
  return inject(ItemListRowContext, false);
}

/**
 * 编号 ListItem 行提供的精确 marker 元素：行需要 marker/content 两格 subgrid。
 * 其它带标记的 Item 保持扁平的 flex 子元素。比较 marker 身份（而非继承布尔），
 * 所以插槽里嵌套的 Item 有不同的 marker，不会继承该格式化请求。
 * @default null
 */
export const ItemMarkerColumnsContext: InjectionKey<ComputedRef<VNodeChild>> =
  Symbol('ItemMarkerColumnsContext');

export function provideItemMarkerColumns(
  value: ItemContextValue<VNodeChild>,
): void {
  provide(ItemMarkerColumnsContext, asComputed(value));
}

export function useItemMarkerColumns(): ComputedRef<VNodeChild> {
  return inject(ItemMarkerColumnsContext, defaultComputed<VNodeChild>(null))!;
}

/**
 * 行组件在 Item 的槽之后追加的一个控件（List 行的重排把手）：没有 endContent
 * 时由 Item 在槽之后原样渲染（不再包一层 end 槽元素）。
 * @default null
 */
export const ItemTrailingContext: InjectionKey<ComputedRef<VNodeChild>> =
  Symbol('ItemTrailingContext');

// Retain the existing injection key and default trailing position. A list
// can also place its control after the marker and before the start slot.
const itemControlEdge: InjectionKey<ComputedRef<'start' | 'end'>> = Symbol('ItemControlEdge');

export function provideItemTrailing(
  value: ItemContextValue<VNodeChild>,
  edge: ItemContextValue<'start' | 'end'> = 'end',
): void {
  provide(ItemTrailingContext, asComputed(value));
  provide(itemControlEdge, asComputed(edge));
}

export function useItemControlEdge(): ComputedRef<'start' | 'end'> {
  return inject(itemControlEdge, defaultComputed<'start' | 'end'>('end'));
}

export function useItemTrailing(): ComputedRef<VNodeChild> {
  return inject(ItemTrailingContext, defaultComputed<VNodeChild>(null))!;
}

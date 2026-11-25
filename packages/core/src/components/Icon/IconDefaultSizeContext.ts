// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Icon/IconDefaultSizeContext.ts（28 行）

/**
 * @file IconDefaultSizeContext.ts
 * @input 组件自有的默认 Icon 尺寸（可选）
 * @output IconDefaultSizeProvider / provideIconDefaultSize / useIconSize
 * @position 内部 Icon 尺寸上下文；被 Icon 与图标槽所有者（Button/IconButton 等）使用
 *
 * 官方用 `createLayerScopedContext<IconSize | null>('IconDefaultSizeContext', 1, null)`
 * Layer 边界将默认尺寸恢复为 null。
 */

import {
  computed,
  defineComponent,
  inject,
  provide,
  toRef,
  unref,
  type ComputedRef,
  type MaybeRef,
  type PropType,
} from 'vue';
import {createLayerScopedContext} from '../Layer/layerScopedContext';
import type {IconSize} from './Icon.types';

/** 默认尺寸上下文的 provide/inject key。 */
export const IconDefaultSizeKey = createLayerScopedContext<MaybeRef<IconSize | null>>(
  'IconDefaultSizeContext',
  1,
  null,
);

/** 向子树提供组件自有的默认 Icon 尺寸。 */
export function provideIconDefaultSize(size: MaybeRef<IconSize | null>): void {
  provide(IconDefaultSizeKey, size);
}

/**
 * 解析 Icon 的实际尺寸：显式 prop → 最近的组件默认尺寸 → `'md'`。
 *
 * 官方 `useIconSize(size)` 同步返回 IconSize；Vue 版返回 computed ref（主题/上下文切换时响应）。
 * 偏差登记：返回值形状不同，调用方式为 `size.value`。
 */
export function useIconSize(size?: MaybeRef<IconSize | undefined>): ComputedRef<IconSize> {
  const contextual = inject(IconDefaultSizeKey, null);
  return computed<IconSize>(() => {
    const explicit = unref(size);
    if (explicit != null) return explicit;
    const inherited = contextual == null ? null : unref(contextual);
    return inherited ?? 'md';
  });
}

/**
 * 官方 `IconDefaultSizeProvider` 的 Vue 等价物（renderless）：
 * 向默认插槽内容提供 `value` 作为后代 Icon 的默认尺寸。
 *
 * @example
 * ```vue
 * <IconDefaultSizeProvider value="sm"><Icon icon="close" /></IconDefaultSizeProvider>
 * ```
 */
export const IconDefaultSizeProvider = defineComponent({
  name: 'AstryxIconDefaultSizeProvider',
  props: {
    value: {type: String as PropType<IconSize | null>, default: null},
  },
  setup(props, {slots}) {
    provideIconDefaultSize(toRef(props, 'value'));
    return () => slots.default?.() ?? null;
  },
});

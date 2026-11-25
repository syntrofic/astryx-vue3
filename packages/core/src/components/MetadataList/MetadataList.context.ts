// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/MetadataList/MetadataListContext.tsx

/**
 * @file MetadataList.context.ts
 * @input MetadataList 的 label 配置与 orientation
 * @output MetadataListContextKey（InjectionKey）+ MetadataListLabelConfig /
 *   MetadataListContextValue 类型 + provide/inject 帮助函数
 * @position MetadataList ↔ MetadataListItem 的层内配置通道（官方
 *   `createLayerScopedContext`；Vue 用 provide/inject 的最小等价物）。
 *
 * 语义：注入值为 `null` 时（不在 MetadataList 内），MetadataListItem 按官方
 * 默认 `labelConfig.position = 'start'` 渲染。官方用 Layer 作用域隔离嵌套
 * MetadataList；Vue 的 provide/inject 天然就近生效，行为一致。
 */

import {createLayerScopedContext} from '../Layer/layerScopedContext';
import {computed, inject, provide, type ComputedRef} from 'vue';

export interface MetadataListLabelConfig {
  position?: 'start' | 'top';
  width?: number | string;
}

export interface MetadataListContextValue {
  labelConfig: MetadataListLabelConfig;
  orientation: 'vertical' | 'horizontal';
}

export const MetadataListContextKey = createLayerScopedContext<ComputedRef<MetadataListContextValue> | null>(
  'MetadataListContext',
  1,
  null,
);

/** MetadataList 侧：注入自身配置（setup 内调用一次）。 */
export function provideMetadataList(
  context: ComputedRef<MetadataListContextValue>,
): void {
  provide(MetadataListContextKey, context);
}

/** MetadataListItem 侧：读取最近一层 MetadataList 配置（无则 null）。 */
export function useMetadataListContext(): ComputedRef<MetadataListContextValue> | null {
  return inject(MetadataListContextKey, null) ?? null;
}

/** 解析官方 `labelConfig`（含按列布局推出的默认 position）。 */
export function resolveLabelConfig(
  label: MetadataListLabelConfig | undefined,
  defaultPosition: 'start' | 'top',
): MetadataListLabelConfig {
  return {
    ...label,
    position: label?.position ?? defaultPosition,
  };
}

/**
 * 组合式入口：官方 `useMemo(() => ({labelConfig, orientation}), …)` 的等价物。
 *
 * horizontal 方向下官方把上下文 labelConfig 强制为 `{position:'top'}`（忽略
 * 调用方 label 配置，见 MetadataList.doc：「Position is ignored in horizontal
 * mode, which always uses { position: 'top' }」）。
 */
export function useResolvedMetadataListContext(options: {
  label: () => MetadataListLabelConfig | undefined;
  defaultPosition: () => 'start' | 'top';
  orientation: () => 'vertical' | 'horizontal';
}): ComputedRef<MetadataListContextValue> {
  return computed<MetadataListContextValue>(() => {
    const orientation = options.orientation();
    return {
      labelConfig:
        orientation === 'horizontal'
          ? {position: 'top'}
          : resolveLabelConfig(options.label(), options.defaultPosition()),
      orientation,
    };
  });
}

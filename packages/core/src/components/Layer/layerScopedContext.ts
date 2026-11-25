// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, provide, type InjectionKey} from 'vue';
import {provideLayerDepth, useLayerDepth} from './layerContext';

type ResetRegistry = WeakMap<typeof provide, Map<symbol, () => void>>;
const registryKey = Symbol.for('astryx.layer-scoped-context-resets.v1');
const realm = globalThis as typeof globalThis & {[registryKey]?: ResetRegistry};
const resetsByVue = realm[registryKey] ??= new WeakMap();
const resets = resetsByVue.get(provide) ?? new Map<symbol, () => void>();
resetsByVue.set(provide, resets);

/** Contexts registered here start from their default inside each layer. */
export function createLayerScopedContext<T>(
  name: string,
  version: number,
  defaultValue: T,
): InjectionKey<T> {
  const key: InjectionKey<T> = Symbol.for(`astryx.context.${name}.v${version}`);
  if (!resets.has(key)) {
    resets.set(key, () => provide(key, defaultValue));
  }
  return key;
}

export const LayerContentBoundary = defineComponent({
  name: 'AstryxLayerContentBoundary',
  setup(_props, {slots}) {
    for (const reset of resets.values()) reset();
    return () => slots.default?.();
  },
});

export const LayerDepthProvider = defineComponent({
  name: 'AstryxLayerDepthProvider',
  inheritAttrs: false,
  setup(_props, {slots}) {
    provideLayerDepth(useLayerDepth());
    return () => slots.default?.();
  },
});

// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Selector/SelectorRowLayoutContext.ts

/**
 * @file SelectorRowLayoutContext.ts
 * @input Vue provide/inject（官方 Layer-scoped context）
 * @output SelectorRowLayout / SelectorRowLayoutKey / useSelectorRowLayout
 * @position Selector 模块内部；SelectorOption 读取它
 *
 * 官方语义：InputGroup 把行高钉死，trigger 的值盒被夹到一行；系统自己绘制的行
 * 通过本 context 把 label+description 折到一行，而不是被裁掉。几何不依赖它——
 * 忽略该 context 的节点同样不会撑高行。
 */

import {createLayerScopedContext} from '../Layer/layerScopedContext';
import {inject, provide, shallowRef, type Ref} from 'vue';

export type SelectorRowLayout = 'stacked' | 'inline';

export const SelectorRowLayoutKey = createLayerScopedContext<Ref<SelectorRowLayout>>(
  'SelectorRowLayoutContext',
  1,
  shallowRef<SelectorRowLayout>('stacked'),
);

/** 提供行布局（供内部调用；官方是 Layer-scoped context）。 */
export function provideSelectorRowLayout(layout: Ref<SelectorRowLayout>): void {
  provide(SelectorRowLayoutKey, layout);
}

/** 宿主强加给行的布局；无宿主时 'stacked'。 */
export function useSelectorRowLayout(): Ref<SelectorRowLayout> {
  return inject(
    SelectorRowLayoutKey,
    // 默认 'stacked'
    {value: 'stacked' as SelectorRowLayout} as Ref<SelectorRowLayout>,
  );
}

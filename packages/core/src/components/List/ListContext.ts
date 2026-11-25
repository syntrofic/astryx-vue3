// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/List/ListContext.tsx

/**
 * @file ListContext.ts
 * @input —
 * @output ListContext（Vue InjectionKey）+ 默认值 + 类型
 * @position List → ListItem 共享 density / hasDividers / edge / listStyle。
 *
 */

import {defineComponent, inject, provide, shallowReactive, type PropType} from 'vue';
import {createLayerScopedContext} from '../Layer/layerScopedContext';
import type {AnimatedLayout, ListDensity, ListEdge, ListStyle} from './List.types';
import type {ListReorder} from './useListReorder';

/** ListItem 绘制 marker 时使用的最小上下文（官方 ListContextValue 的公开子集）。 */
export interface ListContextValue {
  density: ListDensity;
  hasDividers: boolean;
  edge: ListEdge;
  listStyle: ListStyle;
  marker?: ListMarker;
  task?: ListTaskMarker;
  hasMarkerGutter?: boolean;
  isOutsideNumberColumns?: boolean;
  animatedLayout?: AnimatedLayout;
  reorder?: ListReorder;
  staticMark?: ListStaticMark | null;
}

export const ListContext = createLayerScopedContext<ListContextValue | null>(
  'ListContext',
  1,
  null,
);

/** 官方 `use(ListContext)` 的默认值：不在 List 内时为 null。 */
export const LIST_CONTEXT_DEFAULT: ListContextValue | null = null;

export type ListMarker = 'disc' | 'circle' | 'square' | 'decimal' | 'lower-alpha' | 'lower-roman';

export interface ListTaskMarker {
  readonly isChecked: boolean;
  readonly label: string;
}

export interface ListStaticMark {
  readonly isStatic: true;
}

export const ListStaticContext = createLayerScopedContext<ListStaticMark | null>(
  'ListStaticContext', 1, null,
);

export function listStaticMark(): ListStaticMark {
  return {isStatic: true};
}

export const ListMarkerScope = defineComponent({
  name: 'AstryxListMarkerScope',
  props: {
    marker: {type: String as PropType<ListMarker>, required: true},
    task: Object as PropType<ListTaskMarker>,
    hasMarkerGutter: Boolean,
    isOutsideNumberColumns: Boolean,
  },
  setup(props, {slots}) {
    const context = inject(ListContext, null);
    if (context) {
      provide(ListContext, shallowReactive({
        get density() { return context.density; },
        get hasDividers() { return context.hasDividers; },
        get edge() { return context.edge; },
        get listStyle() { return context.listStyle; },
        get animatedLayout() { return context.animatedLayout; },
        get reorder() { return context.reorder; },
        get staticMark() { return context.staticMark; },
        get marker() { return props.marker; },
        get task() { return props.task; },
        get hasMarkerGutter() { return props.hasMarkerGutter; },
        get isOutsideNumberColumns() { return props.isOutsideNumberColumns; },
      }));
    }
    return () => slots.default?.();
  },
});

export const ListEdgeScope = defineComponent({
  name: 'AstryxListEdgeScope',
  props: {edge: {type: String as PropType<ListEdge>, required: true}},
  setup(props, {slots}) {
    const context = inject(ListContext, null);
    if (context) {
      provide(ListContext, new Proxy(context, {
        get(target, key, receiver) {
          return key === 'edge' ? props.edge : Reflect.get(target, key, receiver);
        },
      }));
    }
    return () => slots.default?.();
  },
});

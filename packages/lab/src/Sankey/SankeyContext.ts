// Copyright (c) Meta Platforms, Inc. and affiliates.
import {inject, provide, type ComputedRef, type InjectionKey} from 'vue';
import type {SankeyContext} from './types';

const contextKey: InjectionKey<SankeyContext> = Symbol.for('@syntrofic/lab/sankey-context/v1');

export function provideSankey(context: ComputedRef<SankeyContext>): void {
  provide(contextKey, {
    get nodes() { return context.value.nodes; },
    get links() { return context.value.links; },
    get columns() { return context.value.columns; },
    get width() { return context.value.width; },
    get height() { return context.value.height; },
    get valueScale() { return context.value.valueScale; },
    get maxValue() { return context.value.maxValue; },
    get nodeWidth() { return context.value.nodeWidth; },
    get nodeColor() { return context.value.nodeColor; },
  });
}

export function useSankey(): SankeyContext {
  const context = inject(contextKey);
  if (!context) throw new Error('useSankey must be used within a SankeyChart');
  return context;
}

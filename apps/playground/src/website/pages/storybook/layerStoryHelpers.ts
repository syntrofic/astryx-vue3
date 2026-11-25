// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type CSSProperties, type VNode, type VNodeChild} from 'vue';
import {Button, Text, type UseLayerReturn} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

export const positions = ['above', 'below', 'start', 'end'] as const;
export const alignments = ['start', 'center', 'end'] as const;
export const area: CSSProperties = {display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '200px'};
export function story(name: string, setup: () => () => VNode, options: Partial<Fixture> = {}): Fixture {
  return {name, ...options, view: defineComponent({name: `LayerStory${name}`, setup})};
}
export function message(text: string, type: 'body' | 'supporting' = 'body') {
  return h(Text, {type}, {default: () => text});
}
export function panel(content: VNodeChild, extra: CSSProperties = {}) {
  return h('div', {style: {
    backgroundColor: 'var(--color-background-surface)', borderRadius: '8px', padding: '16px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.15)', ...extra,
  }}, [content]);
}
export function triggerRef(layer: UseLayerReturn) {
  return (value: unknown) => {
    const instance = value as {el?: HTMLElement} | null;
    layer.setTrigger(instance?.el ?? (value as HTMLElement | null));
  };
}
export function anchoredTrigger(layer: UseLayerReturn, label: string, extra: Record<string, unknown> = {}) {
  return h(Button, {label, ref: triggerRef(layer), onClick: layer.toggle, ...extra});
}

// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type VNodeChild} from 'vue';
import {Button, Heading, Layout, LayoutContent, LayoutPanel, Stack, Text} from '@syntrofic/core';
import {ResizeHandle, type ResizableRegion, type ResizeHandleProps} from '@syntrofic/core/Resizable';
import type {Fixture} from './storyCatalog';

export function resizableStory(name: string, setup: (args: Record<string, unknown>) => () => VNodeChild, props?: Record<string, unknown>): Fixture {
  return {
    name, layout: 'padded', props,
    view: defineComponent({
      inheritAttrs: false,
      setup(_props, {attrs}) {
        return setup(attrs);
      },
    }),
  };
}

const shell = {
  width: '100%', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-container)', overflow: 'hidden',
};
export function split(slots: Record<string, () => VNodeChild>, height = 400, dir?: 'ltr' | 'rtl') {
  return h('div', {dir, style: {...shell, height: `${height}px`}}, [
    h(Layout, {height: 'fill'}, slots),
  ]);
}
export const stack = (content: () => VNodeChild, gap = 2) => h(Stack, {gap}, {default: content});
export const heading = (label: string, level: 3 | 4 = 4) => h(Heading, {level}, () => label);
export const text = (label: VNodeChild) => h(Text, null, () => label);
export const sizeReadout = (size: number) => h('span', {
  style: {opacity: 0.6, fontSize: '12px', fontFamily: 'monospace'},
}, `${size}px`);
export const button = (label: string, onClick: () => void) => h(Button, {label, onClick});
export const panel = (props: Record<string, unknown>, slot: () => VNodeChild) =>
  h(LayoutPanel, props, {default: slot});
export const content = (slot: () => VNodeChild, props?: Record<string, unknown>) =>
  h(LayoutContent, props, {default: slot});
export const grip = (resizable: ResizableRegion | ResizableRegion['props'], label: string, props?: ResizeHandleProps) =>
  h(ResizeHandle, {resizable, label, ...props});

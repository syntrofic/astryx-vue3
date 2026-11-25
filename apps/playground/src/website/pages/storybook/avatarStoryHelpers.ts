// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type CSSProperties, type VNode, type VNodeChild} from 'vue';
import {Avatar, AvatarStatusDot, type AvatarProps, type AvatarStatusDotProps} from '@syntrofic/core/Avatar';
import type {Fixture} from './storyCatalog';

export const sizes = ['xsm', 'sm', 'md', 'lg', 'xl'] as const;
export const shapes = ['circle', 'rounded', 'square'] as const;
export const portrait = (index: number) => `https://i.pravatar.cc/150?img=${index}`;
export const users = ['Alice Johnson', 'Bob Smith', 'Charlie Davis', 'Diana Lee', 'Eve Park'];
export const headingStyle = {margin: '0 0 var(--spacing-2)', fontFamily: 'var(--font-family-body)'};
export const rowStyle = {display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)'} as const;
export const columnStyle = {display: 'flex', flexDirection: 'column', gap: 'var(--spacing-6)'} as const;

export function avatar(props: AvatarProps & Record<string, unknown>, status?: () => VNode) {
  return h(Avatar, props, status ? {status} : undefined);
}

export function dot(props: AvatarStatusDotProps, icon?: () => VNode) {
  return h(AvatarStatusDot, props, icon ? {default: icon} : undefined);
}

export function row(children: VNodeChild[], style: CSSProperties = {}) {
  return h('div', {style: {...rowStyle, ...style}}, children);
}

export function column(children: VNodeChild[]) {
  return h('div', {style: columnStyle}, children);
}

export function heading(label: string, tag = 'h4') {
  return h(tag, {style: headingStyle}, label);
}

export function story(
  name: string,
  render: (record: (action: string) => void, attrs: Record<string, unknown>) => VNode,
  options: Partial<Fixture> = {},
): Fixture {
  return {
    name, ...options,
    view: defineComponent({
      name,
      inheritAttrs: false,
      emits: ['action'],
      setup(_props, {attrs, emit}) {
        return () => render(action => emit('action', action), attrs);
      },
    }),
  };
}

export function exampleLink(record: (action: string) => void, href: string) {
  return {
    href,
    onClick: (event: MouseEvent) => {
      event.preventDefault();
      record(href);
    },
    onAuxclick: (event: MouseEvent) => event.preventDefault(),
  };
}

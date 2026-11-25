// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type VNode, type VNodeChild} from 'vue';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import type {Fixture} from './storyCatalog';

export const variants = ['default', 'muted', 'blue', 'cyan', 'gray', 'green', 'orange', 'pink', 'purple', 'red', 'teal', 'yellow'] as const;
export const elevations = ['none', 'low', 'med', 'high'] as const;
export const noop = () => {};
export type RecordAction = (value: unknown) => void;

export function story(name: string, setup: (record: RecordAction, attrs: Record<string, unknown>) => () => VNode, options: Partial<Fixture> = {}): Fixture {
  return {
    name, ...options,
    view: defineComponent({
      name, inheritAttrs: false, emits: ['action'],
      setup(_props, {attrs, emit}) { return setup(value => emit('action', 'Card action', value), attrs); },
    }),
  };
}

export function horizontal(children: () => VNodeChild[], wrap = false) {
  return h(HStack, {gap: 3, wrap: wrap ? 'wrap' : undefined}, {default: children});
}

export function bold(label: string) {
  return h(Text, {type: 'body', weight: 'bold'}, {default: () => label});
}

export function details(title: string, description: string, extra?: VNode) {
  return h(VStack, {gap: extra ? 2 : 1}, {default: () => [
    bold(title),
    h(Text, {type: 'supporting', color: 'secondary'}, {default: () => description}),
    extra,
  ]});
}

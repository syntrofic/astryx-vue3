// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type VNode, type VNodeChild} from 'vue';
import {Button, type ButtonProps} from '@syntrofic/core/Button';
import {Tooltip, type TooltipProps} from '@syntrofic/core/Tooltip';
import type {Fixture} from './storyCatalog';

export function button(label: string, props: Partial<ButtonProps> & Record<string, unknown> = {}, child = label) {
  return h(Button, {...props, label}, {default: () => child});
}

export function tooltip(props: TooltipProps, trigger: () => VNodeChild) {
  return h(Tooltip, props, {default: trigger});
}

export function padded(children: VNodeChild[], padding = 100) {
  return h('div', {style: {padding: `${padding}px`}}, children);
}

export function tooltipStory(name: string, setup: () => () => VNode, options: Partial<Fixture> = {}): Fixture {
  return {name, view: defineComponent({name, setup}), ...options};
}

// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type VNodeChild} from 'vue';
import {ToggleButtonGroup, type ToggleButtonGroupMultipleProps, type ToggleButtonGroupSingleProps} from '@syntrofic/core/ToggleButton';
import type {Fixture} from './storyCatalog';

export type ToggleChange = boolean | string | string[] | null;
type Action = (label: string, value: ToggleChange) => void;

export function toggleStory(
  name: string, setup: (action: Action) => () => VNodeChild,
  meta: Pick<Fixture, 'title' | 'layout' | 'play'> = {},
): Fixture {
  return {
    name, ...meta,
    view: defineComponent({
      name: `ToggleButtonStory${name}`,
      emits: {action: (_label: string, _value: ToggleChange) => true},
      setup(_props, {emit}) {
        return setup((label, value) => emit('action', label, value));
      },
    }),
  };
}

export function singleGroup(
  options: Omit<ToggleButtonGroupSingleProps, 'onChange' | 'value'>, initial: string | null,
  action: Action, children: () => VNodeChild,
) {
  const value = ref(initial);
  return () => h(ToggleButtonGroup, {...options, value: value.value, onChange: (next: string | string[] | null) => {
    if (Array.isArray(next)) return;
    value.value = next;
    action(options.label, next);
  }}, {default: children});
}

export function multipleGroup(
  options: Omit<ToggleButtonGroupMultipleProps, 'onChange' | 'value' | 'type'>, initial: string[],
  action: Action, children: () => VNodeChild,
) {
  const value = ref(initial);
  return () => h(ToggleButtonGroup, {...options, type: 'multiple', value: value.value, onChange: (next: string | string[] | null) => {
    if (!Array.isArray(next)) return;
    value.value = next;
    action(options.label, next);
  }}, {default: children});
}

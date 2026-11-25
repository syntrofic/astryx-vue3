// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type VNodeChild} from 'vue';
import type {Fixture} from './storyCatalog';

export function fieldStory(name: string, setup: (args: Record<string, unknown>) => () => VNodeChild, props?: Record<string, unknown>): Fixture {
  return {
    name, props,
    view: defineComponent({
      inheritAttrs: false,
      setup(_props, {attrs}) {
        return setup(attrs);
      },
    }),
  };
}

export function fieldRadioGroup(id: string, labelId: string, name = id) {
  return h('div', {id, role: 'radiogroup', 'aria-labelledby': labelId}, [
    h('label', [h('input', {type: 'radio', name, checked: true}), ' Private']),
    ' ',
    h('label', [h('input', {type: 'radio', name}), ' Public']),
  ]);
}

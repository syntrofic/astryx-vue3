// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref} from 'vue';
import {ComplexSelector, Selector} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

const SelectorTrigger: Fixture = {
  name: 'SelectorTrigger', title: 'Selector trigger', props: {isDisabled: false},
  view: defineComponent({
    props: {isDisabled: Boolean},
    setup(props) {
      const value = ref('Apple');
      return () => h(Selector, {
        label: 'Fruit', options: ['Apple', 'Banana'], value: value.value,
        onChange: (next: string) => {value.value = next;}, isDisabled: props.isDisabled,
      });
    },
  }),
};
const ComplexSelectorTrigger: Fixture = {
  name: 'ComplexSelectorTrigger', title: 'ComplexSelector trigger', props: {isDisabled: false},
  view: defineComponent({
    props: {isDisabled: Boolean},
    setup: props => () => h(ComplexSelector, {
      label: 'View options', value: 'Comfortable', onChange: () => {}, isDisabled: props.isDisabled,
    }, {default: () => h('button', {type: 'button'}, 'Apply')}),
  }),
};

export default [SelectorTrigger, ComplexSelectorTrigger];

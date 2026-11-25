// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Lab/SelectableCardGroup in Astryx Storybook v0.7.17 (MIT).
import {defineComponent, h, ref, type VNode} from 'vue';
import {Text, VStack} from '@syntrofic/core';
import {SelectableCardGroup, SelectableCardGroupItem, type SelectableCardGroupProps} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

const plans = [
  {id: 'basic', name: 'Basic', price: '$9/mo'},
  {id: 'pro', name: 'Pro', price: '$29/mo'},
  {id: 'team', name: 'Team', price: '$99/mo'},
];

function planGroup(props: SelectableCardGroupProps, prefix = '') {
  return h(SelectableCardGroup, props, {
    default: () => plans.map(plan => h(SelectableCardGroupItem, {
      key: plan.id,
      value: plan.id,
      label: prefix + plan.name,
      ...(props.orientation === 'vertical' ? {maxWidth: 320} : {width: 160}),
    }, {
      default: () => h(VStack, {gap: 1}, {default: () => [
        h(Text, {type: 'body', weight: 'bold'}, {default: () => plan.name}),
        h(Text, {type: 'supporting', color: 'secondary'}, {default: () => plan.price}),
      ]}),
    })),
  });
}

function story(name: string, setup: () => () => VNode, title?: string): Fixture {
  return {name, title, view: defineComponent({name: `SelectableCardGroup${name}`, setup})};
}

const stories: readonly Fixture[] = [
  story('SingleChoice', () => {
    const plan = ref<string | null>('basic');
    return () => planGroup({label: 'Plan', description: 'Billed monthly', value: plan.value, onChange: (value: string) => {plan.value = value;}});
  }, 'Single choice (radio group)'),
  story('MultipleChoice', () => {
    const addOns = ref<string[]>(['pro']);
    return () => planGroup({label: 'Add-ons', selectionMode: 'multiple', value: addOns.value, onChange: (value: string[]) => {addOns.value = value;}});
  }, 'Multiple choice (checkboxes)'),
  story('Vertical', () => {
    const plan = ref<string | null>(null);
    return () => planGroup({label: 'Plan', orientation: 'vertical', value: plan.value, onChange: (value: string) => {plan.value = value;}});
  }),
  story('Disabled', () => () => planGroup({label: 'Plan', value: 'pro', isDisabled: true, onChange: () => {}})),
  story('TwoFormsSharedName', () => {
    const first = ref<string | null>('pro');
    const second = ref<string | null>('team');
    return () => h(VStack, {gap: 4}, {default: () => [
      h('form', {'aria-label': 'First subscription'}, [planGroup({
        label: 'First plan', htmlName: 'plan', value: first.value, onChange: (value: string) => {first.value = value;},
      }, 'First ')]),
      h('form', {'aria-label': 'Second subscription'}, [planGroup({
        label: 'Second plan', htmlName: 'plan', value: second.value, onChange: (value: string) => {second.value = value;},
      }, 'Second ')]),
    ]});
  }, 'Two forms, one htmlName'),
];

export default stories;

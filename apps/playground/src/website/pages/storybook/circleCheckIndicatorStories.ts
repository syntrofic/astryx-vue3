// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Lab/CircleCheckIndicator in Astryx Storybook v0.7.17 (MIT).
import {defineComponent, h, ref, type VNode} from 'vue';
import {CheckboxInput, CheckboxList, CheckboxListItem, HStack, Text, Theme, VStack, defineTheme, useTheme} from '@syntrofic/core';
import {CircleCheckIndicator, type CircleCheckIndicatorProps} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

const circleTheme = defineTheme({
  name: 'circle-check-indicator-demo',
  indicators: {checkbox: CircleCheckIndicator},
});

const marks: readonly CircleCheckIndicatorProps[] = [
  {state: 'unchecked'},
  {state: 'checked'},
  {state: 'indeterminate'},
  {state: 'unchecked', isDisabled: true},
  {state: 'checked', isDisabled: true},
];

function story(name: string, setup: () => () => VNode): Fixture {
  return {name, view: defineComponent({name: `CircleCheckIndicator${name}`, setup})};
}

function mappedStory(name: string, setup: () => () => VNode): Fixture {
  return story(name, () => {
    const current = useTheme();
    const render = setup();
    return () => h(Theme, {theme: circleTheme, mode: current.mode}, {default: render});
  });
}

const stories: readonly Fixture[] = [
  {
    name: 'Default',
    props: {state: 'checked', size: 'md', isDisabled: false},
    argOptions: {state: ['unchecked', 'checked', 'indeterminate'], size: ['sm', 'md']},
    fullscreenArgs: ['isDisabled'],
    view: CircleCheckIndicator,
  },
  story('States', () => () => h(VStack, {gap: 3}, {
    default: () => (['md', 'sm'] as const).map(size => h(HStack, {key: size, gap: 4, vAlign: 'center'}, {
      default: () => [
        h(Text, {type: 'supporting', color: 'secondary'}, {default: () => size}),
        ...marks.map((mark, index) => h(CircleCheckIndicator, {key: index, size, ...mark})),
      ],
    })),
  })),
  mappedStory('MappedCheckboxList', () => {
    const value = ref<string[]>(['beach']);
    return () => h(CheckboxList, {label: 'Photos to share', value: value.value, 'onUpdate:value': (next: string[]) => {value.value = next;}}, {
      default: () => [
        h(CheckboxListItem, {label: 'Beach', value: 'beach'}),
        h(CheckboxListItem, {label: 'Mountains', value: 'mountains'}),
        h(CheckboxListItem, {label: 'City at night', value: 'city'}),
        h(CheckboxListItem, {label: 'Forest trail', value: 'forest'}),
      ],
    });
  }),
  mappedStory('MappedCheckboxInput', () => {
    const value = ref(false);
    return () => h(VStack, {gap: 3}, {default: () => [
      h(CheckboxInput, {label: 'Include location', value: value.value, onChange: (next: boolean) => {value.value = next;}}),
      h(CheckboxInput, {label: 'Partly selected', value: 'indeterminate'}),
      h(CheckboxInput, {label: 'Disabled', value: true, isDisabled: true}),
    ]});
  }),
];

export default stories;

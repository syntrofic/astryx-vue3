// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref} from 'vue';
import {Slider, type SliderComponentProps, type SliderValue} from '@syntrofic/core/Slider';
import {overlayStory} from './overlayStoryHelpers';
import type {Fixture} from './storyCatalog';

function bindingStory(
  name: string,
  props: SliderComponentProps & {value: SliderValue},
  direction: 'ltr' | 'rtl' = 'ltr',
) {
  return overlayStory(name, action => {
    const value = ref(props.value);
    return () => h('div', {dir: direction, style: {padding: '24px', width: '320px'}}, [
      h(Slider, {min: 0, max: 100, step: 1, orientation: 'horizontal', ...props, value: value.value,
        onChange: next => { value.value = next; action('Change', next); }}),
    ]);
  });
}

const percent = (value: number) => `${value} percent`;
const volume = {label: 'Volume', value: 40};
const range: SliderComponentProps & {value: [number, number]} = {
  label: 'Price', value: [20, 80], minStepsBetweenThumbs: 0,
};

const fixtures: readonly Fixture[] = [
  bindingStory('Horizontal', volume),
  bindingStory('Vertical', {label: 'Temperature', value: 40, orientation: 'vertical'}),
  bindingStory('HorizontalRtl', volume, 'rtl'),
  bindingStory('Formatted', {label: 'Brightness', value: 40, formatValue: percent}),
  bindingStory('DisabledWithMessage', {...volume, isDisabled: true,
    disabledMessage: 'Volume is locked while sharing your screen'}),
  bindingStory('StepThree', {label: 'Zoom', value: 48, step: 3}),
  bindingStory('Range', range),
  bindingStory('RangeSeparation', {...range, value: [20, 60], minStepsBetweenThumbs: 10}),
  bindingStory('RangeCoincident', {...range, value: [50, 50]}),
  bindingStory('RangeRtl', range, 'rtl'),
  bindingStory('RangeVertical', {...range, label: 'Temperature', orientation: 'vertical'}),
  bindingStory('RangeFormatted', {...range, label: 'Discount', formatValue: percent}),
];

export default fixtures;

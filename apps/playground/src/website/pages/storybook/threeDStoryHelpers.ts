// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type VNode, type VNodeChild} from 'vue';
import {ThreeDChart, type ThreeDChartProps} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

export function threeDStory(name: string, setup: () => () => VNode): Fixture {
  return {name, view: defineComponent({name: `ThreeDStory${name}`, setup})};
}

export function threeDChart(data: ThreeDChartProps['data'], marks: () => VNodeChild, options: Partial<ThreeDChartProps> = {}) {
  return h(ThreeDChart, {data, xKey: 'x', yKey: 'y', zKey: 'z', ...options}, {default: marks});
}

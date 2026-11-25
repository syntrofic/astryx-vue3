// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type VNodeChild} from 'vue';
import {ChartAxis, compactNumber, currency} from '@syntrofic/charts';
import {useLocale} from '@syntrofic/core/i18n';
import type {Fixture} from './storyCatalog';

export function axes() {
  return [h(ChartAxis, {position: 'bottom'}), h(ChartAxis, {position: 'left'})];
}

export const CompactAxes = defineComponent({
  name: 'ChartStoryCompactAxes',
  setup() {
    const locale = useLocale();
    return () => [
      h(ChartAxis, {position: 'bottom'}),
      h(ChartAxis, {position: 'left', tickFormat: (value) => compactNumber(value, locale.value)}),
    ];
  },
});

export const CurrencyAxes = defineComponent({
  name: 'ChartStoryCurrencyAxes',
  setup() {
    const locale = useLocale();
    return () => [
      h(ChartAxis, {position: 'bottom'}),
      h(ChartAxis, {position: 'left', tickFormat: currency('$', locale.value)}),
    ];
  },
});

export function chartFixture(name: string, render: () => VNodeChild, title?: string): Fixture {
  return {name, title, view: defineComponent({name: `ChartStory${name}`, setup: () => render})};
}

// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, defineComponent, h, ref, useTemplateRef, watchPostEffect} from 'vue';
import {Button, Card, Stack} from '@syntrofic/core';
import {Heading, Text} from '@syntrofic/core/Text';
import {defineTheme, Theme, useTheme} from '@syntrofic/core/theme';
import {VegaChart, type AnySpec, type CompileOptions, type VegaChartProps} from '@syntrofic/vega';
import {measureCssLength} from './chartThemingUtils';
import {waitForStoryElement} from './storyInteractions';
import {story} from './tableSatelliteStoryHelpers';

const vegaTheme = defineTheme({
  name: 'chart-theming-vega',
  tokens: {
    '--color-data-categorical-blue': ['#005A4E', '#72E1C1'],
    '--color-data-categorical-orange': ['#7A2E00', '#FFB280'],
  },
});
const values = [
  {quarter: 'Q1', series: 'Revenue', value: 128}, {quarter: 'Q1', series: 'Costs', value: 82},
  {quarter: 'Q2', series: 'Revenue', value: 156}, {quarter: 'Q2', series: 'Costs', value: 94},
  {quarter: 'Q3', series: 'Revenue', value: 143}, {quarter: 'Q3', series: 'Costs', value: 101},
  {quarter: 'Q4', series: 'Revenue', value: 184}, {quarter: 'Q4', series: 'Costs', value: 112},
];
const renderOptions = {renderer: 'canvas'} as const;
const data = {table: values};
type VegaView = Parameters<NonNullable<VegaChartProps['onReady']>>[0];

const VegaThemeExample = defineComponent({
  setup() {
    const {token} = useTheme();
    const wrapper = useTemplateRef<HTMLDivElement>('wrapper');
    const radius = ref<number>();
    const generation = ref(0);
    let latestView: VegaView | undefined;
    const onReady = (view: VegaView) => {
      if (latestView === view) return;
      latestView = view;
      generation.value++;
    };
    watchPostEffect(() => {
      if (wrapper.value) radius.value = measureCssLength(token('--radius-element'), wrapper.value.ownerDocument);
    });
    const config = computed<NonNullable<CompileOptions['config']>>(() => ({
      background: token('--color-background-card'),
      axis: {
        domainColor: token('--color-border-emphasized'), gridColor: token('--color-border'),
        labelColor: token('--color-text-secondary'), labelFont: token('--font-family-body'),
        titleColor: token('--color-text-primary'), titleFont: token('--font-family-heading'),
      },
      legend: {
        labelColor: token('--color-text-secondary'), labelFont: token('--font-family-body'),
        titleColor: token('--color-text-primary'), titleFont: token('--font-family-heading'),
      },
      range: {category: [
        token('--color-data-categorical-blue'), token('--color-data-categorical-orange'),
        token('--color-data-categorical-purple'), token('--color-data-categorical-green'),
      ]},
      title: {color: token('--color-text-primary'), font: token('--font-family-heading')},
      view: {stroke: null},
    }));
    const spec = computed<AnySpec>(() => ({
      $schema: 'https://vega.github.io/schema/vega-lite/v6.json',
      data: {name: 'table'},
      description: 'Quarterly revenue and costs: Q1 128 and 82, Q2 156 and 94, Q3 143 and 101, Q4 184 and 112.',
      title: 'Quarterly performance',
      mark: {type: 'bar', cornerRadiusTopLeft: radius.value, cornerRadiusTopRight: radius.value},
      encoding: {
        x: {axis: {title: 'Quarter'}, field: 'quarter', type: 'ordinal'},
        y: {axis: {title: 'Value'}, field: 'value', type: 'quantitative'},
        color: {field: 'series', legend: {title: 'Series'}, type: 'nominal'},
        tooltip: [
          {field: 'quarter', type: 'ordinal'}, {field: 'series', type: 'nominal'}, {field: 'value', type: 'quantitative'},
        ],
      },
    }));
    return () => h(Stack, {direction: 'vertical', gap: 3}, {default: () => [
      h('div', {
        ref: 'wrapper', style: {borderRadius: 'var(--radius-container)', overflow: 'hidden'},
        'data-category-color': token('--color-data-categorical-blue'),
        'data-config': JSON.stringify(config.value),
        'data-radius': radius.value, 'data-view-generation': generation.value,
      }, radius.value == null ? [] : [h(VegaChart, {
        spec: spec.value, compileOptions: {config: config.value}, viewOptions: renderOptions, data, onReady,
      })]),
      h(Text, {type: 'supporting', color: 'secondary'}, {default: () =>
        `View generation: ${generation.value}. Changing concrete config rebuilds the Vega View, so products must restore any zoom, hover, or signal state they own.`,
      }),
    ]});
  },
});

export default [
  story('SerializedCanvasConfig', () => {
    const mode = ref<'light' | 'dark'>('light');
    return () => h(Theme, {theme: vegaTheme, mode: mode.value}, {default: () =>
      h(Card, null, {default: () => h(Stack, {direction: 'vertical', gap: 4}, {default: () => [
        h(Stack, {direction: 'vertical', gap: 1}, {default: () => [
          h(Heading, {level: 3}, {default: () => 'Quarterly revenue'}),
          h(Text, {type: 'supporting', color: 'secondary'}, {
            default: () => 'Vega receives concrete, serializable colors and theme typography.',
          }),
        ]}),
        h(Button, {
          label: 'Switch to ' + (mode.value === 'light' ? 'dark' : 'light') + ' mode',
          onClick: () => { mode.value = mode.value === 'light' ? 'dark' : 'light'; },
        }),
        h(VegaThemeExample),
      ]})}),
    });
  }, {
    play: async (root, signal) => {
      const wrapper = await waitForStoryElement(root, signal, () => root.querySelector<HTMLElement>('[data-view-generation]'));
      const readConfig = () => JSON.parse(wrapper.dataset.config ?? '{}') as {
        axis?: {domainColor?: string; gridColor?: string; titleFont?: string};
        range?: {category?: string[]};
      };
      const original = await waitForStoryElement(root, signal, () => {
        const config = readConfig();
        const count = Number(wrapper.dataset.viewGeneration);
        const canvas = wrapper.querySelector('canvas');
        return count > 0 && canvas && wrapper.dataset.categoryColor === '#005A4E' &&
          Number(wrapper.dataset.radius) > 5 && !wrapper.dataset.config?.includes('var(') &&
          config.axis?.domainColor && config.axis.gridColor && config.axis.titleFont &&
          config.range?.category?.slice(0, 2).join(',') === '#005A4E,#7A2E00' ? {count, canvas} : null;
      });
      const button = root.querySelector('button');
      if (!button?.textContent?.includes('Switch to dark mode')) throw new Error('The chart mode button is missing');
      button.click();
      await waitForStoryElement(root, signal, () => {
        const canvas = wrapper.querySelector('canvas');
        return canvas && canvas !== original.canvas && wrapper.dataset.categoryColor === '#72E1C1' &&
          readConfig().range?.category?.slice(0, 2).join(',') === '#72E1C1,#FFB280' &&
          Number(wrapper.dataset.viewGeneration) > original.count ? canvas : null;
      });
    },
  }),
];

// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref, useTemplateRef, watchPostEffect} from 'vue';
import {Button, Card, Stack} from '@syntrofic/core';
import {Heading, Text} from '@syntrofic/core/Text';
import {defineTheme, Theme, useTheme} from '@syntrofic/core/theme';
import {measureCssLength} from './chartThemingUtils';
import {story} from './tableSatelliteStoryHelpers';
import {waitForStoryElement} from './storyInteractions';

const canvasTheme = defineTheme({
  name: 'chart-theming-canvas',
  tokens: {'--color-data-categorical-blue': ['#005A4E', '#72E1C1']},
});
let instanceCount = 0;

const CanvasChart = defineComponent({
  setup() {
    const {token} = useTheme();
    const canvas = useTemplateRef<HTMLCanvasElement>('canvas');
    const instance = ++instanceCount;
    let draws = 0;
    watchPostEffect(() => {
      const surface = canvas.value;
      const context = surface?.getContext('2d');
      if (!surface || !context) return;
      const color = token('--color-data-categorical-blue');
      const family = token('--font-family-body');
      const radius = measureCssLength(token('--radius-element'), surface.ownerDocument);
      context.clearRect(0, 0, surface.width, surface.height);
      context.fillStyle = color;
      context.beginPath();
      context.roundRect(64, 64, 96, 112, [radius, radius, 0, 0]);
      context.roundRect(240, 24, 96, 152, [radius, radius, 0, 0]);
      context.fill();
      context.fillStyle = token('--color-text-secondary');
      context.font = token('--text-supporting-size') + ' ' + family;
      context.fillText('Q1', 96, 204);
      context.fillText('Q2', 272, 204);
      Object.assign(surface.dataset, {color, fontFamily: family, radius: String(radius), drawCount: String(++draws)});
    });
    return () => [
      h('canvas', {
        ref: 'canvas', width: 480, height: 240, role: 'img',
        'aria-label': 'Q1 is 112 units. Q2 is 152 units.', 'data-instance': instance,
        style: {display: 'block', height: 'auto', maxWidth: '100%', width: '480px'},
      }),
      h(Text, null, {default: () => 'Q1: 112 units · Q2: 152 units'}),
    ];
  },
});

function pixel(canvas: HTMLCanvasElement) {
  return canvas.getContext('2d')?.getImageData(80, 80, 1, 1).data.join(',');
}

export default [
  story('RuntimeThemeSwitch', () => {
    const mode = ref<'light' | 'dark'>('light');
    return () => h(Theme, {theme: canvasTheme, mode: mode.value}, {default: () =>
      h(Card, null, {default: () => h(Stack, {direction: 'vertical', gap: 4}, {default: () => [
        h(Stack, {direction: 'vertical', gap: 1}, {default: () => [
          h(Heading, {level: 3}, {default: () => 'Quarterly comparison'}),
          h(Text, {type: 'supporting', color: 'secondary'}, {
            default: () => 'Canvas uses a concrete color and redraws without replacing its drawing surface.',
          }),
        ]}),
        h(Button, {
          label: 'Switch to ' + (mode.value === 'light' ? 'dark' : 'light') + ' mode',
          onClick: () => { mode.value = mode.value === 'light' ? 'dark' : 'light'; },
        }),
        h(CanvasChart),
      ]})}),
    });
  }, {
    play: async (root, signal) => {
      const chart = await waitForStoryElement(root, signal, () => root.querySelector('canvas'));
      const {instance} = chart.dataset;
      const initial = await waitForStoryElement(root, signal, () => {
        const count = Number(chart.dataset.drawCount);
        return chart.dataset.color === '#005A4E' && chart.dataset.fontFamily && Number(chart.dataset.radius) > 5 &&
          count > 0 && pixel(chart) === '0,90,78,255' ? count : null;
      });
      const button = root.querySelector('button');
      if (!root.textContent?.includes('Q1: 112 units · Q2: 152 units') || !button?.textContent?.includes('Switch to dark mode')) {
        throw new Error('Quarterly comparison controls are missing');
      }
      button.click();
      await waitForStoryElement(root, signal, () =>
        root.querySelector('canvas') === chart && chart.dataset.instance === instance &&
        chart.dataset.color === '#72E1C1' && Number(chart.dataset.drawCount) > initial &&
        pixel(chart) === '114,225,193,255' ? chart : null,
      );
    },
  }),
];

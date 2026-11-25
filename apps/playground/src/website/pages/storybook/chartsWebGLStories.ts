// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, onMounted, ref, shallowRef, watch} from 'vue';
import {Button, HStack, VStack} from '@syntrofic/core';
import {
  Chart, ChartAxis, ChartGrid, dotGL, dotGLInteractive, heatmapGL, streamGL, type StreamGLHandle,
} from '@syntrofic/charts';
import {createStreamSamples, heatmapData, scatterData} from './chartsStoryData';
import {axes, chartFixture} from './chartsMarkStorySupport';
import type {Fixture} from './storyCatalog';

const Scatter = chartFixture('Scatter', () => h(Chart, {
  data: scatterData,
  xKey: 'x',
  title: 'WebGL scatter — static (dotGL)',
  series: [dotGL('y', {color: '#3b82f6', size: 5})],
  grid: h(ChartGrid, {horizontal: true, vertical: true}),
  axes: axes(),
  height: 400,
}), 'Scatter — static (high-performance)');

const InteractiveScatter = chartFixture('InteractiveScatter', () => h(Chart, {
  data: scatterData,
  xKey: 'x',
  title: 'WebGL scatter — interactive hover (dotGLInteractive)',
  series: [dotGLInteractive('y', {
    color: '#6b1efd',
    size: 6,
    renderTooltip: (datum) => h('span', `x: ${Math.round(Number(datum.x))}, y: ${Math.round(Number(datum.y))}`),
  })],
  grid: h(ChartGrid, {horizontal: true, vertical: true}),
  axes: axes(),
  height: 400,
}), 'Interactive scatter — hover + tooltip');

const Heatmap = chartFixture('Heatmap', () => h(Chart, {
  data: heatmapData,
  xKey: 'hour',
  title: 'Traffic heatmap',
  series: [heatmapGL({
    xKey: 'hour', yKey: 'day', valueKey: 'traffic', colorRange: ['#eff6ff', '#1e40af'],
  })],
  axes: [h(ChartAxis, {position: 'bottom'}), h(ChartAxis, {position: 'left', showAxisLine: true})],
  height: 280,
}));

const WINDOW = 60;
const INTERVAL_MS = 200;
const BUFFER_SIZE = 500;
const noData: Record<string, unknown>[] = [];

function createStream() {
  const next = createStreamSamples();
  return {next, samples: Array.from({length: WINDOW}, next)};
}

const Streaming: Fixture = {
  name: 'Streaming',
  view: defineComponent({
    name: 'ChartsWebGLStreaming',
    setup() {
      let feed = createStream();
      const handle = shallowRef<StreamGLHandle | null>(null);
      const count = ref(WINDOW);
      const paused = ref(false);
      const series = [streamGL({handleRef: handle, color: '#3b82f6', bufferSize: BUFFER_SIZE})];

      function replay() {
        const current = handle.value;
        if (!current) return;
        current.clear();
        for (const {x, y} of feed.samples) current.push(x, y);
      }
      function push() {
        const sample = feed.next();
        feed.samples.push(sample);
        if (feed.samples.length > BUFFER_SIZE) feed.samples.shift();
        handle.value?.push(sample.x, sample.y);
        count.value += 1;
      }
      function reset() {
        feed = createStream();
        replay();
        count.value = WINDOW;
      }

      watch(handle, replay, {flush: 'sync'});
      onMounted(() => {
        watch(paused, (isPaused, _, onCleanup) => {
          if (isPaused) return;
          const timer = window.setInterval(push, INTERVAL_MS);
          onCleanup(() => window.clearInterval(timer));
        }, {immediate: true});
      });

      return () => {
        const end = Math.max(WINDOW, count.value);
        return h(VStack, {gap: 2}, {default: () => [
          h(HStack, {gap: 2}, {default: () => [
            h(Button, {label: paused.value ? 'Resume' : 'Pause', onClick: () => { paused.value = !paused.value; }}),
            h(Button, {label: 'Step', isDisabled: !paused.value, onClick: push}),
            h(Button, {label: 'Reset', onClick: reset}),
          ]}),
          h(Chart, {
            data: noData,
            xKey: 'x',
            title: 'Live stream (streamGL)',
            xDomain: [end - WINDOW, end],
            yDomain: [0, 100],
            series,
            grid: h(ChartGrid),
            axes: axes(),
            height: 300,
          }),
        ]});
      };
    },
  }),
};

export default [Scatter, InteractiveScatter, Heatmap, Streaming] satisfies readonly Fixture[];

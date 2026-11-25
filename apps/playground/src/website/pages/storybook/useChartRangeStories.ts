// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, onMounted, watch} from 'vue';
import {Chart, ChartAxis, ChartGrid, ChartStreamGL, useChartColors, useChartRange, type UseChartRangeOptions} from '@syntrofic/lab';
import {streamHandle, streamStory, text} from './chartStreamStoryHelpers';
import type {Fixture} from './storyCatalog';

const FRAME_MS = 33;
const CAPTURE_OVERRUN = 60;
const noData: Record<string, unknown>[] = [];

type Sample = readonly [x: number, y: number];
type SampleFactory = () => () => Sample;
function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

const createKnownRangeSamples: SampleFactory = () => {
  const random = createRandom(0x4b1d);
  let t = 0;
  return () => {
    t += 1;
    return [t, Math.sin(t * 0.04) * 30 + 50 + (random() - 0.5) * 10];
  };
};

const createUnknownRangeSamples: SampleFactory = () => {
  let t = 0;
  return () => {
    t += 1;
    const amplitude = 10 + t * 0.05;
    return [t, Math.sin(t * 0.03) * amplitude + 50];
  };
};

const createZeroCenteredSamples: SampleFactory = () => {
  const random = createRandom(0x7e10);
  let t = 0;
  let quake = 0;
  return () => {
    t += 1;
    if (random() < 0.003) {
      quake = 30 + random() * 50;
    }
    quake *= 0.97;
    const tremor = (random() - 0.5) * 2;
    const displacement =
      quake > 0.5 ? Math.sin(t * 0.5) * quake * (0.5 + random() * 0.5) : 0;
    return [t, tremor + displacement];
  };
};

interface RangeStory {
  name: string;
  heading: string;
  description: string;
  createSamples: SampleFactory;
  options: UseChartRangeOptions;
  palette: {count: number; index: number};
  height: number;
  lineWidth: number;
  opacity?: number;
  animationFrame?: boolean;
}

function makeStory(config: RangeStory): Fixture {
  return streamStory(config.name, config.heading, () => {
    const colors = useChartColors();
    const color = () => colors.categorical(config.palette.count)[config.palette.index]!;
    const handle = streamHandle();
    const range = useChartRange(config.options);

    onMounted(() => {
      watch([color, handle], ([, stream], _, onCleanup) => {
        if (!stream) return;
        range.reset();
        stream.clear();
        const generate = config.createSamples();
        function emit() {
          const sample = generate();
          range.push(...sample, handle);
          return sample;
        }

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          let last: Sample = [0, 0];
          for (let index = 0; index < config.options.xWindow + CAPTURE_OVERRUN; index++) last = emit();
          const timer = window.setTimeout(() => stream.push(...last), 0);
          onCleanup(() => window.clearTimeout(timer));
        } else if (config.animationFrame) {
          let frame: number;
          function tick() {
            emit();
            frame = window.requestAnimationFrame(tick);
          }
          frame = window.requestAnimationFrame(tick);
          onCleanup(() => window.cancelAnimationFrame(frame));
        } else {
          const timer = window.setInterval(emit, FRAME_MS);
          onCleanup(() => window.clearInterval(timer));
        }
      }, {immediate: true, flush: 'post'});
    });

    return () => {
      const {xDomain, yDomain} = range;
      const bounds = config.options.yDomain ? '' : ` Currently: [${yDomain.map(value => value.toFixed(1)).join(', ')}]`;
      return [
        text(config.description + bounds, 'supporting'),
        h(Chart, {
          data: noData, xKey: 't', yKeys: [], xDomain, yDomain,
          yBaseline: config.options.yCenter ? 'zero' : undefined, height: config.height,
        }, {default: () => [
          h(ChartGrid, {horizontal: true}),
          h(ChartAxis, {position: 'bottom'}),
          h(ChartAxis, {position: 'left'}),
          h(ChartStreamGL, {
            handleRef: handle, color: color(), bufferSize: config.options.xWindow,
            lineWidth: config.lineWidth, opacity: config.opacity,
          }),
        ]}),
      ];
    };
  });
}

const KnownRange = makeStory({
  name: 'KnownRange',
  heading: 'Known Range (0-100%)',
  description: 'yDomain fixed at [0, 100]. useChartRange manages xDomain sliding window.',
  options: {xWindow: 300, yDomain: [0, 100]},
  createSamples: createKnownRangeSamples,
  palette: {count: 1, index: 0},
  lineWidth: 1.5,
  height: 200,
});
const UnknownRange = makeStory({
  name: 'UnknownRange',
  heading: 'Unknown Range (auto-tracks)',
  description: 'No fixed yDomain. Range auto-expands as data reveals amplitude.',
  options: {xWindow: 300, yPadding: 0.1},
  createSamples: createUnknownRangeSamples,
  palette: {count: 2, index: 1},
  lineWidth: 1.5,
  height: 200,
});
const ZeroCentered = makeStory({
  name: 'ZeroCentered',
  heading: 'Zero-Centered (seismograph)',
  description: 'yCenter=true keeps 0 at center. Range auto-expands on quake bursts.',
  options: {xWindow: 600, yCenter: true, yPadding: 0.05},
  createSamples: createZeroCenteredSamples,
  palette: {count: 5, index: 3},
  lineWidth: 1,
  opacity: 0.9,
  height: 220,
  animationFrame: true,
});

export default [KnownRange, UnknownRange, ZeroCentered] satisfies readonly Fixture[];

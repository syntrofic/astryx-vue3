// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Lab/ChartStreamGL in Astryx Storybook v0.7.17 (MIT).
import {h, ref} from 'vue';
import {HStack, VStack} from '@syntrofic/core';
import {useChartColors} from '@syntrofic/lab';
import {
  chart, everyFrame, everyInterval, sensorValues, stream, streamHandle, streamStory, text, trailingWindow,
  type Domain,
} from './chartStreamStoryHelpers';
import type {Fixture} from './storyCatalog';

const stockRange: Domain = [130, 170];
const seismicRange: Domain = [-80, 80];

const stock = streamStory('StockPrice', 'Simulated Stock Ticker', () => {
  const colors = useChartColors();
  const handle = streamHandle();
  const price = ref(150);
  const xDomain = ref<Domain>([0, 400]);
  let time = 0;
  everyInterval(50, () => {
    time += 1;
    const mu = 0.0001;
    const sigma = 0.008;
    const z = (Math.random() + Math.random() + Math.random() - 1.5) * 2;
    price.value *= Math.exp(mu - (sigma * sigma) / 2 + sigma * z);
    handle.value?.push(time, price.value);
    xDomain.value = trailingWindow(time, 400);
  });
  return () => [
    h(HStack, {gap: 3, vAlign: 'center'}, {default: () => [text('ACME Corp', 'label'), text(`$${price.value.toFixed(2)}`, 'body')]}),
    chart(xDomain.value, 220, () => [stream(handle, colors.categorical(1)[0]!, 400)], stockRange, 'data'),
  ];
});

interface Metric {
  label: string;
  base: number;
  amplitude: number;
  frequency: number;
  noise: number;
  spikeProbability: number;
  spikeSize: number;
}
const metrics: readonly Metric[] = [
  {label: 'CPU Usage (%)', base: 35, amplitude: 15, frequency: 0.04, noise: 8, spikeProbability: 0.01, spikeSize: 40},
  {label: 'Memory Usage (%)', base: 62, amplitude: 5, frequency: 0.008, noise: 2, spikeProbability: 0.005, spikeSize: 15},
  {label: 'Network I/O (Mbps)', base: 20, amplitude: 12, frequency: 0.06, noise: 10, spikeProbability: 0.02, spikeSize: 30},
];
const dashboard = streamStory('ServerDashboard', 'Server Metrics Dashboard', () => {
  const colors = useChartColors();
  const feeds = metrics.map(metric => {
    const handle = streamHandle();
    const domain = ref<Domain>([0, 300]);
    let time = 0;
    everyInterval(33, () => {
      time += 1;
      let value = metric.base
        + Math.sin(time * metric.frequency) * metric.amplitude
        + Math.sin(time * metric.frequency * 2.7) * metric.amplitude * 0.3
        + (Math.random() - 0.5) * metric.noise;
      if (Math.random() < metric.spikeProbability) value += metric.spikeSize * (0.5 + Math.random() * 0.5);
      handle.value?.push(time, Math.max(0, Math.min(100, value)));
      domain.value = trailingWindow(time, 300);
    });
    return {handle, domain, label: metric.label};
  });
  return () => feeds.map(({label, domain, handle}, index) => h(VStack, {key: label, gap: 1}, {default: () => [
    text(label, 'label'),
    chart(domain.value, 150, () => [stream(handle, colors.categorical(3)[index]!, 300)]),
  ]}));
});

const seismograph = streamStory('SeismographDemo', 'Seismograph', () => {
  const colors = useChartColors();
  const handle = streamHandle();
  const xDomain = ref<Domain>([0, 600]);
  let time = 0;
  let quake = 0;
  everyFrame(() => {
    time += 1;
    if (Math.random() < 0.003) quake = 30 + Math.random() * 50;
    quake *= 0.97;
    const microTremor = (Math.random() - 0.5) * 2;
    const quakeSignal = quake > 0.5 ? Math.sin(time * 0.5) * quake * (0.5 + Math.random() * 0.5) : 0;
    handle.value?.push(time, microTremor + quakeSignal);
    xDomain.value = trailingWindow(time, 600);
  });
  return () => [
    text('yBaseline="zero" anchors 0 to center. Both axes from chart context.', 'supporting'),
    chart(xDomain.value, 220, () => [stream(handle, colors.categorical(5)[3]!, 600, 1, 0.9)], seismicRange, 'zero'),
  ];
});

const multi = streamStory('MultiSensorOverlay', 'Multi-Sensor Overlay', () => {
  const colors = useChartColors();
  const handles = [streamHandle(), streamHandle(), streamHandle()] as const;
  const xDomain = ref<Domain>([0, 400]);
  let time = 0;
  everyInterval(33, () => {
    time += 1;
    sensorValues(time).forEach((value, index) => handles[index]?.value?.push(time, value));
    if (time > 400) xDomain.value = trailingWindow(time, 400);
  });
  return () => [
    text('Three streams sharing one chart, same xDomain, same yDomain=[0, 100].', 'supporting'),
    chart(xDomain.value, 280, () => handles.map((handle, index) => stream(handle, colors.categorical(3)[index]!, 400, 1.5, 0.8))),
  ];
});

const stories: readonly Fixture[] = [stock, dashboard, seismograph, multi];
export default stories;

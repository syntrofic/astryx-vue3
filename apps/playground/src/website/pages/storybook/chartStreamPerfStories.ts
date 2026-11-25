// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Lab/ChartStreamPerf in Astryx Storybook v0.7.17 (MIT).
import {h, onMounted, ref} from 'vue';
import {HStack} from '@syntrofic/core';
import {useChartColors} from '@syntrofic/lab';
import {
  chart, everyFrame, sensorValues, stream, streamHandle, streamStory, text, trailingWindow, type Domain,
} from './chartStreamStoryHelpers';
import type {Fixture} from './storyCatalog';

const windowSizeFor = (stress: boolean) => stress ? 400 : 300;

function performanceStory(name: string, title: string, options: {throttled?: boolean; stress?: boolean} = {}) {
  return streamStory(name, title, () => {
    const {throttled = false, stress = false} = options;
    const colors = useChartColors();
    const handles = Array.from({length: stress ? 3 : 1}, streamHandle);
    const windowSize = windowSizeFor(stress);
    const domain = ref<Domain>([0, windowSize]);
    const fps = ref(0);
    const frameMs = ref(0);
    const samples: number[] = [];
    let time = 0;
    let lastFrame = 0;
    let lastDomain = 0;

    onMounted(() => {lastFrame = performance.now();});
    everyFrame(now => {
      samples.push(now - lastFrame);
      lastFrame = now;
      if (samples.length > 60) samples.shift();
      if (time % 30 === 0 && samples.length) {
        const average = samples.reduce((sum, duration) => sum + duration, 0) / samples.length;
        fps.value = Math.round(1000 / average);
        if (!stress) frameMs.value = Math.round(average * 100) / 100;
      }

      time += 1;
      const values = stress ? sensorValues(time) : [Math.sin(time * 0.05) * 40 + 50 + (Math.random() - 0.5) * 10];
      values.forEach((value, index) => handles[index]?.value?.push(time, value));
      if (!throttled || now - lastDomain > 500) {
        domain.value = trailingWindow(time, windowSize);
        lastDomain = now;
      }
    });

    return () => [
      stress ? text(`FPS: ${fps.value}`, 'label')
        : h(HStack, {gap: 6}, {default: () => [
          text(`FPS: ${fps.value}`, 'label'),
          text(`Frame: ${frameMs.value}ms`, 'label'),
          text(throttled
            ? 'xDomain updates every 500ms; WebGL draws every frame'
            : 'xDomain updates via reactive state on every requestAnimationFrame', 'supporting'),
        ]}),
      chart(domain.value, stress ? 300 : 250, () => handles.map((handle, index) =>
        stream(handle, colors.categorical(handles.length)[index]!, windowSize, 1.5, stress ? 0.8 : undefined),
      )),
    ];
  });
}
const stories: readonly Fixture[] = [
  performanceStory('XDomainUpdateCost', 'Performance: xDomain on every frame'),
  performanceStory('ThrottledXDomain', 'Performance: throttled xDomain (500ms)', {throttled: true}),
  performanceStory('StressTest', 'Stress: 3 streams + axes + grid @ 60fps', {stress: true}),
];
export default stories;

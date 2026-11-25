// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, onBeforeUnmount, onMounted, shallowRef, type VNode} from 'vue';
import {Heading, Text, VStack} from '@syntrofic/core';
import {Chart, ChartAxis, ChartGrid, ChartStreamGL, type ChartStreamGLHandle} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

export type Domain = [number, number];
export function streamHandle() {
  return shallowRef<ChartStreamGLHandle | null>(null);
}
export type StreamHandle = ReturnType<typeof streamHandle>;

export function streamStory(name: string, title: string, setup: () => () => VNode[]): Fixture {
  return {name, view: defineComponent({
    name,
    setup() {
      const render = setup();
      return () => h(VStack, {gap: 4}, {default: () => [
        h(Heading, {level: 3}, {default: () => title}),
        ...render(),
      ]});
    },
  })};
}

export function text(value: string, type: 'body' | 'label' | 'supporting') {
  return h(Text, {type, color: type === 'supporting' ? 'secondary' : undefined}, {default: () => value});
}
const unitDomain: Domain = [0, 100];
export function chart(xDomain: Domain, height: number, streams: () => VNode[], yDomain = unitDomain, yBaseline?: 'zero' | 'data') {
  const data = [{t: 0, v: yDomain[0]}, {t: 1, v: yDomain[1]}];
  return h(Chart, {data, xKey: 't', yKeys: ['v'], xDomain, yDomain, yBaseline, height}, {default: () => [
    h(ChartGrid, {horizontal: true}),
    h(ChartAxis, {position: 'bottom'}),
    h(ChartAxis, {position: 'left'}),
    ...streams(),
  ]});
}
export function stream(handle: StreamHandle, color: string, bufferSize: number, lineWidth = 1.5, opacity?: number) {
  return h(ChartStreamGL, {handleRef: handle, color, bufferSize, lineWidth, opacity});
}

export function everyInterval(ms: number, tick: () => void) {
  let timer: ReturnType<typeof setInterval> | undefined;
  onMounted(() => {timer = setInterval(tick, ms);});
  onBeforeUnmount(() => clearInterval(timer));
}
export function everyFrame(tick: (now: number) => void) {
  let frame = 0;
  let stopped = false;
  function run() {
    if (stopped) return;
    tick(performance.now());
    frame = requestAnimationFrame(run);
  }
  onMounted(() => {frame = requestAnimationFrame(run);});
  onBeforeUnmount(() => {
    stopped = true;
    cancelAnimationFrame(frame);
  });
}
export function trailingWindow(time: number, length: number): Domain {
  return [Math.max(0, time - length), time];
}
export function sensorValues(t: number) {
  const shared = Math.sin(t * 0.02) * 20;
  return [
    50 + shared + Math.sin(t * 0.07) * 10 + (Math.random() - 0.5) * 4,
    50 + shared * 0.6 + Math.cos(t * 0.05) * 15 + (Math.random() - 0.5) * 6,
    50 + shared * 0.3 + Math.sin(t * 0.11) * 8 + (Math.random() - 0.5) * 3,
  ] as const;
}

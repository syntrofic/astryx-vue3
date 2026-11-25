// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, h, onBeforeUnmount, ref} from 'vue';
import {Button, Text, VStack, useStreamingText, type StreamingTextSpeed} from '@syntrofic/core';
import {story} from './tableSatelliteStoryHelpers';

const sample = 'Here is how you fetch a user in TypeScript:\n\nconst response = await fetch("/api/users/" + id);\nconst user = await response.json();\n\nKey points:\n- Always check response.ok before parsing\n- Use AbortController for cancellation\n- Consider a useUser hook for React apps\n\nThis approach gives you type-safe API calls with proper error handling.';
const speeds = ['natural', 'fast', 'instant'] as const;

function streamingStory(name: string, speed: StreamingTextSpeed, chunkSize = 20, chunkIntervalMs = 50, title?: string) {
  const defaults = {text: sample, speed, chunkSize, chunkIntervalMs};
  return story(name, attrs => {
    const args = computed(() => ({...defaults, ...attrs}));
    const target = ref('');
    const streaming = ref(false);
    const display = useStreamingText(target, streaming, () => ({speed: args.value.speed}));
    let interval: ReturnType<typeof setInterval> | undefined;
    let finish: ReturnType<typeof setTimeout> | undefined;
    function clearTimers() {
      clearInterval(interval);
      clearTimeout(finish);
    }
    onBeforeUnmount(clearTimers);
    function start() {
      clearTimers();
      const {text, chunkSize, chunkIntervalMs} = args.value;
      let index = 0;
      target.value = '';
      streaming.value = true;
      interval = setInterval(() => {
        index = Math.min(index + Math.max(1, chunkSize), text.length);
        target.value = text.slice(0, index);
        if (index === text.length) {
          clearInterval(interval);
          finish = setTimeout(() => { streaming.value = false; }, 200);
        }
      }, Math.max(1, chunkIntervalMs));
    }
    return () => h(VStack, {gap: 4}, {default: () => [
      h('div', {style: {display: 'flex', gap: '8px', alignItems: 'center'}}, [
        h(Button, {label: streaming.value ? 'Streaming...' : 'Start', onClick: start,
          variant: streaming.value ? 'secondary' : 'primary', isDisabled: streaming.value}),
        h(Text, {type: 'supporting'}, {default: () =>
          `speed: ${args.value.speed} · chunk: ${args.value.chunkSize} chars every ${args.value.chunkIntervalMs}ms`}),
      ]),
      h('div', {style: {padding: '16px', borderRadius: '8px', minHeight: '80px', whiteSpace: 'pre-wrap',
        background: 'var(--color-background-muted)', fontFamily: 'var(--font-family-body)'}},
      [h(Text, {type: 'body'}, {default: () => display.value || '\u00a0'})]),
      h(Text, {type: 'supporting'}, {default: () =>
        `${display.value.length} / ${target.value.length} chars displayed` + (streaming.value ? ' · streaming' : target.value.length ? ' · done' : '')}),
    ]});
  }, {
    props: defaults, title, argOptions: {speed: speeds},
    fullscreenArgs: ['text', 'chunkSize', 'chunkIntervalMs'],
  });
}

export default [
  streamingStory('Natural', 'natural'),
  streamingStory('Fast', 'fast'),
  streamingStory('Instant', 'instant'),
  streamingStory('BurstyChunks', 'natural', 80, 200, 'Bursty chunks (large backlog)'),
  streamingStory('SlowTrickle', 'natural', 1, 100, 'Slow trickle'),
];

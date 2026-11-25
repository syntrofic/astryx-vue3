// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h} from 'vue';
import {Stack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {Timer, type TimerFormat} from '@syntrofic/core/Timer';
import type {Fixture} from './storyCatalog';

const checkTick: Fixture['play'] = (canvas, signal) => {
  const timer = canvas.querySelector('time');
  const view = canvas.ownerDocument.defaultView;
  if (!timer || !view) throw new Error('Timer story is missing its time element');
  if (signal.aborted || timer.textContent !== '0s') return;

  return new Promise<void>((resolve, reject) => {
    function finish(error?: Error) {
      observer.disconnect();
      view!.clearTimeout(timeout);
      signal.removeEventListener('abort', abort);
      if (error) reject(error);
      else resolve();
    }
    function abort() {
      finish();
    }
    const observer = new view.MutationObserver(() => {
      if (timer.textContent !== '0s') finish();
    });
    const timeout = view.setTimeout(() => finish(new Error('Timer display did not advance')), 2500);
    observer.observe(timer, {childList: true, subtree: true, characterData: true});
    signal.addEventListener('abort', abort, {once: true});
  });
};

const Formats = defineComponent({
  setup() {
    const startTime = Date.now() - 3_753_000;
    function row(label: string, format?: TimerFormat) {
      return h(Stack, {direction: 'horizontal', gap: 2, vAlign: 'center'}, {default: () => [
        h(Text, {type: 'supporting', color: 'secondary'}, {default: () => label}),
        h(Timer, {startTime, format, type: 'body', color: 'primary'}),
      ]});
    }
    return () => h(Stack, {direction: 'vertical', gap: 3}, {
      default: () => [row('Elapsed'), row('Clock', 'clock')],
    });
  },
});

const WaitingMessage = defineComponent({
  setup: () => () => h(Text, {type: 'body', color: 'primary'}, {default: () => [
    'Processing for ', h(Timer, {type: 'inherit', color: 'inherit'}),
  ]}),
});

const EarlierStart = defineComponent({
  setup() {
    const startTime = Date.now() - 65_000;
    return () => h(Timer, {startTime});
  },
});

const Typography = defineComponent({
  setup() {
    const startTime = Date.now() - 128_000;
    return () => h(Timer, {startTime, type: 'body', size: 'lg', color: 'primary', weight: 'semibold'});
  },
});

const fixtures: readonly Fixture[] = [
  {
    name: 'Default', view: Timer, play: checkTick,
    props: {startTime: undefined, format: 'elapsed'},
    argOptions: {format: ['elapsed', 'clock']},
    fullscreenArgs: ['startTime'],
  },
  {name: 'Formats', view: Formats},
  {name: 'WaitingMessage', view: WaitingMessage},
  {name: 'EarlierStart', view: EarlierStart},
  {name: 'Typography', view: Typography},
];

export default fixtures;

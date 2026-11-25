// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref} from 'vue';
import {Wheel} from '@syntrofic/core/DateInput';
// The pinned proof mounts the private touch column directly so a fine primary
// pointer still exercises native trackpad deltas through the touch physics.
import PickerWheel from '../../../../../../packages/core/src/components/DateInput/PickerWheel.vue';
import type {Fixture} from './storyCatalog';

const optionsFor = (values: number[]) =>
  values.map((value) => ({
    value,
    label: String(value).padStart(2, '0'),
  }));
const minutes = optionsFor(Array.from({length: 60}, (_, minute) => minute));
const quarters = optionsFor([0, 15, 30, 45]);

function example(
  name: string,
  Column: typeof Wheel | typeof PickerWheel,
  options = minutes,
  initial = 0,
  isLooping = false,
): Fixture {
  return {
    name,
    layout: 'centered',
    view: defineComponent({
      setup() {
        const minute = ref(initial);
        return () =>
          h(
            'div',
            {style: {display: 'grid', gap: '16px', inlineSize: '160px'}},
            [
              h('input', {
                'aria-label': 'Committed minute',
                readonly: true,
                style: {color: 'inherit', backgroundColor: 'transparent'},
                value: String(minute.value).padStart(2, '0'),
              }),
              h(Column, {
                label: 'Minute',
                options,
                value: minute.value,
                isLooping,
                onChange: (value: number | string) => {
                  minute.value = Number(value);
                },
              }),
            ],
          );
      },
    }),
  };
}

const stories: readonly Fixture[] = [
  example('Minutes', Wheel),
  example('TouchMinutes', PickerWheel),
  example('LoopingMinutes', PickerWheel, minutes, 55, true),
  example('LoopingQuarters', PickerWheel, quarters, 45, true),
];
export default stories;

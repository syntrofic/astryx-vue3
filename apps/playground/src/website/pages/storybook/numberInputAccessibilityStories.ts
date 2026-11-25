// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref} from 'vue';
import {NumberInput} from '@syntrofic/core/NumberInput';
import type {Fixture} from './storyCatalog';

type NumberInputProps = InstanceType<typeof NumberInput>['$props'];

function binding(name: string, id: string, props: Partial<NumberInputProps> = {}, fixed = false): Fixture {
  return {
    name,
    title: `NumberInput — ${id}`,
    view: defineComponent({
      name: `NumberInputA11y${name}`,
      emits: {action: (_label: string, _value: number | null) => true},
      setup(_props, {emit}) {
        const value = ref<number | null>(props.value === undefined ? 5 : props.value);
        return () => h(NumberInput, {
          label: 'Quantity', ...props, 'data-a11y-spinbutton-subject': '', value: value.value,
          onChange: (next: number | null) => {
            if (!fixed) {
              value.value = next;
              emit('action', 'Value changed', next);
            }
          },
        });
      },
    }),
  };
}

const stories: readonly Fixture[] = [
  binding('DefaultValue', 'default-value'),
  binding('BoundedValue', 'bounded-value', {min: 1, max: 9}),
  binding('FormattedValue', 'formatted-value', {formatValue: value => `${value} GB`}),
  binding('EmptyValue', 'empty-value', {value: null}, true),
  binding('Invalid', 'invalid', {value: 5, status: {type: 'error', message: 'Quantity is invalid'}}, true),
  binding('Disabled', 'disabled', {isDisabled: true}),
  binding('DisabledWithMessage', 'disabled-with-message', {isDisabled: true, disabledMessage: 'Quantity is fixed by policy'}),
  binding('ReadOnly', 'read-only', {isReadOnly: true}),
  binding('ArrowStepping', 'arrow-stepping'),
];

export default stories;

// Copyright (c) Meta Platforms, Inc. and affiliates.

import {
  Calendar,
  type CalendarRangeProps,
  type CalendarSingleProps,
  type DateRange,
  type ISODateString,
} from '@syntrofic/core/Calendar';
import {defineComponent, h, shallowRef, type VNodeChild} from 'vue';
import type {Fixture} from './storyCatalog';

export type Selection = ISODateString | DateRange | null;
type SelectionAction = (label: string, value: Selection) => void;
export type CalendarOptions =
  | Omit<CalendarSingleProps, 'value' | 'onChange'>
  | Omit<CalendarRangeProps, 'value' | 'onChange'>;

export function calendarSelection(initial: Selection, action: SelectionAction, label = 'Selection changed') {
  const value = shallowRef(initial);
  const onChange = (next: ISODateString | DateRange) => {
    value.value = next;
    action(label, next);
  };
  const render = (options: CalendarOptions = {}) => {
    const selection = value.value;
    if (options.mode === 'range') {
      return h(Calendar, {
        ...options,
        value: typeof selection === 'object' ? selection : null,
        onChange,
      });
    }
    return h(Calendar, {
      ...options,
      value: typeof selection === 'string' ? selection : null,
      onChange,
    });
  };
  return {value, render};
}

export function calendarStory(
  name: string,
  setup: (action: SelectionAction) => () => VNodeChild,
  title?: string,
): Fixture {
  return {
    name,
    ...(title ? {title} : {}),
    view: defineComponent({
      name: `CalendarStory${name}`,
      emits: {action: (_label: string, _value: Selection) => true},
      setup(_props, {emit}) {
        return setup((label, value) => emit('action', label, value));
      },
    }),
  };
}

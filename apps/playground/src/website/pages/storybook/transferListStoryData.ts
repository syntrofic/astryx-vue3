// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, shallowRef, type Component, type CSSProperties} from 'vue';
import {createReorderable} from '@syntrofic/core';
import type {TransferListOption} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';
export const BASIC_OPTIONS: ReadonlyArray<TransferListOption<string>> = [
  {
    value: 'name',
    label: 'Name',
    description: 'Primary display name for the record',
  },
  {
    value: 'owner',
    label: 'Owner',
    description: 'Person responsible for the record',
  },
  {value: 'status', label: 'Status', description: 'Current workflow state'},
  {value: 'priority', label: 'Priority', description: 'Relative urgency'},
  {value: 'team', label: 'Team', description: 'Owning team'},
  {
    value: 'updated',
    label: 'Last updated',
    description: 'Most recent change time',
  },
  {value: 'created', label: 'Created', description: 'Original creation time'},
];
export const LOCKED_OPTIONS: ReadonlyArray<TransferListOption<string>> = [
  {
    value: 'name',
    label: 'Name',
    description: 'Required identity field',
    group: 'Identity',
    isTransferDisabled: true,
    disabledMessage: 'Name is required and fixed in position.',
  },
  {
    value: 'owner',
    label: 'Owner',
    description: 'Person responsible for the work',
    group: 'Identity',
    isTransferDisabled: true,
    disabledMessage: 'Owner must remain visible but can be reordered.',
  },
  {value: 'team', label: 'Team', description: 'Owning team', group: 'Identity'},
  {
    value: 'status',
    label: 'Status',
    description: 'Current workflow state',
    group: 'Planning',
  },
  {
    value: 'priority',
    label: 'Priority',
    description: 'Relative urgency',
    group: 'Planning',
  },
  {
    value: 'updated',
    label: 'Last updated',
    description: 'Most recent change time',
    group: 'Activity',
  },
];
export const LARGE_POOL_OPTIONS: ReadonlyArray<TransferListOption<string>> =
  Array.from({length: 200}, (_, index) => {
    const number = index + 1;
    return {
      value: `field-${number}`,
      label: `Field ${String(number).padStart(3, '0')}`,
      description: `Configurable field ${number}`,
      group: `Group ${Math.floor(index / 40) + 1}`,
    };
  });

export const GROUPED_OPTIONS = [...LOCKED_OPTIONS.slice(0, -1), {
  value: 'due', label: 'Due date', description: 'Planned completion date', group: 'Planning',
}, LOCKED_OPTIONS[LOCKED_OPTIONS.length - 1]!, {
  value: 'created', label: 'Created', description: 'Original creation time', group: 'Activity',
}];
export const initial = ['name', 'owner', 'status'];
export const locked = ['name', 'owner', 'status', 'updated'];
export const unordered = ['status', 'priority', 'team'];
export const large = LARGE_POOL_OPTIONS.slice(0, 12).map(option => option.value);
export const bulk = {hasSelectAll: true, hasClear: true};
export const isMovable = (key: string) => key !== 'name' && key !== 'status';
export function move<T extends string>(values: readonly T[], key: T, to: number) {
  const next = values.filter(value => value !== key);
  next.splice(to, 0, key);
  return next;
}
export function useTransferStory(initial: readonly string[], reorder?: boolean | ((value: string) => boolean)) {
  const value = shallowRef<readonly string[]>(initial);
  const onChange = (next: readonly string[]) => { value.value = next; };
  const reorderable = reorder ? createReorderable<string>({
    isReorderable: typeof reorder === 'function' ? reorder : undefined,
    onReorder: ({key, to}) => onChange(move(value.value, key, to)),
  }) : undefined;
  return {value, onChange, reorderable};
}
export function transferFixture(name: string, component: Component, style?: CSSProperties, title?: string): Fixture {
  return {
    name, title, layout: 'centered',
    view: style ? defineComponent({setup: () => () => h('div', {style}, [h(component)])}) : component,
  };
}

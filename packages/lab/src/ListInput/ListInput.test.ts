// Copyright (c) Meta Platforms, Inc. and affiliates.
import {mount} from '@vue/test-utils';
import {expect, it, vi} from 'vitest';
import {h, type Component} from 'vue';
import {createReorderable, type ReorderHandleOptions} from '@syntrofic/core/internal/reorder';
import ListInput from './ListInput.vue';
import type {ListInputProps} from './types';

it.each<[string, ReorderHandleOptions | undefined]>([
  ['default', undefined],
  ['always', {revealBehavior: 'always'}],
  ['adaptive', {revealBehavior: 'adaptive'}],
  ['start', {placement: 'start'}],
])('preserves the remove column for fixed records with %s handles', (_, handle) => {
  const reorderable = createReorderable({handle, isReorderable: key => key !== 'host', onReorder: vi.fn()});
  const props: ListInputProps<{id: string}> = {
    reorderable, label: 'Guests', value: [{id: 'host'}, {id: 'ada'}], onChange: vi.fn(),
    getItemKey: guest => guest.id, createItem: () => ({id: 'new'}),
    columns: [{key: 'name', header: 'Name', renderInput: ({label}) => h('input', {'aria-label': label})}],
  };
  const wrapper = mount({render: () => h(ListInput<{id: string}>, {...props})});
  try {
    const fixed = wrapper.get('[data-list-input-row="host"]');
    const movable = wrapper.get('[data-list-input-row="ada"]');
    expect(fixed.find('[data-astryx-list-reorder]').exists()).toBe(false);
    expect(movable.findAll('[data-astryx-list-reorder]')).toHaveLength(1);
    expect(wrapper.findAll('.astryx-item__end [data-list-input-remove]')).toHaveLength(2);
    const hasEndHandle = handle?.placement !== 'start';
    expect(movable.find('.astryx-item__end [data-astryx-list-reorder]').exists()).toBe(hasEndHandle);
    expect(wrapper.get('.lab-list-input').classes().includes('lab-list-input--end-handle')).toBe(hasEndHandle);
  } finally {
    wrapper.unmount();
  }
});

it('renders a bigint record key and removes the corresponding item', async () => {
  const item = {id: 9_007_199_254_740_993n, label: 'Example'};
  const onChange = vi.fn();
  const props: ListInputProps<typeof item> = {
    label: 'Records',
    value: [item],
    onChange,
    getItemKey: record => record.id,
    createItem: () => item,
    columns: [{key: 'name', header: 'Name', renderInput: ({label}) => h('input', {'aria-label': label})}],
  };
  const wrapper = mount(ListInput as Component, {props});
  try {
    const row = wrapper.get('[data-list-input-row="9007199254740993"]');
    await row.get('[data-list-input-remove]').trigger('click');
    expect(onChange).toHaveBeenCalledWith([], {type: 'remove', item, index: 0});
  } finally {
    wrapper.unmount();
  }
});

it('separates Field and group styling and joins caller and generated label references', () => {
  const props: ListInputProps<{id: number}> = {
    label: 'Records', description: 'Edit one at a time', value: [], onChange: vi.fn(),
    getItemKey: row => row.id, createItem: () => ({id: 1}), columns: [],
    containerClassName: 'outer', containerXstyle: {opacity: 0.7}, containerStyle: {marginTop: '3px'},
    controlClassName: 'inner', controlXstyle: {opacity: 0.4}, controlStyle: {marginTop: '9px'},
  };
  const wrapper = mount(ListInput as Component, {props, attrs: {
    id: 'entries', 'aria-labelledby': 'extra-label', 'aria-describedby': 'hint',
  }});
  try {
    const container = wrapper.get('.outer');
    const group = container.get('.inner');
    expect(container.attributes('style')).toContain('opacity: 0.7');
    expect(container.attributes('style')).toContain('margin-top: 3px');
    expect(group.attributes('style')).toContain('opacity: 0.4');
    expect(group.attributes('style')).toContain('margin-top: 9px');
    expect(group.attributes('role')).toBe('group');
    expect(group.attributes('id')).toBe('entries');
    const [labelId, externalLabel] = group.attributes('aria-labelledby')!.split(' ');
    const [hint, descriptionId] = group.attributes('aria-describedby')!.split(' ');
    expect(externalLabel).toBe('extra-label');
    expect(hint).toBe('hint');
    expect(container.get('[id="' + labelId + '"]').text()).toContain('Records');
    expect(container.get('[id="' + descriptionId + '"]').text()).toContain('Edit one at a time');
  } finally {
    wrapper.unmount();
  }
});

it('waits for delayed additions and keeps focus where the user moved it', async () => {
  let id = 0;
  const props: ListInputProps<{id: number}> = {
    label: 'Rows', value: [], onChange: vi.fn(), getItemKey: row => row.id,
    createItem: () => ({id: ++id}),
    columns: [{key: 'name', header: 'Name', renderInput: ({item}) => h('input', {'data-field': item.id})}],
  };
  const wrapper = mount(ListInput as Component, {props, attachTo: document.body});
  const other = document.createElement('button');
  document.body.appendChild(other);
  try {
    const add = wrapper.get('button[data-list-input-add]');
    (add.element as HTMLButtonElement).focus();
    await add.trigger('click');
    expect(document.activeElement).toBe(add.element);
    await wrapper.setProps({value: [{id: 3}]});
    expect(document.activeElement).toBe(add.element);
    await wrapper.setProps({value: [{id: 3}, {id: 1}]});
    expect(document.activeElement).toBe(wrapper.get('[data-field="1"]').element);
    await add.trigger('click');
    other.focus();
    await wrapper.setProps({value: [{id: 1}, {id: 2}, {id: 3}]});
    expect(document.activeElement).toBe(other);
  } finally {
    wrapper.unmount();
    other.remove();
  }
});

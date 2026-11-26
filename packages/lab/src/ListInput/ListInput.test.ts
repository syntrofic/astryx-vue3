// Copyright (c) Meta Platforms, Inc. and affiliates.
import {mount} from '@vue/test-utils';
import {expect, it, vi} from 'vitest';
import {h, type Component} from 'vue';
import ListInput from './ListInput.vue';
import type {ListInputProps} from './types';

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

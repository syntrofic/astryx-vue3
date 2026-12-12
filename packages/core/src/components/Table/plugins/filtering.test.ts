// Copyright (c) Meta Platforms, Inc. and affiliates.
import {describe, expect, it, vi} from 'vitest';
import {mount} from '@vue/test-utils';
import {h} from 'vue';
import {createPowerSearchConfig} from '../../PowerSearch/powerSearchConfig';
import {toSearchFilters, useTableFiltering, useTableFilterState} from './filtering';
import type {HeaderCellRenderProps} from '../Table.types';

const {config} = createPowerSearchConfig([{key: 'name', label: 'Name', type: 'string'}]);
const columns = [{key: 'title', header: 'Title', filter: 'name'}];
const initial: HeaderCellRenderProps = {htmlProps: {}, xstyle: []};
describe('Table filtering', () => {
  it('resolves the column reference to a complete PowerSearch filter and skips unknown operators', () => {
    const {filters} = useTableFilterState({title: 'Ada', missing: 'ignore'});
    const all = [...columns, {key: 'missing', filter: {field: 'name', operator: 'unknown'}}];
    expect(toSearchFilters(filters, all, config)).toEqual([{
      field: 'name', operator: config.fields[0]?.defaultOperator ?? config.fields[0]?.operators[0]?.key,
      value: {type: 'string', value: 'Ada'},
    }]);
  });

  it('renders the labeled IconButton with an unclipped touch target only in popover mode', () => {
    const options = {filters: {}, onFilterChange: vi.fn(), searchConfig: config};
    const plugin = useTableFiltering(options);
    const result = plugin.transformHeaderCell!(initial, columns[0]!, 0, columns);
    expect(plugin.transformColumns).toBeUndefined();
    expect(result.xstyle).toEqual([{overflow: 'visible'}]);
    const wrapper = mount({render: () => h('div', [result.after])});
    try {
      const button = wrapper.get('button[aria-label="Filter Title"]');
      expect(button.classes()).toContain('astryx-button');
      expect(button.attributes('aria-haspopup')).toBe('dialog');
      expect(button.attributes('data-variant')).toBe('ghost');
    } finally {
      wrapper.unmount();
    }
    const inline = useTableFiltering({...options, variant: 'inline'});
    expect(inline.transformHeaderCell!(initial, columns[0]!, 0, columns).xstyle).toEqual([]);
    expect(inline.transformColumns!(columns)[0]?.width).toBeDefined();
  });
});

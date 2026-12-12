// Copyright (c) Meta Platforms, Inc. and affiliates.

import {afterEach, describe, expect, it, vi} from 'vitest';
import {mount, flushPromises} from '@vue/test-utils';
import {h, markRaw, nextTick, type Component} from 'vue';
import {getResolve} from '../../i18n';
import type {SearchSource} from '../Typeahead';
import {createInternalConfig} from './internalConfig';
import {createPowerSearchSource} from './powerSearchSource';
import {createSheetSuggestionSource} from './powerSearchSheetUtils';
import {loadValueOnlyMatches} from './valueOnlyMatchLoader';
import {createPowerSearchStrings} from './PowerSearch.strings';
import {formatFilterValue, formatTokenValueText} from './format';
import PowerSearchValueEditor from './PowerSearchValueEditor.vue';
import PowerSearchEditPopover from './PowerSearchEditPopover.vue';
import type {PowerSearchCustomValueEditorProps, PowerSearchField, OperatorValue} from './PowerSearch.types';

const strings = createPowerSearchStrings(getResolve('en', {}));
const field = (key: string, value: OperatorValue): PowerSearchField => ({
  key, label: key, operators: [{key: 'eq', label: 'is', isValueOnlyMatchAllowed: true, value}],
});
function setup(fields: PowerSearchField[]) {
  const config = createInternalConfig({name: 'Books', fields});
  const {source} = createPowerSearchSource(config, 1, strings.t, {maxSourceItems: 10});
  return {config, source};
}

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('PowerSearch 0.7.23', () => {
  it('wraps a date and time pair on its own line, then remounts the editor on a field change', async () => {
    const {config} = setup([
      field('Created', {type: 'date_absolute', isDateOnly: false}),
      field('Deadline', {type: 'date_absolute'}),
    ]);
    const wrapper = mount(PowerSearchEditPopover as Component, {
      attachTo: document.body,
      props: {config, filter: {field: 'Created', operator: 'eq'}, mode: 'create',
        onSave: vi.fn(), onCancel: vi.fn()},
    });
    try {
      const pair = wrapper.get('.astryx-power-search__edit-row--wrapped .astryx-power-search__edit-value-editor--full');
      expect(pair.find('.astryx-time-input').exists()).toBe(true);
      await wrapper.setProps({filter: {field: 'Deadline', operator: 'eq'}});
      expect(wrapper.find('.astryx-power-search__edit-row--wrapped').exists()).toBe(false);
      const date = wrapper.get('.astryx-power-search__edit-value-editor');
      expect(date.element).not.toBe(pair.element);
      expect(date.find('.astryx-time-input').exists()).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });

  it('renders an editable nested filter with the same wrapping row as the popover', () => {
    const {config} = setup([field('Group', {type: 'nested'}), field('Title', {type: 'string'})]);
    const wrapper = mount(PowerSearchEditPopover as Component, {
      props: {config, filter: {field: 'Group', operator: 'eq', value: {type: 'nested',
        value: [{field: 'Title', operator: 'eq', value: {type: 'string', value: 'Ada'}}]}},
        mode: 'edit', onSave: vi.fn(), onCancel: vi.fn()},
    });
    try {
      expect(wrapper.get('.astryx-power-search__nested-root-label').text()).toBe('is');
      const row = wrapper.get('.astryx-power-search__nested-row.astryx-power-search__edit-row');
      expect(row.get('.astryx-power-search__nested-field').text()).toContain('Title');
      expect(row.get('.astryx-power-search__nested-operator').text()).toContain('is');
      expect(row.get<HTMLInputElement>('.astryx-power-search__nested-value input').element.value).toBe('Ada');
    } finally {
      wrapper.unmount();
    }
  });

  it('ranks whole enum matches before prefixes and word starts, independently of the typed-row limit', async () => {
    const values = ['Science Fiction', 'Fictional', 'fiction', 'Non-fiction', 'metafiction']
      .map((label, index) => ({label, value: String(index)}));
    const {source} = setup([
      field('Genre', {type: 'enum', values}),
      {...field('Hidden', {type: 'string'}), isValueMatchAllowed: false},
      field('Title', {type: 'string'}),
    ]);
    expect(await source.search('f')).toEqual([]);
    const rows = await source.search('fíction');
    expect(rows.slice(0, 3).map(item => item.auxiliaryData?.filterValue)).toEqual([
      {type: 'enum', value: '2'}, {type: 'enum', value: '1'}, {type: 'enum', value: '0'},
    ]);
    expect(rows[3]?.auxiliaryData).toEqual({fieldKey: 'Genre', operatorKey: 'eq', openingQuery: 'fíction'});
    expect(rows[4]?.label).toBe('Title is "fíction"');
    expect(rows).toHaveLength(5);
    expect((await source.search('Title abc')).map(item => item.label)).toEqual(['Title is "abc"']);
  });

  it('shares a held source across operators, streams updates and cancels superseded sheet searches', async () => {
    await loadValueOnlyMatches();
    vi.useFakeTimers();
    const search = vi.fn(() => [{id: 'a', label: 'Alan', auxiliaryData: {photo: 'avatar.png'}}]);
    const remote: SearchSource = {bootstrap: () => [], search, cancel: vi.fn()};
    const {config, source} = setup([
      field('Name', {type: 'string'}),
      field('Owners', {type: 'entity_list', searchSource: remote}),
      field('Tags', {type: 'string_list', searchSource: remote}),
    ]);
    const sheet = createSheetSuggestionSource(config, source);
    const update = vi.fn();
    const stale = sheet.search('al', {update});
    expect(update.mock.calls[0]?.[0]?.[0]?.label).toBe('Name is "al"');
    sheet.cancel();
    await expect(stale).rejects.toThrow('superseded');
    const pending = sheet.search('ala');
    await vi.advanceTimersByTimeAsync(149);
    expect(search).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(search).toHaveBeenCalledTimes(1);
    expect(search).toHaveBeenCalledWith('ala');
    expect((await pending).map(item => item.auxiliaryData?.filterValue)).toEqual([
      {type: 'string', value: 'ala'},
      {type: 'entity_list', value: [{id: 'a', label: 'Alan', photo: 'avatar.png'}]},
      {type: 'string_list', value: ['Alan']},
    ]);
  });

  it.each(['string', 'string_list'] as const)('opens %s with the overflow query and searches once on focus', async type => {
    const search = vi.fn(() => []);
    const operatorValue = {type, searchSource: {bootstrap: () => [], search}};
    const {config} = setup([field('Names', operatorValue)]);
    const wrapper = mount(PowerSearchValueEditor as Component, {
      attachTo: document.body, props: {operatorValue, config, openingQuery: 'alf', onChange: vi.fn()},
    });
    try {
      await nextTick();
      const input = wrapper.get('input[role="combobox"]').element as HTMLInputElement;
      expect(input.value).toBe('alf');
      expect(search).not.toHaveBeenCalled();
      input.focus();
      await flushPromises();
      expect(search).toHaveBeenCalledTimes(1);
      expect(search.mock.calls[0]).toContain('alf');
      await wrapper.setProps({openingQuery: 'replacement'});
      expect(input.value).toBe('alf');
    } finally {
      wrapper.unmount();
    }
  });

  it('commits a custom editor exactly once on Enter, and null never commits a previous value', async () => {
    let answer: string | null = 'fresh';
    const Editor = markRaw((props: PowerSearchCustomValueEditorProps) => h('input', {
      id: 'custom-value', onKeydown: () => props.onSave?.(answer),
    }));
    const {config} = setup([field('Author', {type: 'custom', Editor, getString: text => text})]);
    const onSave = vi.fn();
    const wrapper = mount(PowerSearchEditPopover as Component, {
      attachTo: document.body,
      props: {config, filter: {field: 'Author', operator: 'eq', value: {type: 'custom', value: 'old'}},
        mode: 'edit', onSave, onCancel: vi.fn()},
    });
    try {
      await wrapper.get('#custom-value').trigger('keydown', {key: 'Enter'});
      expect(onSave).toHaveBeenCalledExactlyOnceWith({
        field: 'Author', operator: 'eq', value: {type: 'custom', value: 'fresh'},
      });
      answer = null;
      await wrapper.get('#custom-value').trigger('keydown', {key: 'Enter'});
      expect(onSave).toHaveBeenCalledTimes(1);
    } finally {
      wrapper.unmount();
    }
  });

  it('uses the same localized relative-date label on the token and its description', () => {
    const relative = {type: 'date_relative', value: '3d_ago'} as const;
    for (const format of [formatFilterValue, formatTokenValueText]) {
      expect(format({type: 'date_relative'}, relative, 50, strings.format)).toBe('3 days ago');
      expect(format({type: 'date_relative', isPastAllowed: false}, relative, 50, strings.format)).toBe('3d_ago');
    }
  });
});

// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {MultiSelector} from '@syntrofic/core/MultiSelector';
import {useTableColumnSettings, useTableColumnSettingsState, type TableColumn, type TablePlugin} from '@syntrofic/core/Table';
import {Text} from '@syntrofic/core/Text';
import {Toolbar} from '@syntrofic/core/Toolbar';
import type {Fixture} from './storyCatalog';
import {frame, select, story, table} from './tableSatelliteStoryHelpers';

const users = [
  {id: '1', name: 'Alice', email: 'alice@example.com', role: 'Engineer', department: 'Platform', status: 'Active'},
  {id: '2', name: 'Bob', email: 'bob@example.com', role: 'Designer', department: 'Product', status: 'Active'},
  {id: '3', name: 'Charlie', email: 'charlie@example.com', role: 'Manager', department: 'Platform', status: 'Away'},
  {id: '4', name: 'Diana', email: 'diana@example.com', role: 'Engineer', department: 'Infrastructure', status: 'Active'},
  {id: '5', name: 'Eve', email: 'eve@example.com', role: 'Admin', department: 'Operations', status: 'Inactive'},
];
type User = typeof users[number];
const all = ['name', 'email', 'role', 'department', 'status'] as const;
const defaultKeys = ['name', 'email', 'role'] as const;
type Key = typeof all[number];
const columnOptions = all.map(key => ({key, label: key[0]!.toUpperCase() + key.slice(1), isAlwaysVisible: key === 'name'}));
const columns: TableColumn<User>[] = columnOptions.map(({key, label}) => ({key, header: label}));
const choices = columnOptions.map(({key, label, isAlwaysVisible}) => ({value: key, label, disabled: isAlwaysVisible}));

function example(name: string, mode: 'basic' | 'locked' | 'reset' | 'selection') {
  return story(name, () => {
    const active = ref<readonly Key[]>(mode === 'locked' || mode === 'reset' ? defaultKeys : all);
    const state = useTableColumnSettingsState<Key>({
      columns: columnOptions,
      get activeColumnKeys() { return active.value; },
      onChangeActiveColumnKeys(keys) { active.value = [...keys]; },
      defaultColumnKeys: mode === 'reset' ? defaultKeys : undefined,
    });
    const plugins: Record<string, TablePlugin<User>> = {
      columnSettings: useTableColumnSettings<User, Key>(state.columnSettingsConfig),
    };
    const selection = mode === 'selection' ? select(() => users) : undefined;
    if (selection != null) plugins.selection = selection.plugin;
    const description = mode === 'locked' ? '"Name" is always visible and cannot be unchecked.'
      : mode === 'reset' ? 'Toggle columns, then reset to restore the default set (Name, Email, Role).' : undefined;

    return () => frame([
      description ? h(Text, {type: 'supporting'}, {default: () => description}) : null,
      h(Toolbar, {label: 'Table actions'}, {
        start: () => selection == null
          ? h(Text, {type: 'label'}, {default: () => 'Users'})
          : h(Text, {type: 'supporting'}, {default: () => selection.selected.value.size + ' of ' + users.length + ' selected'}),
        end: () => [
          mode === 'reset' ? h(Button, {label: 'Reset to default', variant: 'secondary', onClick: state.resetToDefault}) : null,
          h(MultiSelector, {label: 'Columns', isLabelHidden: true, options: choices, value: [...active.value], onChange: state.setActiveColumnKeys}),
        ],
      }),
      table(users, columns, plugins),
    ], 700);
  });
}

const fixtures: readonly Fixture[] = [
  example('BasicColumnToggle', 'basic'),
  example('DisabledColumns', 'locked'),
  example('ResetToDefault', 'reset'),
  example('WithSelection', 'selection'),
];

export default fixtures;

// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {pixel, type TableColumn} from '@syntrofic/core/Table';
import type {Fixture} from './storyCatalog';
import {frame, note, resize, select, sort, story, table} from './tableSatelliteStoryHelpers';

const users = [
  {id: '1', name: 'Alice', email: 'alice@example.com', role: 'Engineer', isLocked: false},
  {id: '2', name: 'Bob', email: 'bob@example.com', role: 'Designer', isLocked: false},
  {id: '3', name: 'Charlie', email: 'charlie@example.com', role: 'Manager', isLocked: false},
  {id: '4', name: 'Diana', email: 'diana@example.com', role: 'Engineer', isLocked: true},
  {id: '5', name: 'Eve', email: 'eve@example.com', role: 'Admin', isLocked: false},
];
type User = typeof users[number];
const columns: TableColumn<User>[] = [
  {key: 'name', header: 'Name'}, {key: 'email', header: 'Email'}, {key: 'role', header: 'Role'},
];
const pixels = [200, 250, 150] as const;

function example(
  name: string,
  description: string,
  specs: TableColumn<User>[] = columns,
  limits?: {minWidth: number; maxWidth: number},
) {
  return story(name, () => {
    const columnResize = resize(specs, limits).plugin;
    return () => frame([note(description), table(users, specs, {columnResize})]);
  });
}

const fixtures: readonly Fixture[] = [
  example('Default', 'Drag the right edge of any column header to resize. The last proportional column has no handle; it flexes to fill remaining space.'),
  story('WithSortableColumns', () => {
    const mixed = columns.map(column => ({...column, sortable: column.key !== 'email'}));
    const columnResize = resize(mixed).plugin;
    const sorted = sort(() => users);
    return () => frame([
      note('Name and Role sort; Email does not. Every resize line sits on its column divider.'),
      table(sorted.state.sortedData, mixed, {sortable: sorted.plugin, columnResize}, {dividers: 'columns'}),
    ]);
  }),
  example('WithMinMaxConstraints', 'Columns are constrained between 80px and 300px.', columns, {minWidth: 80, maxWidth: 300}),
  story('PersistingWidths', () => {
    const {widths, plugin} = resize(columns);
    return () => frame([
      note('Current widths: ' + (Object.entries(widths.value).map(([key, width]) => key + ': ' + width + 'px').join(', ') || 'none set (resize a column to see)')),
      h('button', {type: 'button', style: {marginBottom: '8px', fontSize: '14px'}, onClick: () => { widths.value = {}; }}, 'Reset all widths'),
      table(users, columns, {columnResize: plugin}),
    ]);
  }),
  example('KeyboardResize', 'Tab to a resize handle, press Enter to activate, use Arrow keys to resize (Shift for larger steps), Enter to commit, Escape to cancel.'),
  story('WithSelectionAndResize', () => {
    const selection = select(() => users);
    const columnResize = resize(columns).plugin;
    return () => frame([
      note('Selection and column resize plugins composed together. Selected: ' + selection.selected.value.size + ' of ' + users.length),
      table(users, columns, {selection: selection.plugin, columnResize}),
    ]);
  }),
  example('AllPixelColumns',
    "All columns are pixel-width. Every column gets a resize handle, including the last one. Min width defaults to the column's declared pixel value.",
    columns.map((column, index) => ({...column, width: pixel(pixels[index]!)}))),
];

export default fixtures;

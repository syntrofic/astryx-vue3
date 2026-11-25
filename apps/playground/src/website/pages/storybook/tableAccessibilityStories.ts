// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, ref, useId} from 'vue';
import {Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow, useTableSortable,
  type TableColumn, type TableSortState,
} from '@syntrofic/core/Table';
import type {Fixture} from './storyCatalog';
import {story, table} from './tableSatelliteStoryHelpers';

const members = [
  {name: 'Ada', role: 'Engineer', location: 'London'},
  {name: 'Grace', role: 'Admiral', location: 'Arlington'},
];
type Member = typeof members[number];
const columns: TableColumn<Member>[] = [
  {key: 'name', header: 'Name'},
  {key: 'role', header: 'Role'},
  {key: 'location', header: 'Location'},
];
const tableAttrs = {idKey: 'name', 'aria-label': 'Team members', 'data-a11y-table': ''};
const fixture = (name: string, id: string, setup: Parameters<typeof story>[1]) =>
  story(name, setup, {title: 'Table — ' + id});

export default [
  fixture('DataColumns', 'data-columns', () => () => table(members, columns, {}, tableAttrs)),
  fixture('SortedDescending', 'sorted-descending', () => {
    const sort = ref<TableSortState>([{sortKey: 'name', direction: 'descending'}]);
    const sortable = columns.map(column => ({...column, sortable: true}));
    const plugin = useTableSortable<Member>({
      get sort() { return sort.value; },
      onSortChange(value) { sort.value = value; },
    });
    return () => {
      const primary = sort.value[0];
      if (!primary) return table(members, sortable, {sort: plugin}, tableAttrs);
      const key = primary.sortKey as keyof Member;
      const data = [...members].sort((a, b) =>
        a[key].localeCompare(b[key]) * (primary.direction === 'descending' ? -1 : 1));
      return table(data, sortable, {sort: plugin}, tableAttrs);
    };
  }),
  fixture('ChildrenRowHeadersRtl', 'children-row-headers-rtl', () => {
    const heading = 'a11y-table-quarterly-heading-' + useId();
    return () => h('div', {dir: 'rtl'}, [
      h('h2', {id: heading}, 'Quarterly totals'),
      h(Table, {'aria-labelledby': heading, 'data-a11y-table': ''}, {default: () => [
        h(TableHeader, {}, {default: () =>
          h(TableRow, {}, {default: () =>
            ['Region', 'Q1', 'Q2'].map(label => h(TableHeaderCell, {}, {default: () => label}))})}),
        h(TableBody, {}, {default: () => [['North', 120, 135], ['South', 98, 104]].map(([region, q1, q2]) =>
          h(TableRow, {key: region}, {default: () => [
            h(TableHeaderCell, {scope: 'row'}, {default: () => region}),
            h(TableCell, {}, {default: () => q1}),
            h(TableCell, {}, {default: () => q2}),
          ]}))}),
      ]}),
    ]);
  }),
  fixture('EmptyData', 'empty-data', () => () => table([], columns, {}, tableAttrs)),
] satisfies readonly Fixture[];

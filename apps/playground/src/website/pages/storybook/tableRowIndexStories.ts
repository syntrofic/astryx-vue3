// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, ref} from 'vue';
import {VStack} from '@syntrofic/core/Layout';
import {pixel, proportional, useTablePagination, useTableRowIndex, type TableColumn} from '@syntrofic/core/Table';
import {Text} from '@syntrofic/core/Text';
import type {Fixture} from './storyCatalog';
import {sort, story, table} from './tableSatelliteStoryHelpers';

const tracks = [
  {id: 't1', title: 'Nightfall', artist: 'Ava Chen', plays: 1820},
  {id: 't2', title: 'Ember', artist: 'Liam Park', plays: 942},
  {id: 't3', title: 'Tidal', artist: 'Zoe Vega', plays: 3310},
  {id: 't4', title: 'Cinder', artist: 'Max Ross', plays: 604},
  {id: 't5', title: 'Halcyon', artist: 'Mia Cole', plays: 2075},
];
type Track = typeof tracks[number];
const columns: TableColumn<Track>[] = [
  {key: 'title', header: 'Title', width: proportional(2)},
  {key: 'artist', header: 'Artist', width: proportional(2)},
  {key: 'plays', header: 'Plays', width: pixel(90), align: 'end', sortable: true},
];
const cities = ['Lisbon', 'Tokyo', 'Oslo', 'Cairo'];
const contacts = Array.from({length: 42}, (_, index) => ({
  id: 'c' + (index + 1), name: 'Contact ' + (index + 1), city: cities[index % 4],
}));
type Contact = typeof contacts[number];
const contactColumns: TableColumn<Contact>[] = [
  {key: 'name', header: 'Name', width: proportional(2)}, {key: 'city', header: 'City', width: proportional(1)},
];

function indexExample(name: string, config?: {label: string; startFrom: number}) {
  return story(name, () => {
    const rowIndex = useTableRowIndex<Track>(config);
    return () => table(tracks, columns, {rowIndex}, {hasHover: true});
  });
}

const fixtures: readonly Fixture[] = [
  indexExample('Default'),
  indexExample('CustomLabelAndStart', {label: 'No.', startFrom: 0}),
  story('RenumbersWithSort', () => {
    const sorted = sort(() => tracks, [{sortKey: 'plays', direction: 'descending'}]);
    const rowIndex = useTableRowIndex<Track>();
    return () => table(sorted.state.sortedData, columns, {rowIndex, sort: sorted.plugin}, {hasHover: true});
  }),
  story('AriaRowIndexNoVisibleColumn', () => () => h(VStack, {gap: 2}, {default: () => [
    h(Text, {type: 'body'}, {default: () => 'No visible index column, but each row still exposes aria-rowindex, and the table exposes aria-rowcount. Inspect the DOM to verify.'}),
    table(contacts.slice(0, 5), contactColumns, {}, {rowCount: contacts.length}),
  ]})),
  story('AriaRowIndexWithPagination', () => {
    const pageSize = 10;
    const page = ref(3);
    const pagination = useTablePagination<Contact>({
      get page() { return page.value; },
      onPageChange(next) { page.value = next; },
      totalItems: contacts.length, pageSize,
    });
    return () => {
      const start = (page.value - 1) * pageSize;
      const data = contacts.slice(start, start + pageSize);
      const rowIndex = useTableRowIndex({data, getRowKey: item => item.id, startFrom: start + 1});
      return table(data, contactColumns, {rowIndex, pagination}, {
        hasHover: true, rowIndexStart: start + 1, rowCount: contacts.length,
      });
    };
  }),
];

export default fixtures;

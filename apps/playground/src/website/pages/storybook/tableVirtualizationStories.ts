// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, shallowRef} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {pixel, useTableColumnsVirtualization, useTableRowIndex, useTableRowsVirtualization, useTableStickyColumns,
  type TableColumn,
} from '@syntrofic/core/Table';
import type {Fixture} from './storyCatalog';
import {select, story, table} from './tableSatelliteStoryHelpers';

const rows = Array.from({length: 2000}, (_, index) => ({id: String(index), name: 'Product ' + (index + 1), status: 'Available'}));
const columns = [{key: 'name', header: 'Product'}, {key: 'status', header: 'Status'}];
type WideRow = Record<string, string> & {id: string};
const wideColumns: TableColumn<WideRow>[] = [
  {key: 'name', header: 'Name', width: pixel(160)},
  ...Array.from({length: 299}, (_, i) => ({key: 'metric' + (i + 1), header: 'Metric ' + (i + 1), width: pixel(120)})),
];
const wideRows = Array.from({length: 200}, (_, row) => {
  const item: WideRow = {id: String(row), name: 'Account ' + (row + 1)};
  for (let index = 1; index < 300; index++) item['metric' + index] = (row + 1) + '.' + index;
  return item;
});

class LargeRow {
  constructor(readonly id: string, readonly name: string, readonly position: number) {}
}
for (let index = 1; index < 300; index++) {
  Object.defineProperty(LargeRow.prototype, 'metric' + index, {
    get(this: LargeRow) { return (this.position + 1) + '.' + index; },
  });
}
const largeRows = Array.from({length: 10000}, (_, row) =>
  new LargeRow(String(row), 'Account ' + (row + 1), row) as unknown as WideRow,
);

const fixtures: readonly Fixture[] = [
  story('FixedHeightWindowing', () => {
    const virtualization = useTableRowsVirtualization({rowHeight: 56, initialViewportHeight: 320});
    return () => h(VStack, {height: 320}, {default: () => table(rows, columns, {}, {virtualization, dividers: 'grid', isStriped: true})});
  }),
  story('InSizedCard', () => {
    const virtualization = useTableRowsVirtualization({rowHeight: 56, initialViewportHeight: 400});
    return () => h(Card, {height: 400}, {default: () => table(rows, columns, {}, {virtualization})});
  }),
  story('ColumnWindowing', () => {
    const virtualization = useTableColumnsVirtualization({initialViewportWidth: 900});
    const sticky = useTableStickyColumns<WideRow>({startKeys: ['name']});
    return () => h(VStack, {width: 900}, {default: () => table(wideRows, wideColumns, {sticky}, {
      'aria-label': 'Account metrics', virtualization, dividers: 'grid',
    })});
  }),
  story('ColumnWindowingFocus', () => {
    const virtualization = useTableColumnsVirtualization({initialViewportWidth: 900});
    const selection = select(() => wideRows).plugin;
    const editable = shallowRef(wideColumns);
    return () => h(VStack, {width: 900, gap: 2}, {default: () => [
      h(HStack, {gap: 2}, {default: () => [
        h(Button, {label: 'Widen the first 40 columns', variant: 'secondary', onClick: () => {
          editable.value = editable.value.map((column, index) => index < 40 ? {...column, width: pixel(200)} : column);
        }}),
        h(Button, {label: 'Move the first column to the end', variant: 'secondary', onClick: () => {
          editable.value = [...editable.value.slice(1), editable.value[0]!];
        }}),
      ]}),
      table(wideRows, editable.value, {selection}, {'aria-label': 'Selectable account metrics', virtualization, dividers: 'grid'}),
    ]});
  }),
  story('RowsAndColumnsWindowing', () => {
    const rowWindow = useTableRowsVirtualization({rowHeight: 56, initialViewportHeight: 480});
    const columnWindow = useTableColumnsVirtualization({initialViewportWidth: 900});
    const selection = select(() => largeRows).plugin;
    const rowIndex = useTableRowIndex<WideRow>();
    const sticky = useTableStickyColumns<WideRow>({endKeys: ['metric299']});
    return () => h(VStack, {width: 900, height: 480}, {default: () =>
      table(largeRows, wideColumns, {selection, rowIndex, sticky}, {
        'aria-label': 'Account metrics by row', virtualization: [rowWindow, columnWindow], dividers: 'grid',
      }),
    });
  }),
];

export default fixtures;

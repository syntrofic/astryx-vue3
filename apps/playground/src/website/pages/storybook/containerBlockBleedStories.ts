// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type VNodeChild} from 'vue';
import {Card, Dialog, Heading, Section, Text, VStack, type TableColumn} from '@syntrofic/core';
import {story} from './layerStoryHelpers';
import {table as renderTable} from './tableSatelliteStoryHelpers';

interface Invoice extends Record<string, unknown> {id: string; customer: string; amount: string; status: string}
const data: Invoice[] = [
  {id: '1', customer: 'Alice Johnson', amount: '$1,200', status: 'Paid'},
  {id: '2', customer: 'Bob Martinez', amount: '$860', status: 'Due'},
  {id: '3', customer: 'Chen Wei', amount: '$2,410', status: 'Overdue'},
];
const columns: TableColumn<Invoice>[] = [
  {key: 'customer', header: 'Customer'}, {key: 'amount', header: 'Amount'}, {key: 'status', header: 'Status'},
];
const table = () => renderTable(data, columns, {}, {dividers: 'rows', 'aria-label': 'Invoices'});
const frame = (body: VNodeChild) => h('div', {style: {width: '420px'}}, [body]);
const muted = (body: () => VNodeChild) => h(Section, {variant: 'muted'}, {default: body});
const card = (body: () => VNodeChild) => h(Card, null, {default: body});

export default [
  story('TableInCard', () => () => frame(card(table))),
  story('TableInSection', () => () => frame(muted(table))),
  story('TableInDialog', () => () => h(Dialog, {isOpen: true, isInline: true, onOpenChange: () => {}, width: 420}, {default: table})),
  story('TableInStackInSection', () => () => frame(muted(() => h(VStack, {gap: 4}, {default: () => [
    h(VStack, {gap: 2}, {default: () => [
      h(Heading, {level: 3}, {default: () => 'Invoices'}), table(),
    ]}),
    h(Text, null, {default: () => 'Three invoices this month.'}),
  ]})))),
  story('TableInStackInCard', () => () => frame(card(() => h(VStack, null, {default: table})))),
];

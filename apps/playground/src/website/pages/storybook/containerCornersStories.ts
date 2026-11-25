// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref, type VNodeChild} from 'vue';
import {BottomSheet} from '@syntrofic/core/BottomSheet';
import {Card} from '@syntrofic/core/Card';
import {Dialog} from '@syntrofic/core/Dialog';
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuItem,
  DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSubMenu,
} from '@syntrofic/core/DropdownMenu';
import {List, ListItem} from '@syntrofic/core/List';
import {Section} from '@syntrofic/core/Section';
import {Table, type TableColumn} from '@syntrofic/core/Table';
import {Text} from '@syntrofic/core/Text';
import {defineTheme, Theme} from '@syntrofic/core/theme';
import type {Fixture} from './storyCatalog';

interface Order extends Record<string, unknown> {
  id: string;
  customer: string;
  item: string;
  quantity: string;
  warehouse: string;
  carrier: string;
  status: string;
  email: string;
  tracking: string;
}

const orders: Order[] = [
  {
    id: '1',
    customer: 'Alice Johnson',
    item: 'Standing desk',
    quantity: '1',
    warehouse: 'Oakland',
    carrier: 'Ground',
    status: 'Shipped',
    email: 'alice.johnson@example.com',
    tracking: '1Z999AA10123456784',
  },
  {
    id: '2',
    customer: 'Bob Martinez',
    item: 'Monitor arm',
    quantity: '2',
    warehouse: 'Reno',
    carrier: 'Express',
    status: 'Packing',
    email: 'bob.martinez@example.com',
    tracking: '1Z999AA10123456785',
  },
  {
    id: '3',
    customer: 'Chen Wei',
    item: 'Desk lamp',
    quantity: '4',
    warehouse: 'Oakland',
    carrier: 'Ground',
    status: 'Delivered',
    email: 'chen.wei@example.com',
    tracking: '1Z999AA10123456786',
  },
];

// Enough columns that the table scrolls inline in a narrow card, so its
// scroll region is a tab stop with a focus ring.
const orderColumns: TableColumn[] = [
  {key: 'customer', header: 'Customer'},
  {key: 'item', header: 'Item'},
  {key: 'quantity', header: 'Quantity'},
  {key: 'warehouse', header: 'Warehouse'},
  {key: 'carrier', header: 'Carrier'},
  {key: 'status', header: 'Status'},
  {key: 'email', header: 'Email'},
  {key: 'tracking', header: 'Tracking number'},
];

const roundedTopCard = defineTheme({
  name: 'container-corners-rounded-top-card',
  components: {card: {base: {borderRadius: '12px 12px 0 0'}}},
});
const startCornerCard = defineTheme({
  name: 'container-corners-start-corner-card',
  components: {
    card: {base: {borderRadius: '0', borderStartStartRadius: '20px'}},
  },
});
const roundedBottomDialog = defineTheme({
  name: 'container-corners-rounded-bottom-dialog',
  components: {dialog: {base: {borderRadius: '0 0 16px 16px'}}},
});
const roundedMutedCard = defineTheme({
  name: 'container-corners-rounded-muted-card',
  components: {card: {'variant:muted': {borderRadius: '24px'}}},
});
const roundedBottomMenu = defineTheme({
  name: 'container-corners-rounded-bottom-menu',
  components: {'dropdown-menu': {base: {borderRadius: '0 0 12px 12px'}}},
});
const roundedMenu = defineTheme({
  name: 'container-corners-rounded-menu',
  components: {'dropdown-menu': {base: {borderRadius: '12px'}}},
});
const roundedBottomRightMenu = defineTheme({
  name: 'container-corners-rounded-bottom-right-menu',
  components: {'dropdown-menu': {base: {borderRadius: '0 0 12px 0'}}},
});
const topLeftCard = defineTheme({
  name: 'container-corners-top-left-card',
  components: {card: {base: {borderRadius: '12px 0 0 0'}}},
});

const noop = () => {};
const rows = ['Inbox', 'Drafts', 'Sent', 'Archive'];
const text = (value: string) => h(Text, null, {default: () => value});
const ordersTable = () => h(Table, {
  data: orders, columns: orderColumns, idKey: 'id', dividers: 'rows',
  density: 'compact', textOverflow: 'truncate', 'aria-label': 'Orders',
});
const bleedList = (hasHeader = false) => h(List, {edge: 'bleed', hasDividers: true}, {
  ...(hasHeader ? {header: () => text('Folders')} : {}),
  default: () => rows.map(label => h(ListItem, {key: label, label, onClick: noop})),
});
const width = (child: VNodeChild, size = 360, dir?: 'rtl') =>
  h('div', {dir, style: {width: `${size}px`}}, [child]);
const card = (children: () => VNodeChild, variant?: 'muted') => h(Card, {variant}, {default: children});
const dialog = (children: () => VNodeChild) => h(Dialog, {
  isOpen: true, isInline: true, onOpenChange: noop, width: 360, padding: 0,
}, {default: children});
const themed = (theme: ReturnType<typeof defineTheme>, children: () => VNodeChild) =>
  h(Theme, {theme, mode: 'light'}, {default: children});

const EveryRowMenu = defineComponent({
  name: 'ContainerCornersEveryRowMenu',
  setup() {
    const checked = ref(true);
    const sort = ref('newest');
    return () => h(DropdownMenu, {
      button: {label: 'Actions'}, isMenuOpen: true, onOpenChange: noop, menuWidth: 240, presentation: 'popover',
    }, {default: () => [
      h(DropdownMenuItem, {label: 'Rename'}),
      h(DropdownMenuCheckboxItem, {label: 'Show archived', value: checked.value, onChange: value => { checked.value = value; }}),
      h(DropdownMenuRadioGroup, {label: 'Sort by', value: sort.value, onChange: value => { sort.value = value; }}, {
        default: () => [
          h(DropdownMenuRadioItem, {value: 'newest', label: 'Newest'}),
          h(DropdownMenuRadioItem, {value: 'oldest', label: 'Oldest'}),
        ],
      }),
      h(DropdownMenuSubMenu, {label: 'Share'}, {default: () => h(DropdownMenuItem, {label: 'Copy link'})}),
    ]});
  },
});
const fixture = (name: string, setup: () => () => VNodeChild): Fixture => ({
  name, layout: 'padded', view: defineComponent({name: `ContainerCornersStory${name}`, setup}),
});
const fixed = (name: string, render: () => VNodeChild) => fixture(name, () => render);

const stories: readonly Fixture[] = [
  fixed('TableInCard', () => width(card(ordersTable))),
  fixed('TableAfterTextInCard', () => width(card(() => [text('Open orders'), ordersTable()]))),
  fixed('TableInSectionInCard', () => width(card(() => h(Section, null, {default: ordersTable})))),
  fixed('BleedListInDialog', () => dialog(() => bleedList())),
  fixed('BleedListWithHeaderInDialog', () => dialog(() => bleedList(true))),
  fixed('TableBetweenTextInDialog', () => dialog(() => [text('Open orders'), ordersTable(), text('Three open orders.')])),

  fixed('WrappedBleedListInDialog', () => dialog(() => [text('Folders'), h('div', [bleedList()])])),
  fixed('BleedListInCard', () => width(card(() => bleedList()))),
  fixture('TableInBottomSheet', () => {
    const open = ref(true);
    return () => h(BottomSheet, {
      isOpen: open.value, onOpenChange: value => { open.value = value; }, label: 'Orders', height: 'hug',
    }, {default: () => [ordersTable(), text('Three open orders.') ]});
  }),
  fixed('TableInCardWithRoundedTop', () => themed(roundedTopCard, () => width(card(ordersTable)))),
  fixed('TableInCardWithStartCornerRtl', () => themed(startCornerCard, () => width(card(ordersTable), 360, 'rtl'))),
  fixed('BleedListInDialogWithRoundedBottom', () => themed(roundedBottomDialog, () => dialog(() => bleedList()))),
  fixed('TableInDefaultCardInsideRoundedCard', () => themed(roundedMutedCard, () => width(card(() => card(ordersTable), 'muted'), 400))),
  fixed('MenuRowsWithRoundedBottom', () => themed(roundedBottomMenu, () => h(EveryRowMenu))),
  fixed('MenuRowsWithOneRadius', () => themed(roundedMenu, () => h(EveryRowMenu))),
  fixed('MenuRowsWithRoundedBottomRightRtl', () => themed(roundedBottomRightMenu, () => h('div', {dir: 'rtl'}, [h(EveryRowMenu)]))),
  fixed('TableInCardWithTopLeftRtl', () => themed(topLeftCard, () => width(card(ordersTable), 360, 'rtl'))),
];

export default stories;

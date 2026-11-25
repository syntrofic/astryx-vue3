// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref, type CSSProperties} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {useAnimatedLayout} from '@syntrofic/core/hooks';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {pixel, proportional, useTableRowExpansion, useTableStickyColumns, type TableColumn, type UseTableRowExpansionConfig} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {Theme, defineTheme, type DefinedTheme} from '@syntrofic/core/theme';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';
import {story, table} from './tableSatelliteStoryHelpers';

const orders = [
  {id: 'ord-1001', customer: 'Ada Lovelace', status: 'Shipped', total: '$248.00', placed: '2026-06-20', items: [
    {name: 'Mechanical keyboard', qty: 1, price: '$180.00'}, {name: 'Wrist rest', qty: 2, price: '$34.00'},
  ]},
  {id: 'ord-1002', customer: 'Alan Turing', status: 'Processing', total: '$52.00', placed: '2026-06-21', items: [
    {name: 'USB-C cable', qty: 4, price: '$13.00'},
  ]},
  {id: 'ord-1003', customer: 'Grace Hopper', status: 'Delivered', total: '$1,200.00', placed: '2026-06-18', items: [
    {name: 'Standing desk', qty: 1, price: '$1,200.00'},
  ]},
];
type Order = typeof orders[number];

const columns: TableColumn<Order>[] = [
  {key: 'customer', header: 'Customer', width: proportional(2)},
  {key: 'status', header: 'Status', width: pixel(130)},
  {key: 'total', header: 'Total', width: pixel(110)},
  {key: 'placed', header: 'Placed', width: pixel(120)},
];
const wideColumns = columns.map(column => ({...column, width: pixel(220)}));
const manyOrders = Array.from({length: 2000}, (_, index) => ({
  ...orders[index % orders.length]!,
  id: 'ord-' + String(index + 1).padStart(4, '0'),
}));
const sevenOrders = manyOrders.slice(0, 7);
const neutral: DefinedTheme = {name: 'neutral', tokens: {}, __built: true};

function orderItems(order: Order) {
  return h(VStack, {gap: 2}, {default: () => [
    h(Heading, {level: 4}, {default: () => 'Line items'}),
    ...order.items.map(line => h(HStack, {key: line.name, gap: 3}, {default: () => [
      h(Badge, {label: 'x' + line.qty, variant: 'info'}),
      h(Text, {type: 'body'}, {default: () => line.name}),
      h(Text, {type: 'body', color: 'secondary'}, {default: () => line.price}),
    ]})),
  ]});
}

type Options = Pick<UseTableRowExpansionConfig<Order>, 'animatedLayout' | 'panelVariant' | 'getIsItemExpandable' | 'getRowLabel'>;
function expansion(initial: string[] = [], options: Options = {}) {
  const expanded = ref(new Set(initial));
  return useTableRowExpansion<Order>({
    get expandedKeys() { return expanded.value; },
    onToggle(key) {
      const next = new Set(expanded.value);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      expanded.value = next;
    },
    getRowKey: item => item.id,
    renderExpanded: orderItems,
    get getIsItemExpandable() { return options.getIsItemExpandable; },
    get getRowLabel() { return options.getRowLabel; },
    get panelVariant() { return options.panelVariant; },
    get animatedLayout() { return options.animatedLayout; },
  });
}

const themes = [
  {label: 'default', theme: undefined},
  ...(['sm', 'md', 'lg'] as const).map(size => ({
    label: size, theme: defineTheme({name: 'story-row-expand-' + size, componentIcons: {'table-row-expand': {size}}}),
  })),
  {label: 'hidden', theme: defineTheme({name: 'story-row-expand-hidden', componentIcons: {'table-row-expand': null}})},
];

const SlotTable = defineComponent({
  setup() {
    const plugin = expansion([], {getRowLabel: order => order.customer});
    return () => table(orders, columns, {expansion: plugin});
  },
});

const replayCellMenus: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const doc = canvas.ownerDocument;
  const view = doc.defaultView;
  if (!view) throw new Error('Expected a table canvas window');
  const firstRow = await waitForStoryElement(canvas, signal, () => canvas.querySelector('tbody tr'));
  const toggle = await waitForStoryElement(canvas, signal, () =>
    firstRow.querySelector<HTMLButtonElement>('[data-expansion-toggle]'),
  );
  const nameCell = await waitForStoryElement(canvas, signal, () =>
    firstRow.querySelector<HTMLElement>('td:nth-child(2) .astryx-table-cell__menu-trigger'),
  );
  const openMenu = () => waitForStoryElement(canvas, signal, () =>
    doc.querySelector<HTMLElement>('[popover]:popover-open [role="menu"]'),
  );
  const escape = (menu: HTMLElement) => {
    const active = doc.activeElement;
    (active && menu.contains(active) ? active : menu).dispatchEvent(
      new view.KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true}),
    );
    return waitForStoryElement(canvas, signal, () =>
      !menu.closest('[popover]')?.matches(':popover-open') ? menu : undefined,
    );
  };
  const rightClick = (offsetX: number) => {
    const box = nameCell.closest('td')!.getBoundingClientRect();
    const point = {clientX: Math.round(box.x) + offsetX, clientY: Math.round(box.y) + 9};
    nameCell.dispatchEvent(new view.MouseEvent('contextmenu', {
      ...point, button: 2, bubbles: true, cancelable: true,
    }));
    return point;
  };

  const point = rightClick(12);
  const firstMenu = await openMenu();
  await waitForStoryElement(canvas, signal, () => {
    const anchor = nameCell.querySelector('.astryx-context-menu__cursor-anchor');
    const box = anchor?.getBoundingClientRect();
    return box && Math.abs(box.x - point.clientX) <= 1 && Math.abs(box.y - point.clientY) <= 1
      && firstMenu.querySelectorAll('[role="menuitem"]').length === 1 ? firstMenu : undefined;
  });
  const originalLayer = firstMenu.closest('[popover]');
  await escape(firstMenu);
  if (!originalLayer?.isConnected) throw new Error('Expected the menu layer to remain mounted on close');
  rightClick(20);
  const reopened = await openMenu();
  if (reopened.closest('[popover]') !== originalLayer) throw new Error('Expected the first cell to reuse its menu layer');
  await escape(reopened);

  toggle.focus();
  toggle.dispatchEvent(new view.MouseEvent('contextmenu', {bubbles: true, cancelable: true}));
  const keyboardMenu = await openMenu();
  await waitForStoryElement(canvas, signal, () => {
    const item = keyboardMenu.querySelector('[role="menuitem"]');
    return doc.activeElement === item && item?.textContent?.trim() === 'Expand row' ? item : undefined;
  });
  await escape(keyboardMenu);
  await waitForStoryElement(canvas, signal, () => doc.activeElement === toggle ? toggle : undefined);
};

const replaySlotHeight: NonNullable<Fixture['play']> = async (canvas, signal) => {
  await canvas.ownerDocument.fonts.ready;
  let expected: number | undefined;
  for (const {label} of themes) {
    const toggle = await waitForStoryElement(canvas, signal, () =>
      canvas.querySelector<HTMLElement>(`[data-testid="row-expand-${label}"] [data-expansion-toggle]`),
    );
    const height = toggle.closest('tr')?.getBoundingClientRect().height ?? 0;
    expected ??= height;
    if (height <= 0 || Math.abs(height - expected) >= 0.05) {
      throw new Error(`Expected the ${label} disclosure glyph to preserve row height`);
    }
    if (label === 'hidden' && toggle.querySelector('.astryx-icon')) {
      throw new Error('Expected the hidden disclosure glyph to have no icon element');
    }
  }
};

const replayClosedCellMenus: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const table = await waitForStoryElement(canvas, signal, () => {
    const wrapper = canvas.querySelector('.astryx-table-scroll-wrapper');
    return wrapper?.querySelector('[data-expansion-toggle]') ? wrapper : undefined;
  });
  if (table.querySelectorAll('tbody td').length <= 9000 || table.querySelector('[popover]')) {
    throw new Error('Expected over 9,000 cells and no mounted popover before interaction');
  }
};

const fixtures: readonly Fixture[] = [
  story('DetailPanel', () => {
    const plugin = expansion(['ord-1001'], {getRowLabel: order => order.customer});
    return () => table(orders, columns, {expansion: plugin}, {hasHover: true});
  }),
  story('PanelDividerFollowsScheme', attrs => {
    const plugin = expansion(['ord-1001']);
    return () => h(Theme, {theme: neutral, mode: 'system'}, {default: () => h('div', {
      'data-testid': 'panel-divider-scheme', style: {backgroundColor: 'var(--color-background-surface)'},
    }, [
      attrs.override ? h('style', '[data-testid="panel-divider-scheme"] tbody tr:not([data-expansion-panel]) > td { border-bottom-color: var(--color-text-secondary); border-bottom-style: dashed; }') : null,
      table(orders, columns, {expansion: plugin}),
    ])});
  }, {props: {override: false}, fullscreenArgs: ['override']}),
  story('NotAllRowsExpandable', () => {
    const plugin = expansion([], {getIsItemExpandable: order => order.items.length > 1});
    return () => table(orders, columns, {expansion: plugin}, {hasHover: true});
  }),
  story('GlidingRows', attrs => {
    const containerRef = ref<HTMLDivElement | null>(null);
    const animatedLayout = useAnimatedLayout({containerRef});
    const plugin = expansion([], {
      animatedLayout,
      get panelVariant() { return attrs.muted === true ? 'muted' : 'transparent'; },
    });
    const sticky = useTableStickyColumns<Order>({startKeys: ['customer']});
    const scope = '[data-testid="gliding-rows"]';
    return () => {
      const style: CSSProperties = {maxWidth: '640px'};
      if (attrs.themed) style['--color-border'] = 'rgb(37, 99, 235)';
      if (attrs.wideBorder) {
        style['--color-border'] = 'rgb(22, 163, 74)';
        style['--border-width'] = '2px';
      }
      const customCss = [
        attrs.themed ? scope + ' tbody tr:nth-child(3) td { border-bottom-color: rgb(220, 38, 38); }' : '',
        attrs.rowBorder ? scope + ' tr[data-expansion-key="' + sevenOrders[3]!.id + '"] { border-bottom: 3px solid rgb(22, 163, 74); }' : '',
        attrs.edgeBorder === 'tbody' ? scope + ' tbody { border-bottom: 3px solid rgb(22, 163, 74); }' : '',
        attrs.edgeBorder === 'top' ? scope + ' tr[data-expansion-key="' + sevenOrders[4]!.id + '"] td { border-top: 3px solid rgb(22, 163, 74); }' : '',
      ].join('\n');
      return h('div', {ref: containerRef, 'data-testid': 'gliding-rows', style}, [
        customCss.trim() ? h('style', customCss) : null,
        table(sevenOrders, wideColumns, {expansion: plugin, sticky}, {hasHover: true, dividers: attrs.dividers ?? 'rows'}),
        h('p', 'Content after the table glides too.'),
      ]);
    };
  }, {
    props: {themed: false, rowBorder: false, wideBorder: false, edgeBorder: 'none', dividers: 'rows', muted: false},
    argOptions: {edgeBorder: ['none', 'tbody', 'top'], dividers: ['rows', 'columns', 'grid']},
    fullscreenArgs: ['themed', 'rowBorder', 'wideBorder', 'muted'],
    play: replayCellMenus,
  }),
  story('GlidingRowsLongTable', attrs => {
    const containerRef = ref<HTMLDivElement | null>(null);
    const animatedLayout = useAnimatedLayout({containerRef});
    const plugin = expansion([], {get animatedLayout() { return attrs.glide === false ? undefined : animatedLayout; }});
    return () => h('div', {
      ref: containerRef, 'data-testid': 'gliding-rows-long',
      style: {maxWidth: '720px', height: '520px', overflow: 'auto'},
    }, [table(manyOrders, columns, {expansion: plugin})]);
  }, {props: {glide: true}, fullscreenArgs: ['glide'], play: replayClosedCellMenus}),
  story('IconSlotRowHeight', () => () => h(VStack, {gap: 4}, {default: () => themes.map(({label, theme}) =>
    h('div', {key: label, 'data-testid': 'row-expand-' + label}, [
      theme ? h(Theme, {theme}, {default: () => h(SlotTable)}) : h(SlotTable),
    ]),
  )}), {play: replaySlotHeight}),
];

export default fixtures;

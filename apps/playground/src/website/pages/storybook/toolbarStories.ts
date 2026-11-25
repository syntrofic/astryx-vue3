// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, ref, type Component, type CSSProperties, type VNode, type VNodeChild} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button, type ButtonProps} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Layout, LayoutContent, LayoutHeader} from '@syntrofic/core/Layout';
import {MoreMenu} from '@syntrofic/core/MoreMenu';
import {OverflowList} from '@syntrofic/core/OverflowList';
import {Section} from '@syntrofic/core/Section';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Table} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {Toolbar, type ToolbarProps} from '@syntrofic/core/Toolbar';
import {ArchiveBoxIcon, ArrowDownTrayIcon, ArrowLeftIcon, ArrowPathIcon, Cog6ToothIcon,
  FunnelIcon, PlusIcon, TrashIcon} from './toolbarStoryIcons';
import type {Fixture, StoryViewportOption} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';
import {story} from './tableSatelliteStoryHelpers';
import ToolbarStoryTableFilter from './toolbarStoryTableFilter.vue';

const sizes = ['sm', 'md', 'lg'] as const;
const spacing = [0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10];
const toolbarOptions = {
  size: sizes, orientation: ['horizontal', 'vertical'], variant: ['transparent', 'section', 'muted'], gap: spacing,
};
const actions = ['Save', 'Edit', 'Duplicate', 'Share', 'Archive', 'Delete'];
const noop = () => {};
type Lane = () => VNodeChild;
type ToolbarSize = NonNullable<ToolbarProps['size']>;
function tool(label: string, variant: ButtonProps['variant'] = 'primary', props: Partial<ButtonProps> & {key?: string} = {}) {
  return h(Button, {label, variant, ...props});
}
function iconAction(label: string, icon: Component, size = 16, variant: ButtonProps['variant'] = 'ghost', iconOnly = true) {
  return tool(label, variant, {icon: h(icon, {style: {width: size + 'px', height: size + 'px'}}), isIconOnly: iconOnly});
}
function tools(labels: string[], variant: ButtonProps['variant'] = 'ghost') {
  return labels.map(label => tool(label, variant, {key: label}));
}
function toolbar(props: ToolbarProps, start?: Lane, end?: Lane, center?: Lane) {
  return h(Toolbar, props, {...(start ? {start} : {}), ...(end ? {end} : {}), ...(center ? {center} : {})});
}
function box(style: CSSProperties, children: VNode[], testId?: string) {
  return h('div', {style, 'data-testid': testId}, children);
}
function heading(label: string, level: 3 | 4 = 4) {
  return h(Heading, {level}, {default: () => label});
}
function text(label: string) { return h(Text, {type: 'body'}, {default: () => label}); }
function section(label: string) { return h(Section, {}, {default: () => text(label)}); }
function card(children: () => VNodeChild, width?: number, key?: string) {
  return h(Card, {width, key}, {default: children});
}
function badge(label: string | number, variant?: 'info' | 'neutral') {
  return h(Badge, {label, variant});
}
function menu(labels: string[]) { return h(MoreMenu, {items: labels.map(label => ({label, onClick: noop}))}); }
function search(label: string, placeholder: string) {
  return h(TextInput, {label, isLabelHidden: true, placeholder, value: '', onChange: noop});
}
function argsStory(name: string, props: ToolbarProps, start?: Lane, end?: Lane) {
  const args: ToolbarProps = {size: 'md', orientation: 'horizontal', variant: 'transparent', gap: 1, ...props};
  return story(name, attrs => () => toolbar({...args, ...attrs}, start, end), {
    props: {...args}, argOptions: toolbarOptions, fullscreenArgs: ['label'],
  });
}
function example(name: string, title: string | undefined, render: () => VNode, layout?: Fixture['layout']) {
  return story(name, () => render, {title, layout});
}

const wrapViewports = [
  {id: 'toolbarNarrow', label: 'Phone (390 × 640)', width: 390, height: 640},
  {id: 'toolbarWide', label: 'Desktop (1024 × 640)', width: 1024, height: 640},
] satisfies readonly StoryViewportOption[];
const indicatorDesktop = {id: 'indicatorWide', label: 'Desktop (1024 × 768)', width: 1024, height: 768};
const indicatorPhone = {id: 'indicatorNarrow', label: 'Phone (402 × 874)', width: 402, height: 874};

async function settledToolbar(canvas: HTMLElement, signal: AbortSignal, label: string) {
  await canvas.ownerDocument.fonts.ready;
  const view = canvas.ownerDocument.defaultView;
  if (!view) throw new Error('Expected a toolbar canvas window');
  await new Promise<void>(resolve => view.requestAnimationFrame(() => view.requestAnimationFrame(() => resolve())));
  return waitForStoryElement(canvas, signal, () =>
    canvas.querySelector<HTMLElement>(`[role="toolbar"][aria-label="${label}"]`),
  );
}

const replayTwoLane: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const bar = await settledToolbar(canvas, signal, 'Board actions');
  const doc = canvas.ownerDocument;
  const width = doc.defaultView?.innerWidth;
  if (width !== 390 && width !== 1024) return;
  const [start, end] = Array.from(bar.children);
  const heading = start?.querySelector('h1, h2, h3, h4, h5, h6');
  if (!start || !end || !end.lastElementChild || !heading) throw new Error('Expected both toolbar lanes');
  const startBottom = start.getBoundingClientRect().bottom;
  const {top: endTop, right: endRight} = end.getBoundingClientRect();
  const right = bar.getBoundingClientRect().right;
  const headingLines = Math.round(heading.getBoundingClientRect().height / parseFloat(getComputedStyle(heading).lineHeight));
  if (headingLines !== 1 || Math.abs(end.lastElementChild.getBoundingClientRect().right - right) >= 1) {
    throw new Error('Expected a single-line heading and controls flush with the toolbar end');
  }
  if (width === 390) {
    const cut = [start, end].some(lane => Array.from(lane.querySelectorAll('*'))
      .some(part => part.scrollWidth > part.clientWidth + 1));
    if (cut || doc.documentElement.scrollWidth > doc.documentElement.clientWidth ||
      endTop < startBottom || endRight > right + 1) throw new Error('Expected the narrow toolbar to wrap without clipping');
  } else if (endTop >= startBottom) throw new Error('Expected the desktop toolbar to stay on one line');
};

const replayTabIndicator: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const bar = await settledToolbar(canvas, signal, 'Center tab navigation');
  const width = canvas.ownerDocument.defaultView?.innerWidth;
  if (width !== 402 && width !== 1024) return;
  await waitForStoryElement(canvas, signal, () => {
    const indicator = bar.querySelector<HTMLElement>('.astryx-tab-indicator[data-selected]');
    const tab = indicator?.closest<HTMLElement>('.astryx-tab');
    if (!indicator || !tab || getComputedStyle(indicator).opacity === '0') return undefined;
    const gap = indicator.getBoundingClientRect().bottom - tab.getBoundingClientRect().bottom;
    return (width === 1024 ? gap > 2 : Math.abs(gap) <= 2) ? indicator : undefined;
  });
};

function tabList(value: string, onChange: (value: string) => void, label: string) {
  return h(TabList, {value, onChange, 'aria-label': label}, {default: () =>
    ['Overview', 'Analytics', 'Settings'].map(label => h(Tab, {key: label, label, value: label.toLowerCase()})),
  });
}
function tabNavigation(name: string, title: string, position: 'start' | 'center' | 'endOnly') {
  return story(name, () => {
    const tab = ref('overview');
    const tabs = (label: string) => tabList(tab.value, value => { tab.value = value; }, label);
    if (position === 'start') return () => box({display: 'flex', flexDirection: 'column', gap: '24px'}, sizes.map(size =>
      card(() => [
        toolbar({label: `Tab navigation (${size})`, size, dividers: ['bottom']},
          () => tabs(`Tab navigation (${size})`),
          () => [iconAction('Export', ArrowDownTrayIcon), tool('New item')]),
        section(`Content for ${size} size variant`),
      ], undefined, size)));
    return () => card(() => [
      toolbar({label: 'Center tab navigation', dividers: ['bottom']},
        position === 'center' ? () => iconAction('Back', ArrowLeftIcon) : undefined,
        () => tool('New item'), () => tabs('Center tab navigation')),
      section('Content for the center tab navigation'),
    ]);
  }, {
    title,
    ...(position !== 'start' ? {
      play: replayTabIndicator,
      viewportOptions: position === 'center' ? [indicatorPhone, indicatorDesktop] : [indicatorDesktop],
    } : {}),
  });
}
function overflowActions(key?: string) {
  return h(OverflowList, {key, gap: 2, overflowRenderer: items => tool('+' + items.length, 'ghost', {size: 'sm'})}, {
    default: () => actions.map(label => h(Button, {key: label, label, variant: 'ghost', size: 'sm'})),
  });
}

export default [
  argsStory('Default', {label: 'Actions'}, () => tools(['Cut', 'Copy', 'Paste']), () => iconAction('Settings', Cog6ToothIcon)),
  example('ThreeSlot', undefined, () => toolbar({label: 'Document toolbar'},
    () => iconAction('Back', ArrowLeftIcon), () => [tool('Discard', 'secondary'), tool('Save')], () => heading('Q1 Planning Document'))),
  argsStory('StartOnly', {label: 'Bulk actions', size: 'sm'}, () => [badge('3 selected'), ...tools(['Delete', 'Archive'])]),
  argsStory('EndOnly', {label: 'Page actions'}, undefined, () => [tool('Cancel', 'ghost'), tool('Save')]),
  argsStory('Compact', {label: 'Compact toolbar', size: 'sm'}, () => tools(['Cut', 'Copy', 'Paste']), () => iconAction('Settings', Cog6ToothIcon, 14)),
  argsStory('WashVariant', {label: 'Highlighted toolbar', variant: 'muted'}, () => text('3 items selected'), () => tools(['Delete', 'Move'])),
  example('InsideCard', 'Composition: Card Header', () => card(() => [
    toolbar({label: 'User list actions', size: 'sm', dividers: ['bottom']}, () => heading('Users'),
      () => [iconAction('Filter', FunnelIcon), iconAction('Add user', PlusIcon, 16, 'primary')]),
    section('Table rows go here...'),
  ], 600)),
  example('TableToolbar', 'Composition: Table Toolbar', () => box({width: '700px'}, [
    toolbar({label: 'Table filters', size: 'sm'},
      () => [search('Search', 'Search...'), ...tools(['Status', 'Priority', 'Assignee'], 'secondary')],
      () => menu(['Compact view', 'Comfortable view', 'Export CSV'])),
    h(Table, {
      columns: [{key: 'name', header: 'Name'}, {key: 'status', header: 'Status'}, {key: 'priority', header: 'Priority'}],
      data: [
        {name: 'Fix login bug', status: 'Open', priority: 'High'},
        {name: 'Update docs', status: 'In Progress', priority: 'Medium'},
        {name: 'Add tests', status: 'Open', priority: 'Low'},
      ],
    }),
  ])),
  example('PageHeader', 'Composition: Page Header', () => card(() => [
    toolbar({label: 'Page navigation', dividers: ['bottom']}, () => iconAction('Back to projects', ArrowLeftIcon),
      () => [tool('Reset', 'ghost'), tool('Save changes')], () => heading('Project Settings', 3)),
    section('Settings form content...'),
  ])),
  {
    ...example('TwoLaneNarrow', 'Readiness: two lanes on a narrow screen', () => toolbar({label: 'Board actions'},
      () => [heading('Sprint Board', 3), badge(7, 'neutral')],
      () => [...tools(['Sort', 'Filter']), iconAction('Add task', PlusIcon, 16, 'primary', false)]), 'fullscreen'),
    play: replayTwoLane,
    viewportOptions: wrapViewports,
  },
  example('BulkActions', 'Composition: Bulk Selection', () => toolbar({label: 'Bulk actions', size: 'sm', variant: 'muted'},
    () => [badge('5 selected'), iconAction('Delete', TrashIcon), iconAction('Archive', ArchiveBoxIcon)],
    () => tool('Deselect all', 'ghost'))),
  example('StackedToolbars', 'Composition: Stacked Toolbars', () => card(() => [
    toolbar({label: 'Primary actions', size: 'sm', dividers: ['bottom']}, () => heading('Orders'),
      () => [iconAction('Refresh', ArrowPathIcon), iconAction('Export', ArrowDownTrayIcon), tool('New order')]),
    toolbar({label: 'Filters', size: 'sm', variant: 'muted'},
      () => [search('Search orders', 'Search orders...'), ...tools(['Status', 'Date range', 'Customer'], 'secondary')],
      () => tool('Clear filters', 'ghost')),
    section('Order table rows...'),
  ], 700)),
  example('InsideLayout', 'Composition: Inside Layout', () => box({height: '300px', border: '1px solid #e0e0e0', borderRadius: '8px'}, [
    h(Layout, {}, {
      header: () => h(LayoutHeader, {hasDivider: true, padding: 0}, {default: () => toolbar({label: 'App toolbar'},
        () => [heading('Dashboard'), badge('Beta', 'info')],
        () => [tool('Notifications', 'ghost'), menu(['Profile', 'Settings', 'Sign out'])])}),
      content: () => h(LayoutContent, {}, {default: () => text('Dashboard content...')}),
    }),
  ])),
  tabNavigation('WithTabNavigation', 'Composition: Tab Navigation', 'start'),
  tabNavigation('WithCenterTabNavigation', 'Composition: Center Tab Navigation', 'center'),
  tabNavigation('CenterTabNavigationEndOnly', 'Composition: Center Tab Navigation, End Only', 'endOnly'),
  example('OverflowActions', 'Composition: Bulk Selection with Overflow Actions', () => box(
    {width: '480px', maxWidth: '100%', resize: 'horizontal', overflow: 'auto'}, [
      toolbar({label: 'Bulk actions', size: 'sm', variant: 'muted'},
        () => [badge('5 selected'), overflowActions()], () => tool('Clear', 'ghost', {size: 'sm'})),
    ], 'overflow-actions-frame')),
  example('NestedOverflowActions', 'Composition: Nested Overflow Actions', () => box({width: '1280px'}, [
    toolbar({label: 'Bulk actions', size: 'sm'},
      () => h('span', {style: {display: 'flex', alignItems: 'center', gap: '8px'}}, [badge('5 selected'), overflowActions()]),
      () => tool('Clear', 'ghost', {size: 'sm'})),
  ], 'nested-overflow-frame')),
  example('TableFilterTemplate', 'Template: Table Filter', () => box({width: '1280px', maxWidth: '100%'}, [
    h(ToolbarStoryTableFilter),
  ], 'table-filter-frame')),
  example('TwoOverflowLists', 'Composition: Two Overflow Lists', () => box({width: '530px', maxWidth: '100%'}, [
    toolbar({label: 'Two action groups', size: 'sm'}, () => [overflowActions('first'), overflowActions('second')],
      () => tool('Clear', 'ghost', {size: 'sm'})),
  ], 'two-lists-frame')),
] satisfies readonly Fixture[];

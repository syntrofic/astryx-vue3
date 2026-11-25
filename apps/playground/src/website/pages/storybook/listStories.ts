// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, onBeforeUnmount, onMounted, ref, type Component, type VNode, type VNodeChild} from 'vue';
import {createReorderable} from '@syntrofic/core';
import {useAnimatedLayout} from '@syntrofic/core/hooks';
import {Avatar} from '@syntrofic/core/Avatar';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {ContextMenu} from '@syntrofic/core/ContextMenu';
import {Icon} from '@syntrofic/core/Icon';
import {VStack} from '@syntrofic/core/Layout';
import {List, ListItem, type ListItemProps, type ListProps} from '@syntrofic/core/List';
import {createSwipe} from '@syntrofic/core/Swipe';
import {Switch} from '@syntrofic/core/Switch';
import {Heading, Text} from '@syntrofic/core/Text';
import {rtlStyles} from '@syntrofic/core/utils';
import {DocumentIcon, ShieldIcon} from '../../../templates/shared/templateIcons';
import {Cog6ToothIcon} from './breadcrumbStoryIcons';
import {BellIcon} from './selectorStoryIcons';
import {ChevronRightIcon, InboxIcon, PaperAirplaneIcon} from './listStoryIcons';
import type {Fixture} from './storyCatalog';
import {storyButton, waitForStoryElement} from './storyInteractions';
import {story} from './tableSatelliteStoryHelpers';

const noop = () => {};
const edges = ['padded', 'flush', 'outset', 'bleed'] as const;
const commonArgOptions = {density: ['compact', 'balanced', 'spacious'], listStyle: ['none', 'disc', 'decimal', 'circle']};
const argOptions = {...commonArgOptions, edge: edges};
const icon = (component: Component, rtl = false) => h(Icon, {icon: component,
  class: rtl ? rtlStyles.mirror : undefined});
const avatar = (name: string) => h(Avatar, {name, size: 40});
const badge = (label: string) => h(Badge, {label});
const text = (value: string) => h(Text, {type: 'label', size: 'lg'}, {default: () => value});
const button = (label: string, onClick?: () => void) => h(Button, {label, onClick});
const row = (label: string, props: ListItemProps = {}) => h(ListItem, {key: props.itemKey ?? label, label, ...props});
const list = (rows: VNode[], props: ListProps = {}, header?: () => VNodeChild) =>
  h(List, props, {default: () => rows, ...(header ? {header} : {})});
const stack = (gap: 1 | 2 | 3 | 4, children: () => VNodeChild) => h(VStack, {gap}, {default: children});
function example(name: string, render: (props: ListProps) => VNode, props: ListProps = {}) {
  const args = {density: 'balanced', edge: 'padded', listStyle: 'none', hasDividers: false, ...props} satisfies ListProps;
  return story(name, attrs => () => render({...args, ...attrs}), {
    props: args,
    argOptions,
    fullscreenArgs: ['hasDividers', ...(props.start === undefined ? [] : ['start'])],
  });
}
function headingBar(label: string, control: VNode) {
  return h('div', {style: {display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}, [text(label), control]);
}

const touchLabels = ['Row 1', 'Row 2', 'Row 3', 'Row 4'];
function touchTargets(frame: HTMLElement) {
  const origin = frame.getBoundingClientRect();
  const view = frame.ownerDocument.defaultView;
  const bands: {key: string; left: number; top: number; width: number; height: number}[] = [];
  const reach: {label: string; above: number; below: number}[] = [];
  if (!view) return {bands, reach};
  frame.querySelectorAll<HTMLElement>('ul > li').forEach((row, index) => {
    const layer = view.getComputedStyle(row, '::after');
    if (layer.position !== 'absolute') return;
    const style = view.getComputedStyle(row);
    const box = row.getBoundingClientRect();
    const top = box.top + parseFloat(style.borderTopWidth) + parseFloat(layer.top);
    const bottom = box.bottom - parseFloat(style.borderBottomWidth) - parseFloat(layer.bottom);
    const left = box.left + parseFloat(style.borderLeftWidth) + parseFloat(layer.left);
    const right = box.right - parseFloat(style.borderRightWidth) - parseFloat(layer.right);
    if (![top, bottom, left, right].every(Number.isFinite)) return;
    const label = touchLabels[index] ?? `Row ${index + 1}`;
    const half = (value: number) => Math.round(value * 2) / 2;
    reach.push({label, above: half(box.top - top), below: half(bottom - box.bottom)});
    function band(side: string, x1: number, y1: number, x2: number, y2: number) {
      if (x2 - x1 >= 0.5 && y2 - y1 >= 0.5) bands.push({
        key: label + side, left: x1 - origin.left, top: y1 - origin.top, width: x2 - x1, height: y2 - y1,
      });
    }
    band('above', left, top, right, box.top);
    band('below', left, box.bottom, right, bottom);
    band('left', left, box.top, box.left, box.bottom);
    band('right', box.right, box.top, right, box.bottom);
  });
  return {bands, reach};
}
const compactTouchTargets = story('CompactTouchTargets', () => {
  const frame = ref<HTMLElement | null>(null);
  const last = ref('nothing yet');
  const targets = ref<ReturnType<typeof touchTargets>>({bands: [], reach: []});
  let handled = false;
  let cleanup = noop;
  onMounted(() => {
    const el = frame.value;
    const view = el?.ownerDocument.defaultView;
    if (!el || !view) return;
    let pending = 0;
    let verdict = 0;
    const schedule = () => {
      if (pending) return;
      pending = view.requestAnimationFrame(() => { pending = 0; targets.value = touchTargets(el); });
    };
    const mutations = new MutationObserver(schedule);
    const sizes = new ResizeObserver(schedule);
    sizes.observe(el);
    el.querySelectorAll('ul').forEach(list => {
      mutations.observe(list, {attributes: true, attributeFilter: ['style'], subtree: true});
      sizes.observe(list);
    });
    const capture = () => {
      handled = false;
      view.clearTimeout(verdict);
      verdict = view.setTimeout(() => { if (!handled) last.value = 'none'; });
    };
    el.ownerDocument.addEventListener('click', capture, true);
    schedule();
    cleanup = () => {
      view.cancelAnimationFrame(pending);
      view.clearTimeout(verdict);
      mutations.disconnect();
      sizes.disconnect();
      el.ownerDocument.removeEventListener('click', capture, true);
    };
  });
  onBeforeUnmount(() => cleanup());
  const touchRow = (label: string) => row(label, {onClick: () => { handled = true; last.value = label; }});
  return () => stack(4, () => [
    h('div', {'aria-live': 'polite'}, [h(Text, {}, {default: () => 'Last tapped: ' + last.value})]),
    h('div', {ref: frame, style: {position: 'relative', padding: '24px'}}, [
      stack(2, () => [list(touchLabels.slice(0, 2).map(touchRow), {density: 'compact', hasDividers: true}),
        list(touchLabels.slice(2).map(touchRow), {density: 'compact', hasDividers: true})]),
      h('div', {'aria-hidden': 'true', style: {position: 'absolute', inset: 0, pointerEvents: 'none'}},
        targets.value.bands.map(({key, left, top, width, height}) => h('div', {key, style: {
          position: 'absolute', left: left + 'px', top: top + 'px', width: width + 'px', height: height + 'px',
          backgroundImage: 'repeating-linear-gradient(-45deg, color-mix(in srgb, var(--color-accent) 60%, transparent) 0 2px, transparent 2px 5px)',
          outline: '1px solid color-mix(in srgb, var(--color-accent) 80%, transparent)', outlineOffset: '-1px',
        }}))),
    ]),
    stack(1, () => (targets.value.reach.length ? targets.value.reach.map(({label, above, below}) =>
      `${label}: ${above} px above, ${below} px below`) :
      ["No bands with a mouse: a row's target is its own box. Open this story on a touch screen."])
      .map(value => h(Text, {key: value, color: 'secondary'}, {default: () => value}))),
  ]);
});

const forgetSwipe = createSwipe({trailing: [{id: 'forget', label: 'Forget', onActivate: noop}]});
const withEndControls = story('WithEndControls', () => {
  const wifi = ref(true);
  return () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: '4px'}}, [
    list([
      row('Network', {onClick: noop, endContent: icon(ChevronRightIcon, true), swipe: forgetSwipe}),
      row('Wi-Fi', {endContent: h(Switch, {label: 'Wi-Fi', isLabelHidden: true, value: wifi.value, onChange: checked => { wifi.value = checked; }})}),
      row('Bluetooth', {onClick: noop, endContent: icon(ChevronRightIcon, true)}),
    ], {density: 'compact', hasDividers: true},
    () => headingBar('Connections', h(Button, {label: 'Edit', variant: 'ghost', size: 'sm'}))),
    h(Button, {label: 'Load more', variant: 'secondary'}),
  ]);
});
function headerToggle(name: string, flex = false) {
  return story(name, () => {
    const archived = ref(false);
    const content = () => list([
      row('New deployment succeeded', {description: 'Production v2.4.1 deployed', startContent: icon(BellIcon)}),
      row('Security alert', {description: 'Unusual login detected', startContent: icon(ShieldIcon)}),
      ...(archived.value ? [row('Archived: Build completed', {description: 'CI pipeline finished', startContent: icon(Cog6ToothIcon)})] : []),
    ], {hasDividers: true}, () => headingBar('Notifications', h(Switch, {
      label: 'Show archived', value: archived.value, onChange: checked => { archived.value = checked; },
    })));
    return () => flex ? h('div', {style: {display: 'flex', gap: '24px', border: '1px dashed #888', padding: '16px'}}, [
      h('div', {style: {flex: 1}}, [text('Sidebar')]), h('div', {style: {flex: 2}}, [content()]),
    ]) : content();
  });
}

const initial = ['Inbox', 'Sent', 'Drafts', 'Archive', 'Spam', 'Trash'];
function move(rows: string[], key: string, to: number) {
  const next = rows.filter(row => row !== key);
  next.splice(to, 0, key);
  return next;
}
function animated(name: string, withSwipe = false) {
  return story(name, () => {
    const rows = ref([...initial.slice(0, 4), withSwipe ? 'Notes' : 'Spam']);
    const root = ref<HTMLElement | null>(null);
    const animatedLayout = useAnimatedLayout({containerRef: root});
    let next = 1;
    const swipe = createSwipe({trailing: [{
      id: 'delete', label: 'Delete', variant: 'destructive', hasRemoval: true,
      onActivate: ({itemKey}) => { rows.value = rows.value.filter(row => row !== itemKey); },
    }]});
    const folderList = () => list(rows.value.map(label => row(label, {
      itemKey: label, onClick: noop, swipe: withSwipe && label !== 'Notes' ? swipe : undefined,
    })), {animatedLayout, hasDividers: true});
    const first = (label: string) => { if (rows.value.includes(label)) rows.value = move(rows.value, label, 0); };
    return () => h('div', {ref: root}, withSwipe ? [
      folderList(),
      ...['Archive', 'Notes'].map(label => h(Button, {label: `Move ${label} first`, variant: 'secondary', onClick: () => first(label)})),
    ] : [stack(4, () => [
      folderList(), h(Text, {'data-testid': 'after-list'}, {default: () => `${rows.value.length} folders`}),
      button('Insert a row second', () => { rows.value = move(rows.value, `Folder ${next++}`, 1); }),
      button('Remove the second row', () => { rows.value = rows.value.filter((_, index) => index !== 1); }),
      button('Move the last row first', () => { first(rows.value[rows.value.length - 1]!); }),
    ])]);
  });
}
function reorder(name: string, items: string[], pinned: string[] = [], edge?: 'flush', external = false, play?: Fixture['play']) {
  return story(name, () => {
    const rows = ref([...items]);
    const selected = ref('Sent');
    const reorderable = createReorderable({
      onReorder: ({key, to}) => { rows.value = move(rows.value, String(key), to); },
      isReorderable: key => !pinned.includes(String(key)),
    });
    const content = () => list(rows.value.map(label => row(label, {itemKey: label,
      isSelected: external && selected.value === label,
      onClick: external ? () => { selected.value = label; } : undefined,
    })), {edge, hasDividers: true, reorderable});
    return () => external ? stack(2, () => [
      button(`Move ${selected.value}`, () => reorderable.start(selected.value)),
      h(ContextMenu, {label: 'Row actions', items: [{label: `Move ${selected.value}`, onClick: () => reorderable.start(selected.value)}]},
        {default: content}),
    ]) : content();
  }, {play});
}

function rowOrder(canvas: HTMLElement) {
  return Array.from(canvas.querySelectorAll('li[data-astryx-item-key]:not([data-astryx-leaving])'),
    row => row.getAttribute('data-astryx-item-key'));
}

function reorderKey(handle: HTMLElement, key: string) {
  const view = handle.ownerDocument.defaultView;
  if (!view) throw new Error('Expected a reorder canvas window');
  handle.dispatchEvent(new view.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
}

function reorderMode(canvas: HTMLElement, signal: AbortSignal, label: string, active: boolean) {
  return waitForStoryElement(canvas, signal, () => {
    const handle = storyButton(canvas, `Reorder ${label}`);
    return handle?.getAttribute('aria-pressed') === String(active) &&
      canvas.ownerDocument.activeElement === handle ? handle : undefined;
  });
}

function checkOrder(canvas: HTMLElement, signal: AbortSignal, leadingRows: readonly string[]) {
  return waitForStoryElement(canvas, signal, () => {
    const rows = rowOrder(canvas);
    return leadingRows.every((label, index) => rows[index] === label) ? rows : undefined;
  });
}

const replayReorderable: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const handle = await waitForStoryElement(canvas, signal, () => storyButton(canvas, 'Reorder Inbox'));
  handle.focus();
  handle.click();
  const done = await waitForStoryElement(canvas, signal, () => {
    const button = canvas.ownerDocument.querySelector<HTMLButtonElement>('.astryx-list__reorder-hint-done');
    return button?.textContent?.trim() === 'Done' && button.getClientRects().length > 0 ? button : undefined;
  });
  reorderKey(await reorderMode(canvas, signal, 'Inbox', true), 'ArrowDown');
  await checkOrder(canvas, signal, ['Sent', 'Inbox', 'Drafts', 'Archive', 'Spam', 'Trash']);
  reorderKey(await reorderMode(canvas, signal, 'Inbox', true), 'ArrowDown');
  await checkOrder(canvas, signal, ['Sent', 'Drafts', 'Inbox', 'Archive', 'Spam', 'Trash']);
  reorderKey(await reorderMode(canvas, signal, 'Inbox', true), 'Escape');
  await reorderMode(canvas, signal, 'Inbox', false);
  await waitForStoryElement(canvas, signal, () => {
    const regions = canvas.ownerDocument.querySelectorAll('[aria-live], [role="status"]');
    return Array.from(regions).find(region => region.textContent?.includes('Done, Inbox at position 3 of 6'));
  });
  await waitForStoryElement(canvas, signal, () => done.getClientRects().length === 0 ? handle : undefined);
  await checkOrder(canvas, signal, ['Sent', 'Drafts', 'Inbox', 'Archive', 'Spam', 'Trash']);
};

const replayExternalReorder: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const trigger = await waitForStoryElement(canvas, signal, () =>
    Array.from(canvas.querySelectorAll('button')).find(button => button.textContent?.trim() === 'Move Sent'),
  );
  trigger.click();
  reorderKey(await reorderMode(canvas, signal, 'Sent', true), 'ArrowDown');
  await checkOrder(canvas, signal, ['Inbox', 'Drafts', 'Sent', 'Archive', 'Spam', 'Trash']);
  const moveUp = await waitForStoryElement(canvas, signal, () => storyButton(canvas.ownerDocument, 'Move up'));
  moveUp.click();
  await checkOrder(canvas, signal, ['Inbox', 'Sent', 'Drafts', 'Archive', 'Spam', 'Trash']);
  reorderKey(await reorderMode(canvas, signal, 'Sent', true), 'Escape');
  await reorderMode(canvas, signal, 'Sent', false);
};

const replayLongReorder: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const handle = await waitForStoryElement(canvas, signal, () => storyButton(canvas, 'Reorder Item 20'));
  if (rowOrder(canvas).length !== 30 || rowOrder(canvas)[19] !== 'Item 20') {
    throw new Error('Expected Item 20 at position 20 in the long list');
  }
  const row = handle.closest('li');
  row?.scrollIntoView({block: 'end', behavior: 'instant'});
  handle.focus({preventScroll: true});
  handle.click();
  reorderKey(await reorderMode(canvas, signal, 'Item 20', true), 'ArrowDown');
  await waitForStoryElement(canvas, signal, () => rowOrder(canvas)[20] === 'Item 20' ? handle : undefined);
  reorderKey(await reorderMode(canvas, signal, 'Item 20', true), 'Escape');
  await reorderMode(canvas, signal, 'Item 20', false);
};
const actionRows = (labels: string[]) => labels.map(label => row(label, {onClick: noop}));

export default [
  example('Basic', props => list([
    row('Notifications', {description: 'Manage your alerts'}), row('Privacy', {description: 'Control your data'}),
    row('Security', {description: 'Password and 2FA'}),
  ], props)),
  example('WithDividers', props => list([
    row('Notifications', {description: 'Manage your alerts', startContent: icon(BellIcon)}),
    row('Privacy', {description: 'Control your data', startContent: icon(ShieldIcon)}),
    row('General', {description: 'App preferences', startContent: icon(Cog6ToothIcon)}),
  ], props, () => h('strong', 'Settings')), {hasDividers: true}),
  example('Compact', props => list([
    row('Notifications', {onClick: noop, endContent: badge('3')}),
    row('Messages', {onClick: noop, endContent: badge('12')}), row('Settings', {onClick: noop}),
  ], props), {density: 'compact', hasDividers: true}),
  compactTouchTargets,
  example('Spacious', props => list([
    row('Getting Started', {description: 'Learn the basics of our platform'}),
    row('Advanced Topics', {description: 'Deep dive into advanced features'}),
    row('API Reference', {description: 'Complete API documentation'}),
  ], props), {density: 'spacious'}),
  example('Flush', props => h('div', [text('Order items'), list([
    row('Solstice Mug', {description: 'Ceramic, 12 oz'}), row('Meridian Notebook', {description: 'Dot grid, A5'}),
    row('Field Pen', {description: '0.5 mm, black ink'}),
  ], props)]), {edge: 'flush', hasDividers: true}),
  story('EdgeInCard', attrs => () => h('div', {style: {display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '24px'}},
    edges.map(edge => h(Card, {key: edge, 'data-edge': edge}, {default: () => stack(3, () => [
      h(Heading, {level: 3}, {default: () => `edge="${edge}"`}),
      list([row('Ada Lovelace', {description: 'Engineer'}), row('Grace Hopper', {description: 'Admiral'})], {...attrs, edge, hasDividers: true}),
      list([row('Inbox', {onClick: noop, startContent: icon(InboxIcon)}), row('Sent', {onClick: noop, isSelected: true, startContent: icon(PaperAirplaneIcon)})], {...attrs, edge}),
    ])}))), {
    props: {density: 'balanced', listStyle: 'none', hasDividers: false},
    argOptions: commonArgOptions,
    fullscreenArgs: ['hasDividers'],
  }),
  example('Interactive', props => list([
    row('Inbox', {isSelected: true, onClick: noop, startContent: icon(InboxIcon), endContent: icon(ChevronRightIcon, true)}),
    row('Sent', {onClick: noop, startContent: icon(PaperAirplaneIcon), endContent: icon(ChevronRightIcon, true)}),
    row('Drafts', {onClick: noop, startContent: icon(DocumentIcon), endContent: icon(ChevronRightIcon, true)}),
  ], props)),
  example('Links', props => list([
    row('Documentation', {href: '/docs'}), row('GitHub', {href: 'https://github.com', target: '_blank', description: 'View source code'}),
    row('Storybook', {href: '/storybook', description: 'Component playground'}),
  ], props)),
  withEndControls,
  example('OrderedList', props => list([
    row('Install the package', {description: 'npm install @astryxdesign/core'}),
    row('Import components', {description: "import { List } from '@astryxdesign/core'"}),
    row('Start building', {description: 'Use components in your app'}),
  ], props), {listStyle: 'decimal'}),
  example('LongNumberMarkers', props => list([
    'Review the migration before applying it to your project.', 'Check that existing behavior stays unchanged.',
    'Verify that the complete number stays beside its label.',
  ].map(label => row(label, {label: h('span', label)})), props), {listStyle: 'decimal', start: 98}),
  example('NumberedFirstLine', props => list([
    ['A numbered row with a tall avatar and a wrapped first line.', 'Ada Lovelace'],
    ['The number and avatar follow the same first text line.', 'Grace Hopper'],
  ].map(([label, name]) => row(label, {label: h('span', label), align: 'first-line', startContent: avatar(name)})),
  props), {listStyle: 'decimal', start: 9}),
  example('BulletedList', props => list(['Accessible by default', 'Themeable with StyleX', 'Composable and extensible'].map(label => row(label)), props),
    {listStyle: 'disc'}),
  example('DisabledItems', props => list([...actionRows(['Available']), row('Unavailable', {onClick: noop, isDisabled: true}), ...actionRows(['Also Available'])], props)),
  example('WithMedia', props => list([
    row('Alex Johnson', {description: 'Hey, are we still on for lunch tomorrow?', startContent: avatar('Alex Johnson'), onClick: noop, endContent: badge('2')}),
    row('Sam Rivera', {description: 'I pushed the latest changes to the repo', startContent: avatar('Sam Rivera'), onClick: noop}),
    row('Jordan Lee', {description: 'Can you review the design spec when you get a chance?', startContent: avatar('Jordan Lee'), onClick: noop, endContent: badge('5')}),
  ], props), {hasDividers: true}),
  headerToggle('HeaderWithToggle'), headerToggle('HeaderInFlexParent', true),
  animated('AnimatedChanges'), animated('AnimatedChangesSwipe', true),
  reorder('Reorderable', initial, [], undefined, false, replayReorderable),
  reorder('ReorderFlush', initial.slice(0, 4), [], 'flush'),
  reorder('ReorderWithPinnedRows', ['Favorites', 'Inbox', 'Sent', 'All mail', 'Drafts', 'Spam'], ['Favorites', 'All mail']),
  reorder('ReorderFromYourUI', initial, [], undefined, true, replayExternalReorder),
  reorder('ReorderLongList', Array.from({length: 30}, (_, index) => `Item ${index + 1}`), [], undefined, false, replayLongReorder),
] satisfies readonly Fixture[];

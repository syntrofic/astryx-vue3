// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref, shallowRef, type CSSProperties, type VNodeChild} from 'vue';
import {Badge, type BadgeVariant} from '@syntrofic/core/Badge';
import {Button, type ButtonVariant} from '@syntrofic/core/Button';
import {DropdownMenu} from '@syntrofic/core/DropdownMenu';
import {OverflowList, type OverflowItem, type OverflowListProps} from '@syntrofic/core/OverflowList';
import {TextInput} from '@syntrofic/core/TextInput';
import type {Fixture} from './storyCatalog';

const actions = ['Save', 'Edit', 'Duplicate', 'Share', 'Archive', 'Delete'];
const tools = ['Dashboard', 'Analytics', 'Reports', 'Settings', 'Users', 'Billing', 'Integrations'];
const tags = ['React', 'TypeScript', 'StyleX', 'Storybook', 'Vitest', 'Playwright', 'ESLint', 'Prettier', 'Vite', 'pnpm'];
const frame: CSSProperties = {border: '1px dashed #ccc', padding: '8px'};
const resizeFrame: CSSProperties = {resize: 'horizontal', overflow: 'hidden', maxWidth: '100%'};
const row: CSSProperties = {display: 'flex'};
const laterRow: CSSProperties = {...row, marginTop: '8px'};
const button = (label: string, variant?: ButtonVariant, onClick?: () => void) =>
  h(Button, {key: label, label, size: 'sm', variant, onClick});
const badge = (label: string, variant: BadgeVariant = 'info') => h(Badge, {key: label, label, variant});
const count = (items: OverflowItem[]) => button(`+${items.length} more`, 'ghost');
const shortCount = (items: OverflowItem[]) => button(`+${items.length}`, 'ghost');
const badgeCount = (items: OverflowItem[]) => badge(`+${items.length}`, 'neutral');
const textCount = (items: OverflowItem[]) => `+${items.length}`;

function box(style: CSSProperties, children: VNodeChild[], id?: string) {
  return h('div', {style, 'data-testid': id}, children);
}
function list(items: VNodeChild[], props: OverflowListProps = {}) {
  return h(OverflowList, {gap: 2, ...props}, {default: () => items});
}
function buttons(labels: string[], props: OverflowListProps = {}, variants: Partial<Record<string, ButtonVariant>> = {}) {
  return list(labels.map(label => button(label, variants[label])), props);
}
function menu(labels: string[], label: string, onChoose?: (label: string) => void) {
  return h(DropdownMenu, {
    button: {label, variant: 'ghost', size: 'sm'},
    items: labels.map(item => ({label: item, ...(onChoose && {onClick: () => onChoose(item)})})),
  });
}
function actionOverflow(labels: string[], onChoose?: (label: string) => void) {
  return (items: OverflowItem[]) => menu(items.map(({index}) => labels[index]), `+${items.length}`, onChoose);
}

function fixture(name: string, setup: (action: (label: string, value: unknown) => void) => () => VNodeChild): Fixture {
  return {name, view: defineComponent({
    name: `OverflowListStory${name}`, emits: ['action'],
    setup(_, {emit}) { return setup((label, value) => emit('action', label, value)); },
  })};
}
const fixed = (name: string, render: () => VNodeChild) => fixture(name, () => render);

const stories: readonly Fixture[] = [
  fixed('Default', () => box({...frame, maxWidth: '400px'}, [
    buttons(actions.slice(1), {overflowRenderer: count}),
  ])),
  fixed('Resizable', () => box({...frame, ...resizeFrame, width: '500px', minWidth: '100px'}, [
    buttons(tools, {overflowRenderer: count}),
  ])),
  fixed('NoOverflow', () => box({...frame, maxWidth: '600px'}, [
    buttons(['Edit', 'Save'], {overflowRenderer: count}),
  ])),
  fixed('WithBadges', () => box({...frame, resize: 'horizontal', overflow: 'hidden', width: '300px', minWidth: '80px'}, [
    list([
      badge('React'), badge('TypeScript', 'success'), badge('StyleX', 'warning'),
      badge('Storybook', 'neutral'), badge('Vitest', 'error'),
    ], {gap: 1, overflowRenderer: badgeCount}),
  ])),
  fixed('CollapseFromStart', () => box({...frame, maxWidth: '300px'}, [
    buttons(Array.from({length: 5}, (_, i) => `Step ${i + 1}`), {collapseFrom: 'start', overflowRenderer: count}),
  ])),
  fixture('WithDropdownOverflow', action => () => box({...frame, ...resizeFrame, width: '350px', minWidth: '100px'}, [
    buttons(actions, {overflowRenderer: actionOverflow(actions, label => action('action', label))},
      {Save: 'primary', Delete: 'destructive'}),
  ])),
  fixture('WithSiblingElement', () => {
    const search = ref('');
    return () => box({resize: 'horizontal', overflow: 'hidden', ...frame, padding: 0, minWidth: '100px', width: '600px'}, [
      box({...row, flexWrap: 'wrap', alignItems: 'center', gap: '8px', padding: '8px', height: '44px'}, [
        buttons(tools.slice(0, 6), {behavior: 'observeParent', overflowRenderer: count}),
        box({width: '70px', flexShrink: 0}, [h(TextInput, {label: 'Search', isLabelHidden: true,
          placeholder: 'Search...', size: 'sm', value: search.value, onChange: next => { search.value = next; }})]),
      ]),
    ]);
  }),
  fixture('DynamicItems', () => {
    const length = ref(5);
    return () => box({...row, flexDirection: 'column', gap: '16px'}, [
      box({...row, gap: '8px', alignItems: 'center'}, [
        button('Remove', undefined, () => { length.value = Math.max(1, length.value - 1); }),
        button('Add', undefined, () => { length.value += 1; }), h('span', `${length.value} items`),
      ]),
      box({...frame, ...resizeFrame, width: '400px', minWidth: '100px'}, [
        buttons(Array.from({length: length.value}, (_, index) => `Item ${index + 1}`), {overflowRenderer: count}),
      ]),
    ]);
  }),
  fixed('CappedItems', () => box({...frame, maxWidth: '700px'}, [
    buttons(actions, {maxVisibleItems: 3, overflowRenderer: actionOverflow(actions)}),
  ])),
  fixed('MultiRow', () => box({...frame, ...resizeFrame, width: '280px', minWidth: '120px'}, [
    list(tags.map(tag => badge(tag)), {gap: 1, maxRows: 2, overflowRenderer: badgeCount}),
  ])),
  fixed('CappedMultiRow', () => box({...frame, maxWidth: '520px'}, [
    list(tags.slice(0, 8).map(tag => badge(tag)), {gap: 1, maxRows: 2, maxVisibleItems: 5, overflowRenderer: badgeCount}),
  ])),
  fixture('StandingAnchor', () => {
    const labels = ['Rerun', 'Branch', 'Share', 'Export', 'Duplicate'];
    const hidden = shallowRef<OverflowItem[]>([]);
    return () => h('div', {
      style: {...frame, ...resizeFrame, width: '520px', minWidth: '140px'},
      'data-testid': 'standing-anchor', 'data-hidden-count': hidden.value.length,
    }, [box({...row, alignItems: 'center', gap: '8px'}, [
      box({flex: '1 1 auto', minWidth: 0}, [buttons(labels, {onOverflowChange: items => { hidden.value = items; }})]),
      menu([...hidden.value.map(({index}) => labels[index]), 'Rename session', 'Delete session'], 'More'),
    ])]);
  }),
  fixed('ContentSizedParent', () => box({width: '700px', padding: '8px'}, [
    box({display: 'inline-block', verticalAlign: 'top'}, [buttons(actions, {overflowRenderer: shortCount})], 'content-sized'),
    box(laterRow, [buttons(['Go'], {overflowRenderer: count})], 'one-item'),
  ])),
  fixed('CallerLimitedWidth', () => box({width: '700px', padding: '8px'}, [
    ...([
      ['width-set', {width: '200px'}], ['width-capped', {maxWidth: '200px'}],
      ['width-calc', {maxWidth: 'calc(25% + 30px)'}], ['basis-narrow', {flex: '0 0 30px'}],
      ['width-narrow', {width: '30px'}],
    ] as [string, CSSProperties][]).map(([key, style], i) => box(i === 0 ? row : laterRow, [
      buttons(actions, {style, overflowRenderer: shortCount}),
    ], key)),
    box(laterRow, [buttons(actions, {maxVisibleItems: 3, overflowRenderer: shortCount})], 'count-capped'),
  ])),
  fixed('RowWidensAfterFold', () => {
    const labels = Array.from({length: 10}, (_, i) => `A${i + 1}`);
    return box({width: '900px', padding: '8px'}, [
      box(row, [buttons(labels, {collapseFrom: 'start', overflowRenderer: shortCount})], 'from-start'),
      box(laterRow, [buttons(labels, {minVisibleItems: 1, overflowRenderer: shortCount})], 'one-kept'),
      box(laterRow, [buttons(labels, {overflowRenderer: textCount})], 'text-indicator'),
    ], 'widen-frame');
  }),
  fixed('FollowedBySibling', () => box({width: '900px', ...resizeFrame, overflow: 'auto', padding: '8px'}, [
    box({...row, gap: '8px', alignItems: 'center'}, [
      buttons(actions, {overflowRenderer: shortCount}), button('After', 'secondary'),
    ]),
    box({marginTop: '8px'}, [buttons(['Save', 'Edit'])], 'block-parent'),
  ], 'sibling-frame')),
  fixed('ScaledRow', () => box({width: '700px', transform: 'scale(0.5)', transformOrigin: '0 0'}, [
    box(row, [buttons(actions, {overflowRenderer: shortCount})], 'scaled-wide'),
    box({...laterRow, width: '30px'}, [buttons(actions, {overflowRenderer: shortCount})], 'scaled-narrow'),
  ], 'scaled-frame')),
  fixed('WideRow', () => box({width: '1400px', padding: '8px'}, [
    box(row, [buttons(Array.from({length: 14}, (_, i) => `Action ${i + 1}`), {overflowRenderer: shortCount})], 'wide-row'),
  ], 'wide-frame')),
];
export default stories;

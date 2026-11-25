// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type VNodeChild} from 'vue';
import {AvatarGroup, AvatarGroupOverflow, type AvatarGroupProps} from '@syntrofic/core/AvatarGroup';
import {HoverCard} from '@syntrofic/core/HoverCard';
import {StatusDot} from '@syntrofic/core/StatusDot';
import type {Fixture} from './storyCatalog';
import {avatar, column, exampleLink, heading, portrait, sizes, story, users} from './avatarStoryHelpers';

function group(children: VNodeChild[], props: AvatarGroupProps & Record<string, unknown> = {}) {
  return h(AvatarGroup, {size: 'lg', ...props}, {default: () => children});
}

function people(count: number, withImages = true) {
  return users.slice(0, count).map((name, index) => avatar({
    name, key: name, src: withImages ? portrait(index + 1) : undefined,
  }));
}

function overflow(count: number, onClick?: () => void) {
  return h(AvatarGroupOverflow, {count, onClick});
}

function pile(count: number, hidden: number, props: AvatarGroupProps & Record<string, unknown> = {}) {
  return group([...people(count), overflow(hidden)], props);
}

const fixtures: readonly Fixture[] = [
  story('Default', () => group(people(3))),
  story('WithOverflow', () => pile(3, 2)),
  story('ClickableOverflow', record => group([...people(3), overflow(2, () => record('Show all participants'))])),
  story('ServerSideCount', () => pile(3, 44)),
  story('WithStatusDots', () => group(([
    ['Alice', 'success', 'Online'], ['Bob', 'warning', 'Away'], ['Charlie', 'error', 'Offline'],
  ] as const).map(([name, variant, label], index) => avatar({name, src: portrait(index + 1)},
    () => h(StatusDot, {variant, label}),
  )))),
  story('AllSizes', () => column(sizes.map(size => h('div', {key: size}, [heading(size), pile(3, 2, {size})])))),
  story('InitialsFallback', () => group([...people(4, false), overflow(1)])),
  story('SingleAvatar', () => group(people(1))),
  story('LargeOverflowCount', () => pile(3, 999)),
  story('CircleToPill', () => column([
    h('div', [heading('Short count (circle)'), pile(3, 5, {size: 'md'})]),
    h('div', [heading('Long count (pill)'), pile(3, 4912, {size: 'md'})]),
  ])),
  story('ZeroOverflow', () => pile(3, 0)),
  story('NarrowContainer', () => h('div', {style: {width: '120px', border: '1px dashed grey', padding: '8px'}}, [pile(5, 10)])),
  story('ManyAvatars', () => group([
    ...Array.from({length: 10}, (_, index) => avatar({key: index, name: `User ${index + 1}`, src: portrait(index + 1)})),
    overflow(37),
  ], {size: 'md'})),
  story('Interactive', record => group([
    avatar({name: users[0], src: portrait(1), ...exampleLink(record, 'https://example.com/users/alice')}),
    avatar({name: users[1], src: portrait(2), ...exampleLink(record, 'https://example.com/users/bob')}),
    avatar({name: users[2], src: portrait(3), onClick: () => record(`Open ${users[2]}`)}),
    overflow(2, () => record('Show all members')),
  ], {'aria-label': 'Project team'})),
  story('StaticFacepile', () => pile(4, 1)),
  story('WithHoverCards', () => group([
    ...users.slice(0, 4).map((name, index) => h(HoverCard, {key: name, content: name}, {
      default: () => avatar({name, src: portrait(index + 1), tooltip: false}),
    })),
    overflow(1),
  ], {'data-testid': 'avatar-group-hover-cards'})),
  story('RightToLeft', () => h('div', {dir: 'rtl'}, [pile(3, 2, {'data-testid': 'avatar-group-rtl'})])),
  story('StandaloneOverflow', () => overflow(12)),
  story('WrappingLayout', () => h('div', {style: {width: '220px', border: '1px dashed grey', padding: '8px'}}, [
    group([
      ...Array.from({length: 8}, (_, index) => avatar({key: index, name: `User ${index + 1}`, src: portrait(index + 1)})),
      overflow(14),
    ], {size: 'md', xstyle: {flexWrap: 'wrap', rowGap: 'var(--spacing-2)'}}),
  ])),
];

export default fixtures;

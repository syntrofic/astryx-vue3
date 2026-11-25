// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type VNode} from 'vue';
import {AvatarGroup, AvatarGroupOverflow, type AvatarGroupProps} from '@syntrofic/core/AvatarGroup';
import type {Fixture} from './storyCatalog';
import {avatar, column, row, shapes, sizes, story} from './avatarStoryHelpers';

const itemStyle = {display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)'};
const captionStyle = {fontFamily: 'var(--font-family-body)', margin: 0};
function overflow(count: number, onClick?: () => void, text?: string) {
  return h(AvatarGroupOverflow, {count, onClick}, text === undefined ? undefined : {default: () => text});
}

function group(props: AvatarGroupProps, children: VNode[]) {
  return h(AvatarGroup, props, {default: () => children});
}

function example(name: string, count = 2, text?: string, mode?: 'button' | 'standalone' | 'rtl' | 'narrow') {
  return story(name, (record, attrs) => {
    const effectiveCount = typeof attrs.count === 'number' ? attrs.count : count;
    const children = typeof attrs.children === 'string' ? attrs.children : text;
    const content = overflow(effectiveCount, mode === 'button' ? () => record('Click') : undefined, children);
    if (mode === 'standalone') return content;
    const pile = group({size: 'lg'}, [avatar({name: 'Alice'}), avatar({name: 'Bob'}), content]);
    if (mode === 'rtl') return h('div', {dir: 'rtl'}, [pile]);
    if (mode === 'narrow') return h('div', {style: {width: '120px'}}, [pile]);
    return pile;
  }, {props: {count, children: text}, fullscreenArgs: ['count', 'children']});
}

const fixtures: readonly Fixture[] = [
  example('Default'),
  example('Clickable', 2, undefined, 'button'),
  example('CustomContent', 12, '12+'),
  story('AllSizes', () => column(sizes.map(size => h('div', {key: size, style: itemStyle}, [
    h('p', {style: captionStyle}, size), group({size}, [avatar({name: 'Alice'}), overflow(2)]),
  ])))),
  story('AllShapes', () => row(shapes.map(shape => h('div', {key: shape, style: itemStyle}, [
    h('p', {style: captionStyle}, shape), group({size: 'lg', shape}, [avatar({name: 'Alice'}), overflow(2)]),
  ])), {flexWrap: 'wrap'})),
  example('LargeCount', 4912),
  example('ZeroCount', 0),
  example('Standalone', 2, undefined, 'standalone'),
  example('RightToLeft', 2, undefined, 'rtl'),
  example('NarrowContainer', 2, undefined, 'narrow'),
];

export default fixtures;

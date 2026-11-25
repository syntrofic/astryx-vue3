// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Lab/SVGIcon in Astryx Storybook v0.7.17 (MIT).
import {h, ref, type VNode} from 'vue';
import {Button, Heading, HStack, Text, VStack} from '@syntrofic/core';
import {
  WeightedSVGIcon, WeightedIconSprite, weightedStarterIcons, ICON_WEIGHTS,
  bellWeightedIcon, homeWeightedIcon, searchWeightedIcon, settingsWeightedIcon,
  mailWeightedIcon, starWeightedIcon,
  type WeightedIconDef, type WeightedSVGIconProps,
} from '@syntrofic/lab';
import {svgIconStory} from './svgIconStories';
import type {Fixture} from './storyCatalog';

const rowIcons = [bellWeightedIcon, homeWeightedIcon, searchWeightedIcon, settingsWeightedIcon, mailWeightedIcon, starWeightedIcon];
function icon(value: WeightedIconDef, props: Omit<WeightedSVGIconProps, 'icon'> = {}) {
  return h(WeightedSVGIcon, {key: value.name, icon: value, color: 'inherit', ...props});
}
function stack(content: () => VNode[], gap: 3 | 4 = 3) {
  return h(VStack, {gap}, {default: content});
}
const rowStyle = {display: 'flex', gap: '12px', alignItems: 'center'};

const stories: readonly Fixture[] = [
  svgIconStory('WeightedFollowsFontWeight', () => () => stack(() => ICON_WEIGHTS.map(weight =>
    h('div', {key: weight, style: {...rowStyle, fontWeight: weight, fontSize: '20px'}}, [
      h('span', {style: {width: '48px'}}, String(weight)),
      ...rowIcons.map(item => icon(item)),
      h('span', 'Notifications and settings'),
    ])))),
  svgIconStory('WeightedLiveWeight', () => {
    const weight = ref(400);
    return () => stack(() => [
      h('label', {style: rowStyle}, [
        `font-weight ${weight.value}`,
        h('input', {type: 'range', min: 300, max: 700, step: 10, value: weight.value,
          onInput: (event: Event) => {weight.value = Number((event.currentTarget as HTMLInputElement).value);}}),
      ]),
      h('div', {style: {...rowStyle, gap: '16px', fontWeight: weight.value, fontSize: '32px'}}, [
        ...rowIcons.map(item => icon(item, {size: 'lg'})),
        h('span', 'Inbox'),
      ]),
    ], 4);
  }),
  svgIconStory('WeightedInsideAstryxText', () => () => stack(() => [
    ...(['normal', 'medium', 'semibold', 'bold'] as const).map(weight =>
      h(Text, {key: weight, weight}, {default: () => [icon(mailWeightedIcon, {size: 'sm'}), ` ${weight}: 3 unread messages`]})),
    h(HStack, {gap: 2}, {default: () => [
      h(Button, {label: 'Search'}, {icon: () => icon(searchWeightedIcon)}),
      h(Button, {label: 'Settings', variant: 'primary'}, {icon: () => icon(settingsWeightedIcon)}),
    ]}),
  ])),
  svgIconStory('WeightedSprite', () => () => stack(() => [
    h(WeightedIconSprite, {icons: weightedStarterIcons}),
    h(Heading, {level: 3}, {default: () => '200 references to 15 sprite symbols'}),
    h('div', {style: {display: 'grid', gridTemplateColumns: 'repeat(20, 28px)', gap: '4px'}},
      Array.from({length: 200}, (_, i) => h('span', {key: i, style: {fontWeight: ICON_WEIGHTS[i % ICON_WEIGHTS.length]}},
        [icon(weightedStarterIcons[i % weightedStarterIcons.length]!, {sprite: true, size: 'md'})]))),
  ])),
  svgIconStory('WeightedPinnedWeight', () => () => stack(() => [
    h('div', {style: {...rowStyle, fontWeight: 300}}, [
      h('span', 'Light text, icon pinned to 700:'), icon(starWeightedIcon, {weight: 700}),
    ]),
    h('div', {style: {...rowStyle, fontWeight: 700, '--astryx-icon-weight': '300'}}, [
      h('span', 'Bold text, subtree pinned to 300:'), ...rowIcons.map(item => icon(item)),
    ]),
  ])),
];

export default stories;

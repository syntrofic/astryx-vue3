// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Core/Icon in Astryx Storybook v0.7.17 (MIT).
import {defineComponent, h, type VNode} from 'vue';
import {getIconRegistry, HStack, Icon, Text, VStack, type IconName, type IconProps} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';
import {
  BellIcon, CheckCircleIcon, CogIcon, ExclamationTriangleIcon, HeartIcon, HeartIconSolid,
  HomeIcon, InformationCircleIcon, StarIcon, StarIconSolid, UserIcon, XCircleIcon,
} from './iconStoryGlyphs';

const sizes = ['xsm', 'sm', 'md', 'lg'] as const;
const palette = ['blue', 'red', 'green', 'gray', 'cyan', 'teal', 'yellow', 'orange', 'pink', 'purple'] as const;
const colors = ['primary', 'secondary', 'tertiary', 'disabled', 'accent', 'info', 'success', 'error', 'warning', 'inherit', ...palette] as const;

function story(name: string, render: () => VNode): Fixture {
  return {name, view: defineComponent({name: `Icon${name}`, setup: () => render})};
}

function example(name: string, glyph: IconProps['icon'], args: Omit<IconProps, 'icon'>): Fixture {
  return {
    name,
    props: {size: 'md', color: 'inherit', ...args},
    argOptions: {size: sizes, color: colors},
    view: defineComponent({
      name: `Icon${name}`,
      inheritAttrs: false,
      setup: (_, {attrs}) => () => h(Icon, {...attrs, icon: glyph}),
    }),
  };
}

function row(children: VNode[]) {
  return h('div', {style: {display: 'flex', gap: '16px', alignItems: 'center'}}, children);
}

function labelled(icon: IconProps, label: string, gap: 1 | 2 = 1) {
  return h(VStack, {gap, hAlign: 'center'}, {default: () => [
    h(Icon, icon),
    h(Text, {type: 'supporting'}, {default: () => label}),
  ]});
}

const semanticIcons: IconProps[] = [
  {icon: HomeIcon, color: 'primary'}, {icon: UserIcon, color: 'secondary'},
  {icon: CogIcon, color: 'tertiary'}, {icon: BellIcon, color: 'disabled'},
  {icon: HeartIcon, color: 'accent'}, {icon: InformationCircleIcon, color: 'info'},
  {icon: CheckCircleIcon, color: 'success'}, {icon: XCircleIcon, color: 'error'},
  {icon: ExclamationTriangleIcon, color: 'warning'},
];
const builtInNames = Object.keys(getIconRegistry()) as IconName[];

const stories: readonly Fixture[] = [
  example('Default', HomeIcon, {color: 'primary', size: 'md'}),
  story('AccessibleName', () => h(HStack, {gap: 6, vAlign: 'center'}, {default: () => [
    labelled({icon: CheckCircleIcon, color: 'success', size: 'lg', label: 'Completed'}, 'Meaningful (label="Completed")', 2),
    labelled({icon: HomeIcon, color: 'secondary', size: 'lg'}, 'Decorative (no label)', 2),
  ]})),
  example('Primary', HomeIcon, {color: 'primary'}),
  example('Secondary', HomeIcon, {color: 'secondary'}),
  example('Accent', HeartIcon, {color: 'accent'}),
  example('Positive', CheckCircleIcon, {color: 'success'}),
  example('Negative', XCircleIcon, {color: 'error'}),
  example('Warning', ExclamationTriangleIcon, {color: 'warning'}),
  example('ExtraSmall', StarIcon, {size: 'xsm'}),
  example('Small', StarIcon, {size: 'sm'}),
  example('Medium', StarIcon, {size: 'md'}),
  example('Large', StarIcon, {size: 'lg'}),
  example('SolidIcon', HeartIconSolid, {color: 'error', size: 'lg'}),
  story('AllColors', () => row(semanticIcons.map(props => h(Icon, props)))),
  story('AllSizes', () => row(sizes.map(size => h(Icon, {icon: StarIcon, size})))),
  story('OutlineVsSolid', () => row([
    {icon: HeartIcon, color: 'error', label: 'Outline'},
    {icon: HeartIconSolid, color: 'error', label: 'Solid'},
    {icon: StarIcon, color: 'warning', label: 'Outline'},
    {icon: StarIconSolid, color: 'warning', label: 'Solid'},
  ].map(({icon, color, label}) => h('div', {style: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px',
  }}, [
    h(Icon, {icon, color: color as IconProps['color'], size: 'lg'}),
    h('span', {style: {fontSize: '12px', color: 'var(--color-text-secondary)'}}, label),
  ])))),
  story('InheritColor', () => row([
    {icon: HomeIcon, color: 'blue', label: 'Blue text'},
    {icon: CheckCircleIcon, color: 'green', label: 'Green text'},
    {icon: XCircleIcon, color: 'error', label: 'Red text'},
  ].map(({icon, color, label}) => h('span', {style: {
    color: `var(--color-text-${color})`, display: 'flex', alignItems: 'center', gap: '4px',
  }}, [h(Icon, {icon, color: 'inherit', size: 'sm'}), label])))),
  story('NonSemanticColors', () => h(HStack, {gap: 4, wrap: 'wrap'}, {
    default: () => palette.map(color => labelled({icon: StarIcon, color}, color)),
  })),
  story('SemanticNames', () => h(VStack, {gap: 6}, {default: () => [
    h(HStack, {gap: 4, vAlign: 'center'}, {default: () => sizes.map(size => h(Icon, {icon: 'check', size}))}),
    h(HStack, {gap: 4, wrap: 'wrap'}, {
      default: () => builtInNames.map(name => labelled({icon: name, color: 'secondary'}, name)),
    }),
  ]})),
];
export default stories;

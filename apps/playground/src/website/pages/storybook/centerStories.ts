// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type CSSProperties, type VNodeChild} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {Center, type CenterProps} from '@syntrofic/core/Center';
import {Icon} from '@syntrofic/core/Icon';
import {Section} from '@syntrofic/core/Section';
import {Text} from '@syntrofic/core/Text';
import {CheckCircleIcon} from './centerMetadataStoryIcons';
import type {Fixture} from './storyCatalog';

const boxStyle: CSSProperties = {
  backgroundColor: 'var(--color-background-blue)', color: 'var(--color-text-blue)',
  border: '1px solid var(--color-border-blue)', paddingBlock: 'var(--spacing-4)',
  paddingInline: 'var(--spacing-6)', borderRadius: 'var(--radius-element)', fontWeight: 500,
};
const iconStyle: CSSProperties = {
  backgroundColor: 'var(--color-background-blue)', color: 'var(--color-text-blue)',
  padding: 'var(--spacing-2)', borderRadius: 'var(--radius-element)',
};
const outline: CSSProperties = {border: '1px dashed var(--color-border-gray)', borderRadius: 'var(--radius-element)'};
const spacing = ['unset', 0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10];
const paddingDefaults = {
  padding: 'unset', paddingInline: 'unset', paddingInlineStart: 'unset', paddingInlineEnd: 'unset',
  paddingBlock: 'unset', paddingBlockStart: 'unset', paddingBlockEnd: 'unset',
};
const spacingMappings = Object.fromEntries(Object.keys(paddingDefaults).map(key => [
  key, (value: unknown) => value === 'unset' ? undefined : value,
]));
function dimension(value: unknown) {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return /^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(trimmed) ? Number(trimmed) : trimmed;
}
const argOptions = {
  axis: ['both', 'horizontal', 'vertical'], padding: spacing, paddingInline: spacing,
  paddingInlineStart: spacing, paddingInlineEnd: spacing, paddingBlock: spacing,
  paddingBlockStart: spacing, paddingBlockEnd: spacing,
};
const box = (text: string) => h('div', {style: boxStyle}, text);
const section = (content: VNodeChild, width?: '100%') => h(Section, {variant: 'muted', width}, () => content);
const card = (children: VNodeChild) => h(Card, null, () => children);
const center = (props: CenterProps, children: VNodeChild) => h(Center, props, () => children);
const icon = (size: 'sm' | 'lg') => h(Icon, {icon: CheckCircleIcon, size});

function fixture(name: string, props: CenterProps, render: (args: CenterProps) => VNodeChild): Fixture {
  const defaults = {
    ...paddingDefaults, axis: 'both', isInline: false, ...props,
    width: props.width == null ? '' : String(props.width),
    height: props.height == null ? '' : String(props.height),
  };
  return {
    name, props: defaults, argOptions,
    argMappings: {...spacingMappings, width: dimension, height: dimension},
    fullscreenArgs: ['width', 'height', 'isInline'],
    view: defineComponent({
      name: `CenterStory${name}`, inheritAttrs: false,
      setup(_, {attrs}) { return () => render({...props, ...attrs}); },
    }),
  };
}

const stories: readonly Fixture[] = [
  fixture('Default', {axis: 'both', width: '100%', height: 200}, args => section(center(args, box('Centered Content')), '100%')),
  fixture('HorizontalOnly', {axis: 'horizontal', width: '100%'}, args => section(center(args, box('Horizontal Center')), '100%')),
  fixture('VerticalOnly', {axis: 'vertical', width: '100%', height: 150}, args => section(center(args, box('Vertical Center')), '100%')),
  fixture('FullSize', {axis: 'both', width: '100%', height: 300}, args => section(center(args, box('Full Width, Fixed Height')))),
  fixture('Inline', {isInline: true}, args => section(card(h(Text, {type: 'body'}, () => [
    'Text with inline centered icon: ', center({...args, xstyle: iconStyle}, icon('sm')), ' and more text after.',
  ])))),
  fixture('WithIcon', {axis: 'both', width: 300, height: 200}, args =>
    section(center(args, h('div', {style: iconStyle}, [icon('lg')])))),
  fixture('InsideACard', {height: 150}, args => section(card(center(args, box('Centered in Card'))))),
  fixture('Padding', {axis: 'both', width: '100%', height: 200, padding: 4}, args =>
    section(center({...args, xstyle: outline}, h('div', {style: {width: '100%', height: '100%'}},
      [box('Inset by padding on the spacing scale')])), '100%')),
  fixture('PaddingPerEdge', {axis: 'both', width: '100%', height: 200, padding: 6, paddingBlockEnd: 0, paddingInlineStart: 2}, args =>
    section(center({...args, xstyle: outline}, h('div', {style: {width: '100%', height: '100%'}},
      [box('Roomy above, flush below — only the block-end edge moved')])), '100%')),
  {name: 'AllAxisModes', view: defineComponent({setup: () => () => section(h('div', {style: {display: 'flex', flexDirection: 'column', gap: 'var(--spacing-6)'}}, [
    card([h(Text, {type: 'supporting', display: 'block'}, () => 'axis: both (default)'),
      center({axis: 'both', width: 300, height: 150}, box('Both Axes'))]),
    card([h(Text, {type: 'supporting', display: 'block'}, () => 'axis: horizontal'),
      center({axis: 'horizontal', width: 300}, box('Horizontal Only'))]),
    card([h(Text, {type: 'supporting', display: 'block'}, () => 'axis: vertical'),
      center({axis: 'vertical', height: 150}, box('Vertical Only'))]),
  ]))})},
];
export default stories;

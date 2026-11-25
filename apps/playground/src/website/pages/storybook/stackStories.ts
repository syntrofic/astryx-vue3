// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type CSSProperties, type VNode, type VNodeChild} from 'vue';
import {Stack, StackItem, type StackAlignment, type StackItemProps, type StackProps} from '@syntrofic/core/Stack';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';

const spacing = [0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10] as const;
const insets = ['unset', ...spacing] as const;
const paddingDefaults = {
  padding: 'unset', paddingInline: 'unset', paddingInlineStart: 'unset', paddingInlineEnd: 'unset',
  paddingBlock: 'unset', paddingBlockStart: 'unset', paddingBlockEnd: 'unset',
};
const argMappings = Object.fromEntries(Object.keys(paddingDefaults).map(key => [
  key, (value: unknown) => value === 'unset' ? undefined : value,
]));
const alignment = ['start', 'center', 'end', 'stretch', 'between', 'around', 'evenly'] as const;
const controls = {
  direction: ['horizontal', 'vertical'], gap: spacing, padding: insets,
  paddingInline: insets, paddingInlineStart: insets, paddingInlineEnd: insets,
  paddingBlock: insets, paddingBlockStart: insets, paddingBlockEnd: insets,
  hAlign: alignment, vAlign: alignment, wrap: ['nowrap', 'wrap', 'wrap-reverse'],
} as const;
const heading = {margin: '0 0 var(--spacing-2)', fontFamily: 'var(--font-family-body)'};
const column = {display: 'flex', flexDirection: 'column', gap: 'var(--spacing-6)'} as const;
const row = {display: 'flex', gap: 'var(--spacing-6)'};
const background = {backgroundColor: 'var(--color-background-body)'};
const boxTones = ['blue', 'gray', 'green', 'purple', 'orange'] as const;
type BoxTone = (typeof boxTones)[number];

function box(content: string | VNodeChild[], color: BoxTone = 'blue') {
  return h('div', {style: {
    backgroundColor: `var(--color-background-${color})`, color: `var(--color-text-${color})`,
    border: `1px solid var(--color-border-${color})`, paddingBlock: 'var(--spacing-4)',
    paddingInline: 'var(--spacing-6)', borderRadius: 'var(--radius-element)',
    fontWeight: 500, height: '100%', boxSizing: 'border-box',
  }}, content);
}
function frame(width?: number, height?: number, hasPadding = false): CSSProperties {
  return {
    ...background,
    width: width === undefined ? undefined : width + 'px',
    height: height === undefined ? undefined : height + 'px',
    padding: hasPadding ? 'var(--spacing-2)' : undefined,
  };
}
function stack(props: StackProps & Record<string, unknown>, content: () => VNode[]) {
  return h(Stack, props, {default: content});
}
function item(content: string, color: BoxTone, props: StackItemProps) {
  return h(StackItem, {...props}, {default: () => box(content, color)});
}
function section(title: string, contents: VNode) {
  return h('div', {key: title}, [h('h4', {style: heading}, title), contents]);
}
function basic(
  name: string, props: StackProps & Record<string, unknown>, count = 3, style?: CSSProperties,
) {
  const defaults: StackProps & Record<string, unknown> = {
    direction: 'vertical', wrap: 'nowrap', isScrollable: false,
    hAlign: props.direction === 'horizontal' ? 'start' : 'stretch',
    vAlign: props.direction === 'horizontal' ? 'stretch' : 'start',
    ...props,
  };
  return story(name, attrs => () => stack({...defaults, ...attrs, xstyle: style}, () => Array.from(
    {length: count}, (_, index) => box('Item ' + (index + 1)),
  )), {
    props: {...paddingDefaults, ...defaults}, argOptions: controls, argMappings,
    fullscreenArgs: [
      'height', 'isScrollable',
      ...['tabindex', 'role', 'aria-label'].filter(key => Object.hasOwn(props, key)),
    ],
  });
}
function fixed(name: string, render: () => VNode) {
  return story(name, () => render);
}
function header(content: string, width?: number) {
  return stack({direction: 'horizontal', gap: 2, xstyle: frame(width, undefined, true)}, () => [
    item('Logo', 'gray', {size: 'static'}), item(content, 'blue', {size: 'fill'}), item('Actions', 'gray', {size: 'static'}),
  ]);
}
function sidebar(width?: number) {
  return stack({direction: 'horizontal', gap: 2, xstyle: frame(width, 200, true)}, () => [
    item('Sidebar', 'gray', {size: 'static', xstyle: {width: '150px'}}),
    item('Main Content', 'blue', {size: 'fill'}),
  ]);
}

const horizontalMain: StackAlignment[] = ['start', 'center', 'end', 'between', 'evenly'];
const crossAxis: StackAlignment[] = ['start', 'center', 'end', 'stretch'];

export default [
  basic('Default', {gap: 2}),
  basic('Horizontal', {direction: 'horizontal', gap: 2}),
  basic('Vertical', {direction: 'vertical', gap: 4}),
  fixed('HorizontalAlignments', () => h('div', {style: column}, horizontalMain.map(hAlign =>
    section('hAlign: ' + hAlign + (hAlign === 'start' ? ' (default)' : ''),
      stack({direction: 'horizontal', gap: 2, hAlign, xstyle: frame(600, undefined, true)}, () =>
        ['A', 'B', 'C'].map(label => box(label))))))),
  fixed('HorizontalCrossAxisAlignment', () => h('div', {style: column}, crossAxis.map(vAlign =>
    section('vAlign: ' + vAlign + (vAlign === 'stretch' ? ' (default)' : ''),
      stack({direction: 'horizontal', gap: 2, vAlign, xstyle: frame(undefined, 80)}, () =>
        [box('A'), box(['B', h('br'), 'B']), box('C')]))))),
  fixed('VerticalAlignments', () => h('div', {style: row}, crossAxis.map(hAlign =>
    section('direction="vertical", hAlign: ' + hAlign,
      stack({direction: 'vertical', gap: 2, hAlign, xstyle: frame(150, undefined, true)}, () =>
        ['A', 'BB', 'CCC'].map(label => box(label))))))),
  basic('Wrapping', {direction: 'horizontal', gap: 2, wrap: 'wrap'}, 5, frame(300, undefined, true)),
  fixed('StackItemFillSize', () => stack({direction: 'horizontal', gap: 2, xstyle: frame(500, undefined, true)}, () => [
    item('Static', 'gray', {size: 'static'}), item('Fill (grows to fill remaining space)', 'blue', {size: 'fill'}),
    item('Static', 'gray', {size: 'static'}),
  ])),
  fixed('StackItemEqualFill', () => section('Equal Fill (1:1:1)',
    stack({direction: 'horizontal', gap: 2, xstyle: frame(500, undefined, true)}, () => [
      item('fill', 'blue', {size: 'fill'}), item('fill', 'green', {size: 'fill'}), item('fill', 'purple', {size: 'fill'}),
    ]))),
  fixed('StackItemCrossAlignSelf', () => stack({direction: 'horizontal', gap: 2, xstyle: frame(undefined, 150, true)}, () => [
    item('start', 'blue', {crossAlignSelf: 'start'}), item('center', 'green', {crossAlignSelf: 'center'}),
    item('end', 'purple', {crossAlignSelf: 'end'}), item('stretch', 'orange', {crossAlignSelf: 'stretch'}),
  ])),
  fixed('HeaderLayout', () => header('Navigation', 600)),
  fixed('SidebarLayout', () => sidebar(600)),
  fixed('PageLayout', () => stack({direction: 'vertical', gap: 2, xstyle: {width: '600px'}}, () => [
    header('Navigation'), sidebar(),
  ])),
  basic('Padding', {gap: 2, padding: 4}, 3, background),
  basic('PaddingPerAxis', {gap: 2, paddingInline: 6, paddingBlock: 2}, 3, background),
  basic('PaddingPerEdge', {gap: 2, padding: 6, paddingBlockStart: 1, paddingInlineEnd: 2}, 3, background),
  basic('Scrollable', {gap: 2, padding: 2, isScrollable: true, height: 160,
    tabindex: 0, role: 'region', 'aria-label': 'Scrollable stack'}, 12, background),
] satisfies readonly Fixture[];

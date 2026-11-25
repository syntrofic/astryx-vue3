// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type PropType, type VNodeChild} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {Divider, type DividerProps} from '@syntrofic/core/Divider';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {Section} from '@syntrofic/core/Section';
import {Text} from '@syntrofic/core/Text';
import type {Fixture} from './storyCatalog';

function text(value: string, type: 'body' | 'label' | 'supporting' = 'body') {
  return h(Text, {type}, {default: () => value});
}

function section(children: () => VNodeChild) {
  return h(Section, {variant: 'muted'}, {default: children});
}

function verticalCard(left: string, right: string, props: DividerProps) {
  return h(Card, {height: 200}, {default: () => h(HStack, {gap: 4, xstyle: {height: '100%'}}, {
    default: () => [text(left), h(Divider, props), text(right)],
  })});
}

function card(children: () => VNodeChild) {
  return h(Card, null, {default: () => h(VStack, {gap: 3}, {default: children})});
}

function examples(children: () => VNodeChild[]) {
  return section(() => h('div', {
    style: {display: 'flex', flexDirection: 'column', gap: 'var(--spacing-6)'},
  }, children()));
}

const orientations = ['horizontal', 'vertical'] as const;
const variants = ['subtle', 'strong'] as const;

function adjustable(
  name: string,
  initial: DividerProps,
  render: (props: DividerProps) => VNodeChild,
): Fixture {
  return {
    name,
    props: {orientation: 'horizontal', variant: 'subtle', label: '', isFullBleed: false, ...initial},
    argOptions: {orientation: orientations, variant: variants},
    fullscreenArgs: ['label', 'isFullBleed'],
    view: defineComponent({
      props: {
        orientation: String as PropType<DividerProps['orientation']>,
        variant: String as PropType<DividerProps['variant']>,
        label: String,
        isFullBleed: Boolean,
      },
      setup: props => () => section(() => render(props)),
    }),
  };
}

function between(props: DividerProps) {
  return card(() => [text('Content above'), h(Divider, props), text('Content below')]);
}

const stories: readonly Fixture[] = [
  adjustable('Default', {}, between),
  adjustable('WithLabel', {label: 'or'}, between),
  {name: 'Variants', view: () => examples(() => [
    card(() => [text('Subtle (default)', 'supporting'), h(Divider, {variant: 'subtle'})]),
    card(() => [text('Strong', 'supporting'), h(Divider, {variant: 'strong'})]),
  ])},
  {name: 'FullBleed', view: () => examples(() => [
    card(() => [
      text('Normal divider', 'label'), text('The divider respects container padding.'),
      h(Divider), text('Content below the divider.'),
    ]),
    card(() => [
      text('Full bleed divider', 'label'), text('The divider extends to container edges.'),
      h(Divider, {isFullBleed: true}), text('Content below the divider.'),
    ]),
  ])},
  adjustable('Vertical', {orientation: 'vertical'}, props => verticalCard('Left content', 'Right content', props)),
  adjustable('VerticalWithLabel', {orientation: 'vertical', label: 'OR'}, props => verticalCard('Option A', 'Option B', props)),
  {name: 'InCard', view: () => section(() => card(() => [
    text('Card Title', 'label'), h(Divider),
    text('This demonstrates how a divider can be used to separate content sections within a card or panel.'),
    h(Divider, {label: 'More Info'}), text('Additional details can appear below a labeled divider.', 'supporting'),
  ]))},
  {name: 'NumericLabel', view: () => examples(() => [
    card(() => [text('Horizontal numeric label', 'supporting'), h(Divider, {label: 0})]),
    verticalCard('Start', 'End', {orientation: 'vertical', label: 0}),
  ])},
  {name: 'FullBleedVertical', view: () => section(() => verticalCard('Left content', 'Right content', {
    orientation: 'vertical', isFullBleed: true,
  }))},
];

export default stories;

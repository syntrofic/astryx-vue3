// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Core/InfoTip in Astryx Storybook v0.7.17 (MIT).
import {defineComponent, h, type VNode} from 'vue';
import {HStack, InfoTip, List, ListItem, Text, type InfoTipProps} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

const rollingAverage = '30-day rolling average, recomputed nightly.';
function story(name: string, render: () => VNode): Fixture {
  return {name, view: defineComponent({name: `InfoTip${name}`, setup: () => render})};
}
function paddedRow(gap: 1 | 4, items: () => VNode[]) {
  return h('div', {style: {padding: '100px'}}, [
    h(HStack, {gap, vAlign: 'center'}, {default: items}),
  ]);
}
function nextToLabel() {
  return paddedRow(1, () => [
    h(Text, null, {default: () => 'Rolling average'}),
    h(InfoTip, {content: rollingAverage, label: 'About this metric'}),
  ]);
}
function listItem(label: string, tip: InfoTipProps) {
  return h(ListItem, {label}, {end: () => h(InfoTip, tip)});
}

const stories: readonly Fixture[] = [
  {
    name: 'Default',
    view: InfoTip,
    props: {content: 'Editors can change this field; viewers cannot.', size: 'sm'},
    argOptions: {size: ['xsm', 'sm', 'md', 'lg']},
    fullscreenArgs: ['content'],
  },
  story('NextToALabel', nextToLabel),
  story('Touch', nextToLabel),
  story('Sizes', () => paddedRow(4, () => [
    h(InfoTip, {content: 'Extra small', size: 'xsm'}),
    h(InfoTip, {content: 'Small (default)', size: 'sm'}),
    h(InfoTip, {content: 'Medium', size: 'md'}),
    h(InfoTip, {content: 'Large', size: 'lg'}),
  ])),
  story('InADividedList', () => h('div', {style: {maxWidth: '360px'}}, [
    h(List, {hasDividers: true}, {default: () => [
      listItem('Rolling average', {content: rollingAverage, label: 'About rolling average'}),
      listItem('Peak', {content: 'The highest daily value this month.', label: 'About peak'}),
    ]}),
  ])),
];
export default stories;

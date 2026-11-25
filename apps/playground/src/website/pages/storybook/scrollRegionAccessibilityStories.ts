// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type VNodeChild} from 'vue';
import {Layout, LayoutContent, LayoutPanel, StackItem, VStack} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

const marker = {'data-scroll-region': ''};
const labels = Array.from({length: 40}, (_, index) => `Line ${index + 1}`);

function lines(list = false) {
  return labels.map(label => h(list ? 'li' : 'p', {key: label}, [h('button', {type: 'button'}, label)]));
}

function story(name: string, render: () => VNodeChild): Fixture {
  return {name, layout: 'padded', view: defineComponent({name, setup: () => render})};
}

function layout(content: () => VNodeChild, start?: () => VNodeChild) {
  return h('div', {style: {height: '240px'}}, [h(Layout, null, {content, start})]);
}

function stack(isScrollable: boolean, list = false) {
  return h(VStack, {height: 240}, {default: () => h(StackItem, {
    ...marker, as: list ? 'ul' : undefined, size: 'fill', isScrollable,
  }, {default: () => lines(list)})});
}

export default [
  story('ContentScrolls', () => layout(() => h(LayoutContent, marker, {default: () => lines()}))),
  story('ContentFits', () => layout(() => h(LayoutContent, marker, {default: () => 'Line 1'}))),
  story('ContentLabelled', () => layout(() => h(LayoutContent, {...marker, label: 'Messages'}, {default: () => lines()}))),
  story('ContentMain', () => layout(() => h(LayoutContent, {...marker, role: 'main'}, {default: () => lines()}))),
  story('PanelScrolls', () => layout(
    () => h(LayoutContent, null, {default: () => 'Line 1'}),
    () => h(LayoutPanel, {...marker, hasDivider: true}, {default: () => lines()}),
  )),
  story('StackItemScrolls', () => stack(true)),
  story('StackItemListScrolls', () => stack(true, true)),
  story('StackItemStatic', () => stack(false)),
] satisfies readonly Fixture[];

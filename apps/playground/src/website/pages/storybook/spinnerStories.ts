// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type VNode, type VNodeChild} from 'vue';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {Spinner} from '@syntrofic/core/Spinner';
import {Text} from '@syntrofic/core/Text';
import {Theme, defineTheme} from '@syntrofic/core/theme';
import type {Fixture} from './storyCatalog';
import ActivityIndicator from './spinnerStoryActivityIndicator.vue';

const sizes = ['sm', 'md', 'lg', 'xl'] as const;
const shades = ['default', 'onMedia', 'subtle', 'inherit'] as const;

const themedGeometry = defineTheme({
  name: 'spinner-themed-geometry',
  components: {
    spinner: {
      'size:sm': {'--spinner-diameter': '1rem', '--spinner-stroke-width': '0.125rem'},
      'size:md': {'--spinner-diameter': '1.5rem', '--spinner-stroke-width': '0.25rem'},
      'size:lg': {'--spinner-diameter': '2rem', '--spinner-stroke-width': '0.3125rem'},
      'size:xl': {'--spinner-diameter': 'calc(2rem + 8px)', '--spinner-stroke-width': '0.375rem'},
    },
  },
});

const themedHairline = defineTheme({
  name: 'spinner-themed-hairline',
  components: {
    spinner: {
      'size:xl': {'--spinner-stroke-width': '1px'},
      base: {'--spinner-track-color': 'transparent'},
    },
  },
});

const themedColor = defineTheme({
  name: 'spinner-themed-color',
  components: {
    spinner: {
      base: {'--spinner-color': 'var(--color-text-blue)', '--spinner-track-color': 'var(--color-background-blue)'},
      'shade:subtle': {'--spinner-track-color': 'transparent'},
    },
  },
});

function fixture(name: string, render: () => VNode, title?: string): Fixture {
  return {name, title, view: defineComponent({name, setup: () => render})};
}

function supporting(label: string) {
  return h(Text, {type: 'supporting', color: 'secondary'}, {default: () => label});
}

function sizesRow() {
  return h(HStack, {gap: 4, vAlign: 'center'}, {
    default: () => sizes.map(size => h(Spinner, {size, key: size})),
  });
}

function themedExample(label: string, theme: ReturnType<typeof defineTheme>, render: () => VNode) {
  return h(VStack, {gap: 2}, {default: () => [
    supporting(label),
    h(Theme, {theme, mode: 'light'}, {default: render}),
  ]});
}

function narrowExample(label: string, width: number, render: () => VNodeChild[]) {
  return h(VStack, {gap: 1, hAlign: 'start'}, {default: () => [
    supporting(label),
    h('div', {style: {
      display: 'flex', alignItems: 'center', gap: '8px', width: width + 'px',
      border: '1px dashed #b0b0b0', padding: '4px',
    }}, render()),
  ]});
}

const fixtures: readonly Fixture[] = [
  {name: 'Default', view: Spinner, props: {size: 'md', shade: 'default'}, argOptions: {size: sizes, shade: shades}},
  fixture('Sizes', sizesRow),
  fixture('Shades', () => h(HStack, {gap: 4, vAlign: 'center'}, {default: () => [
    h(Spinner, {shade: 'default'}),
    h('div', {style: {backgroundColor: '#1a1a2e', padding: '16px', borderRadius: '8px'}}, [
      h(Spinner, {shade: 'onMedia'}),
    ]),
  ]})),
  fixture('WithLabel', () => h(HStack, {gap: 8, vAlign: 'start'}, {default: () => [
    h(Spinner, {size: 'lg', label: 'Loading...'}),
    h(Spinner, {size: 'lg', 'aria-label': 'Fetching data'}, {
      label: () => h(VStack, {gap: 0, hAlign: 'center'}, {default: () => [
        h(Text, {type: 'body', weight: 'bold'}, {default: () => 'Fetching data'}),
        supporting('This may take a moment'),
      ]}),
    }),
  ]})),
  fixture('ThemedGeometry', () => themedExample(
    'Themed — rem and calc() diameters; the box tracks the ring', themedGeometry, sizesRow,
  ), 'Themed Geometry (per size)'),
  fixture('ThemedColor', () => themedExample(
    'Themed — blue arc and wash; the subtle shade drops its track (the `Shades` story above is the untinted reference — see the note on `ThemedGeometry` for why it cannot sit in this story)',
    themedColor,
    () => h(HStack, {gap: 4, vAlign: 'center'}, {default: () => [
      h(Spinner, {size: 'xl'}), h(Spinner, {size: 'xl', shade: 'subtle'}),
    ]}),
  ), 'Themed Color (per shade)'),
  fixture('ThemedHairlineStroke', () => themedExample(
    'Themed — a 1px hairline stroke over a transparent track', themedHairline, () => h(Spinner, {size: 'xl'}),
  ), 'Themed Hairline Stroke'),
  fixture('NarrowFlexHost', () => h(VStack, {gap: 4, hAlign: 'start'}, {default: () => [
    narrowExample('Label beside it, in a 140px row', 140, () => [
      h(Spinner, {size: 'md'}),
      h(Text, {type: 'body'}, {default: () => 'Uploading attachments…'}),
    ]),
    narrowExample('Beside a sibling that keeps its width (flex: 1 0 100px)', 120, () => [
      h(Spinner, {size: 'lg'}),
      h('div', {style: {flex: '1 0 100px', height: '8px', background: '#e0e0e0'}}),
    ]),
    narrowExample('Host narrower than the spinner outright (16px)', 16, () => [h(Spinner, {size: 'xl'})]),
  ]})),
  fixture('IOSStyleActivityIndicator', () => h(HStack, {gap: 6, vAlign: 'center'}, {default: () => [
    h(ActivityIndicator), h(ActivityIndicator, {size: 'large'}),
  ]}), 'iOS-style activity indicator (composed)'),
];

export default fixtures;

// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type VNode} from 'vue';
import {StatusDot, type StatusDotVariant} from '@syntrofic/core/StatusDot';
import type {Fixture} from './storyCatalog';

const variants = ['success', 'warning', 'error', 'accent', 'neutral'] as const;
const indicators = [['success', 'Online'], ['warning', 'Away'], ['error', 'Offline'], ['neutral', 'Unknown']] as const;
const labels = ['Positive', 'Warning', 'Negative', 'Info', 'Neutral'] as const;

function row(children: VNode[], gap = '8px') {
  return h('div', {style: {display: 'flex', gap, alignItems: 'center'}}, children);
}

function diamond() {
  return h('svg', {viewBox: '0 0 8 8', width: 8, height: 8, 'aria-hidden': 'true'}, [
    h('rect', {x: 2.4, y: 2.4, width: 3.2, height: 3.2, fill: 'currentColor', transform: 'rotate(45 4 4)'}),
  ]);
}

function iconDot(variant: StatusDotVariant, label: string) {
  return h(StatusDot, {variant, label}, {icon: diamond});
}

function story(name: string, render: () => VNode): Fixture {
  return {name, view: defineComponent({name: `StatusDot${name}Story`, setup: () => render})};
}

const stories: readonly Fixture[] = [
  {name: 'Default', props: {variant: 'success', label: 'Online', isPulsing: false, tooltip: undefined},
    argOptions: {variant: variants}, fullscreenArgs: ['label', 'isPulsing', 'tooltip']},
  story('Variants', () => row(variants.map((variant, index) => h(StatusDot, {
    key: variant, variant, label: labels[index] ?? '',
  })))),
  story('Pulsing', () => row([
    h(StatusDot, {variant: 'success', label: 'Live', isPulsing: true}),
    h(StatusDot, {variant: 'warning', label: 'Processing', isPulsing: true}),
    h(StatusDot, {variant: 'error', label: 'Error', isPulsing: true}),
  ])),
  story('StatusIndicators', () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: '8px'}},
    indicators.map(([variant, label]) => row([h(StatusDot, {variant, label}), h('span', label)])),
  )),
  story('WithTooltip', () => row(indicators.map(([variant, label]) => h(StatusDot, {
    key: variant, variant, label, tooltip: label,
  })), '16px')),
  story('WithIcon', () => row([
    iconDot('success', 'Verified'),
    iconDot('accent', 'Featured'),
    h('span', {style: {fontSize: '11px'}}, 'icon carries the status as a shape'),
  ], '24px')),
];

export default stories;

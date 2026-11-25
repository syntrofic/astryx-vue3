// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Core/ProgressBar in Astryx Storybook v0.7.17 (MIT).

import {defineComponent, h, type CSSProperties, type VNodeChild} from 'vue';
import {ProgressBar, type ProgressBarMark, type ProgressBarProps} from '@syntrofic/core/ProgressBar';
import type {Fixture} from './storyCatalog';

const variants = ['accent', 'success', 'warning', 'error', 'neutral'] as const;
const labels = ['Accent', 'Success', 'Warning', 'Error', 'Neutral'];
const values = [60, 80, 50, 92, 35];
const controls = {variant: variants};
const stack: CSSProperties = {display: 'flex', flexDirection: 'column', gap: '16px', width: '300px', maxWidth: '100%'};
const markStack: CSSProperties = {...stack, width: '320px'};
const markHeading: CSSProperties = {
  font: '600 12px/1.4 system-ui, sans-serif', textTransform: 'uppercase',
  letterSpacing: '0.06em', opacity: 0.6, marginBlockEnd: '-4px',
};
const marks: ReadonlyArray<ProgressBarMark> = [
  {value: 30, label: 'Mark at 30'}, {value: 85, label: 'Mark at 85'},
];

const bar = (props: ProgressBarProps) => h(ProgressBar, {...props});
const formatGigabytes = (value: number, max: number) => `${value} GB / ${max} GB`;
function args(name: string, props: ProgressBarProps): Fixture {
  return {
    name,
    view: ProgressBar,
    props: {value: 0, max: 100, isLabelHidden: false, hasValueLabel: false, variant: 'accent',
      isDisabled: false, isIndeterminate: false, ...props},
    argOptions: controls,
    fullscreenArgs: ['value', 'max', 'label', 'isLabelHidden', 'hasValueLabel', 'isDisabled', 'isIndeterminate'],
  };
}
function composition(name: string, render: () => VNodeChild, title?: string): Fixture {
  return {name, title, view: defineComponent({name: `ProgressBar${name}`, setup: () => render})};
}

const stories: readonly Fixture[] = [
  args('Default', {value: 60, label: 'Progress'}),
  args('WithValueLabel', {value: 75, label: 'Storage used', hasValueLabel: true}),
  args('CustomFormat', {value: 3.2, max: 5, label: 'Disk usage', hasValueLabel: true, formatValueLabel: formatGigabytes}),
  composition('Variants', () => h('div', {style: stack}, variants.map((variant, index) =>
    bar({variant, label: labels[index]!, value: values[index], hasValueLabel: true})))),
  composition('Disabled', () => h('div', {style: stack}, [
    bar({value: 30, label: 'Upload canceled', isDisabled: true, hasValueLabel: true}),
    bar({isIndeterminate: true, label: 'Processing disabled', isDisabled: true}),
  ])),
  composition('ComposedWithDescription', () => h('div', {style: {width: '300px', maxWidth: '100%'}}, [
    bar({value: 40, max: 100, label: 'Download progress', hasValueLabel: true}),
    h('div', {style: {fontSize: '12px', color: 'var(--color-text-secondary)', marginTop: '4px'}},
      '40 MB / 100 MB downloaded'),
  ]), 'Composed: with description'),
  args('HiddenLabel', {value: 50, label: 'Loading progress', isLabelHidden: true}),
  args('HiddenLabelWithValue', {value: 75, label: 'Upload', isLabelHidden: true, hasValueLabel: true}),
  args('Empty', {value: 0, label: 'Not started', hasValueLabel: true}),
  args('Full', {value: 100, label: 'Complete', hasValueLabel: true, variant: 'success'}),
  args('Indeterminate', {isIndeterminate: true, label: 'Loading...'}),
  args('IndeterminateHiddenLabel', {isIndeterminate: true, label: 'Loading', isLabelHidden: true}),
  composition('IndeterminateVariants', () => h('div', {style: stack}, variants.map((variant, index) =>
    bar({isIndeterminate: true, label: labels[index]!, variant})))),
  args('WithTargetMark', {value: 45, label: 'Fundraiser', hasValueLabel: true, marks: [{value: 80, label: 'Goal'}]}),
  args('WithMultipleMarks', {value: 55, label: 'Quarterly milestones', hasValueLabel: true, marks: [
    {value: 25, label: 'Q1 target'}, {value: 50, label: 'Q2 target'}, {value: 80, label: 'Stretch goal'},
  ]}),
  args('ProgressPastMark', {value: 92, label: 'Budget used', hasValueLabel: true, variant: 'warning',
    marks: [{value: 75, label: 'Budget cap'}]}),
  composition('MarksAcrossVariants', () => h('div', {style: {...markStack, gap: '28px'}}, [
    h('div', {style: markStack}, [
      h('div', {style: markHeading}, 'Semantic variants — 60% filled'),
      ...variants.map(variant => bar({label: variant, variant, value: 60, hasValueLabel: true, marks})),
      bar({value: 60, isDisabled: true, label: 'disabled', hasValueLabel: true, marks}),
    ]),
    h('div', {style: markStack}, [
      h('div', {style: markHeading}, 'Fill extremes'),
      bar({value: 0, label: '0% — every mark on the track', hasValueLabel: true, marks}),
      bar({value: 100, label: '100% — every mark on the fill', hasValueLabel: true, marks}),
      bar({value: 30, label: '30% — a mark exactly at the fill edge', hasValueLabel: true, marks}),
    ]),
    h('div', {style: markStack}, [
      h('div', {style: markHeading}, 'Indeterminate — marks are ignored'),
      bar({isIndeterminate: true, label: 'indeterminate', marks}),
    ]),
  ])),
  composition('ThemedMarks', () => h('div', {style: {width: '320px', maxWidth: '100%'}}, [
    h('style', `@layer astryx-theme {
      .themed-marks-demo .astryx-progress-bar-mark {
        background-color: red;
        --_progressbar-mark-width: 3px;
        --_progressbar-mark-height: 14px;
      }
    }`),
    h('div', {class: 'themed-marks-demo'}, [
      bar({value: 55, label: 'Themed target marks', hasValueLabel: true, marks: [
        {value: 25, label: 'Lower bound'}, {value: 80, label: 'Upper bound'},
      ]}),
    ]),
  ])),
];

export default stories;

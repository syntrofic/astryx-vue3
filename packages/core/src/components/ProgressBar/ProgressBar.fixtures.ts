// Copyright (c) Meta Platforms, Inc. and affiliates.
// ProgressBar parity fixtures（parity-dom 的输入；每个枚举值 + 每个条件分支至少一例）。

/**
 * @file ProgressBar.fixtures.ts
 * @output ProgressBar 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs ProgressBar` 的输入。
 *
 * 覆盖：确定模式（默认 / 中间值 / hasValueLabel / isLabelHidden 双分支 / isDisabled）、
 * 5 个变体、不确定模式（+ reduced-motion 分支由 CSS 断言）、marks（填充内 / 裸轨道 /
 * 两端 / 禁用降档 / 过滤非有限值）、max=0 与非有限值归一化、className/data-testid 透传。
 * `formatValueLabel` 是函数，不可 JSON 化，由单测覆盖。
 */

import type {ProgressBarVariant} from './ProgressBar.types';

/** 官方 ProgressBarVariantMap 的 5 个变体（顺序与 index.ts 一致）。 */
export const PROGRESS_BAR_VARIANTS: readonly ProgressBarVariant[] = [
  'accent',
  'success',
  'warning',
  'neutral',
  'error',
];

export const fixtures = [
  {name: 'default', props: {label: 'Progress'}},
  {name: 'value-75', props: {value: 75, label: 'Upload'}},
  {name: 'value-0', props: {value: 0, label: 'Zero'}},
  {name: 'value-max', props: {value: 100, label: 'Done'}},
  {name: 'max-5-value-3.2-hasValueLabel', props: {value: 3.2, max: 5, label: 'Disk', hasValueLabel: true}},
  {name: 'hasValueLabel', props: {value: 40, label: 'Progress', hasValueLabel: true}},
  {name: 'isLabelHidden', props: {value: 40, label: 'Hidden', isLabelHidden: true}},
  {
    name: 'isLabelHidden-hasValueLabel',
    props: {value: 40, label: 'Hidden but value', isLabelHidden: true, hasValueLabel: true},
  },
  {name: 'isDisabled', props: {value: 30, label: 'Disabled', isDisabled: true, hasValueLabel: true}},
  ...PROGRESS_BAR_VARIANTS.map(variant => ({
    name: `variant-${variant}`,
    props: {value: 60, label: 'Variant', variant},
  })),
  {name: 'indeterminate', props: {label: 'Loading', isIndeterminate: true}},
  {
    name: 'indeterminate-neutral',
    props: {label: 'Busy', isIndeterminate: true, variant: 'neutral'},
  },
  {
    name: 'indeterminate-with-value-ignored',
    props: {label: 'Busy', isIndeterminate: true, value: 80, hasValueLabel: true},
  },
  {
    name: 'marks',
    props: {value: 45, label: 'Fundraiser', marks: [{value: 80, label: 'Goal'}]},
  },
  {
    name: 'marks-on-fill-and-track',
    props: {
      value: 50,
      label: 'Quarters',
      marks: [
        {value: 0, label: 'Start'},
        {value: 25, label: 'Q1'},
        {value: 75, label: 'Q3'},
        {value: 100, label: 'Goal'},
      ],
    },
  },
  {
    name: 'marks-disabled',
    props: {
      value: 20,
      label: 'Canceled',
      isDisabled: true,
      marks: [{value: 50, label: 'Half'}],
    },
  },
  {
    name: 'marks-non-finite-filtered',
    props: {
      value: 30,
      label: 'Filtered',
      marks: [
        {value: 0, label: 'Start'},
        {value: 100, label: 'Goal'},
      ],
    },
  },
  {name: 'max-0', props: {value: 5, max: 0, label: 'Zero max'}},
  {
    name: 'data-testid-class-name',
    props: {value: 20, label: 'Meta', 'data-testid': 'progress', className: 'consumer-class'},
  },
] as const;

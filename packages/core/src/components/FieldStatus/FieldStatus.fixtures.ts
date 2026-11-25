// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file FieldStatus.fixtures.ts
 * @output `fixtures` —— parity:dom 的输入（React 官方 / Vue 版共用同一份）
 * @position L2 一致性校验数据：覆盖 type 三个枚举值 × variant 两个分支 + 默认值。
 */

import type {FieldStatusVariant} from './FieldStatus.types';
import type {InputStatusType} from '../Field/types';

export interface FieldStatusFixture {
  name: string;
  props: {
    type: InputStatusType;
    message: string;
    variant?: FieldStatusVariant;
  };
}

export const fixtures: readonly FieldStatusFixture[] = [
  {
    name: 'default-attached-error',
    props: {type: 'error', message: 'This field is required'},
  },
  {
    name: 'attached-warning',
    props: {type: 'warning', message: 'This will be visible to others'},
  },
  {
    name: 'attached-success',
    props: {type: 'success', message: 'Saved'},
  },
  {
    name: 'detached-error',
    props: {type: 'error', message: 'This field is required', variant: 'detached'},
  },
  {
    name: 'detached-warning',
    props: {
      type: 'warning',
      message: 'This will be visible to others',
      variant: 'detached',
    },
  },
  {
    name: 'detached-success',
    props: {type: 'success', message: 'Saved', variant: 'detached'},
  },
  {
    name: 'deprecated-tooltip-variant',
    props: {type: 'error', message: 'Deprecated tooltip variant', variant: 'tooltip'},
  },
  {
    name: 'attached-long-message',
    props: {
      type: 'error',
      message:
        'This value is too long and must wrap inside the field instead of painting past its edges',
    },
  },
];

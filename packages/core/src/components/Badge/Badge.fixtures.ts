// Copyright (c) Meta Platforms, Inc. and affiliates.
// Badge parity fixtures（parity-dom 的输入；每个枚举值 + 每个条件分支至少一例）。

/**
 * @file Badge.fixtures.ts
 * @output Badge 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs Badge` 的输入。
 *
 * 覆盖：
 * - 默认分支（variant 省略 → data-variant="neutral"）；
 * - 全部 14 个内置变体（5 语义 + 9 颜色）；
 * - 字符串标签（title + dir="ltr"）、数字标签（title="3"）、空标签（无 title、不撑高）；
 * - 强 RTL 标签（不输出 dir）；
 * - icon 字符串（官方 ReactNode，字符串可直接走 props 参与 parity）；
 * - className 透传（fixtures 的 className 会被 harness 映射成 Vue 的 class）。
 *
 * 注意：富 ReactNode（Element）无法 JSON 序列化，`icon` 的元素形态与富标签插槽
 * 由 `Badge.test.ts` 覆盖。
 */

import type {BadgeVariant} from './Badge.types';

/** 官方 index.ts 的 14 个内置变体（顺序与 BadgeVariantMap 一致）。 */
export const BADGE_VARIANTS: readonly BadgeVariant[] = [
  'neutral',
  'info',
  'success',
  'warning',
  'error',
  'blue',
  'cyan',
  'green',
  'orange',
  'pink',
  'purple',
  'red',
  'teal',
  'yellow',
];

export const fixtures = [
  {name: 'default', props: {label: 'Active'}},
  ...BADGE_VARIANTS.map(variant => ({
    name: `variant-${variant}`,
    props: {variant, label: 'Label'},
  })),
  {name: 'number-label', props: {label: 3, variant: 'error'}},
  {name: 'empty-label', props: {label: '', variant: 'info'}},
  {name: 'rtl-label', props: {label: 'مرحبا', variant: 'teal'}},
  {name: 'bidi-weak-label', props: {label: '+3', variant: 'pink'}},
  {name: 'icon-string', props: {label: 'Done', variant: 'success', icon: '✓'}},
  {name: 'class-name', props: {label: 'Tag', variant: 'blue', className: 'consumer-class'}},
] as const;

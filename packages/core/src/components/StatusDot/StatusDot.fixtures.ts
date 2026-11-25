// Copyright (c) Meta Platforms, Inc. and affiliates.
// StatusDot parity fixtures（parity-dom 的输入；每个枚举值 + 每个条件分支至少一例）。

/**
 * @file StatusDot.fixtures.ts
 * @output StatusDot 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs StatusDot` 的输入。
 *
 * 覆盖：5 个变体、默认脉冲关闭 / 开启、tooltip 分支（官方 Tooltip 的
 * display:contents 锚点 + 空 `<template>` 占位）、字符串 icon（ReactNode 字符串）、
 * className 透传。元素图标由单测覆盖。
 */

import type {StatusDotVariant} from './StatusDot.types';

/** 官方 StatusDotVariantMap 的 5 个变体（顺序与 index.ts 一致）。 */
export const STATUS_DOT_VARIANTS: readonly StatusDotVariant[] = [
  'success',
  'warning',
  'error',
  'accent',
  'neutral',
];

export const fixtures = [
  ...STATUS_DOT_VARIANTS.map(variant => ({
    name: `variant-${variant}`,
    props: {variant, label: 'Status'},
  })),
  {name: 'default-pulsing-false', props: {variant: 'success', label: 'Online', isPulsing: false}},
  {name: 'pulsing', props: {variant: 'warning', label: 'Away', isPulsing: true}},
  {name: 'pulsing-accent', props: {variant: 'accent', label: 'Live', isPulsing: true}},
  {name: 'tooltip', props: {variant: 'accent', label: 'Live', tooltip: 'Live now'}},
  {
    name: 'pulsing-with-tooltip',
    props: {variant: 'error', label: 'Down', isPulsing: true, tooltip: 'Service is down'},
  },
  {name: 'icon-string', props: {variant: 'success', label: 'Verified', icon: '✓'}},
  {name: 'class-name', props: {variant: 'neutral', label: 'Idle', className: 'consumer-class'}},
] as const;

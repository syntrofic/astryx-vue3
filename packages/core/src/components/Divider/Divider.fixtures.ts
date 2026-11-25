// Copyright (c) Meta Platforms, Inc. and affiliates.
// Divider parity fixtures（parity-dom 的输入；每个枚举值 / 条件分支至少一例）。

/**
 * @file Divider.fixtures.ts
 * @output Divider 的 parity fixtures
 * @position `pnpm parity:dom -- Divider` 的输入。
 *
 * 注意：`label` 是 ReactNode；fixtures 只用可 JSON 序列化的字符串/数字，
 * 覆盖官方的 `isRenderable` 分支（'' 不渲染、0 渲染）。
 */
export const fixtures = [
  {name: 'default', props: {}},
  {name: 'orientation-vertical', props: {orientation: 'vertical'}},
  {name: 'variant-strong', props: {variant: 'strong'}},
  {name: 'variant-subtle', props: {variant: 'subtle'}},
  {name: 'label-text', props: {label: 'or'}},
  {name: 'label-zero', props: {label: 0}},
  {name: 'label-empty-string', props: {label: ''}},
  {name: 'label-and-strong', props: {label: 'or', variant: 'strong'}},
  {name: 'vertical-label', props: {orientation: 'vertical', label: 'or'}},
  {name: 'full-bleed-horizontal', props: {isFullBleed: true}},
  {
    name: 'full-bleed-vertical',
    props: {orientation: 'vertical', isFullBleed: true},
  },
  {
    name: 'full-bleed-label',
    props: {isFullBleed: true, label: 'and'},
  },
] as const;

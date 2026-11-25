// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file CommandPaletteInput.fixtures.ts
 * @output CommandPaletteInput 的 parity:dom 输入（独立使用，无面板 context）
 * @position 覆盖默认 / 占位文案 / label / 关闭自动聚焦 / endContent / 受控值 / className。
 */

export const fixtures = [
  {name: 'default', props: {}},
  {
    name: 'placeholder-custom',
    props: {placeholder: 'Search files…'},
  },
  {
    name: 'label-custom',
    props: {placeholder: 'Search', label: 'Search files'},
  },
  {
    name: 'aria-label',
    props: {'aria-label': 'Find a command'},
  },
  {
    name: 'no-autofocus',
    props: {hasAutoFocus: false},
  },
  {
    name: 'end-content',
    props: {endContent: '\u2318K'},
  },
  {
    name: 'controlled-value',
    props: {value: 'home', placeholder: 'Search…'},
  },
  {
    name: 'class-name',
    props: {className: 'consumer-input', placeholder: 'Search…'},
  },
] as const;

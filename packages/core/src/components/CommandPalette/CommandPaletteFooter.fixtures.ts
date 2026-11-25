// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file CommandPaletteFooter.fixtures.ts
 * @output CommandPaletteFooter 的 parity:dom 输入
 * @position 覆盖默认键盘提示（Kbd）+ 自定义 children + className。
 */

export const fixtures = [
  {name: 'default', props: {}},
  {
    name: 'custom-children',
    props: {},
    slots: {default: 'Type to filter available commands.'},
  },
  {
    name: 'class-name',
    props: {className: 'consumer-footer'},
  },
] as const;

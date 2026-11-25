// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file CommandPaletteItem.fixtures.ts
 * @output CommandPaletteItem 的 parity:dom 输入（独立使用，无面板 context）
 * @position 覆盖默认 / 高亮 / 选中 / 禁用 / 选中+高亮 / id / className。
 *
 * 独立使用时条目没有 combobox context：`aria-selected` 恒输出（"true"/"false"）、
 * `aria-disabled` 仅禁用时输出、`data-value` 恒输出、主题状态由 data-* 反射。
 */

const TEXT = {tag: 'span', slots: {default: 'Settings'}};

export const fixtures = [
  {name: 'default', props: {value: 'settings'}, slots: {default: TEXT}},
  {
    name: 'highlighted',
    props: {value: 'settings', isHighlighted: true},
    slots: {default: TEXT},
  },
  {
    name: 'selected',
    props: {value: 'settings', isSelected: true},
    slots: {default: TEXT},
  },
  {
    name: 'disabled',
    props: {value: 'settings', isDisabled: true},
    slots: {default: TEXT},
  },
  {
    name: 'highlighted-selected',
    props: {value: 'settings', isHighlighted: true, isSelected: true},
    slots: {default: TEXT},
  },
  {
    name: 'string-children',
    props: {value: 'go-home'},
    slots: {default: 'Go home'},
  },
  {
    name: 'id-and-class',
    props: {value: 'settings', id: 'settings-option', className: 'consumer-row'},
    slots: {default: TEXT},
  },
] as const;

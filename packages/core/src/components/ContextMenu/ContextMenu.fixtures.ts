// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file ContextMenu.fixtures.ts
 * @output parity:dom 输入
 * @position 覆盖：数据模式默认 / triggerAs=span / 禁用 / 菜单宽度 / 复合模式 /
 *   调用方 className。trigger 区域内容用元素 schema（同一解释器渲染两侧）。
 */

export interface ContextMenuFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

const items = [
  {label: 'Cut'},
  {label: 'Copy'},
  {type: 'divider'},
  {label: 'Paste', isDisabled: true},
];

export const fixtures: readonly ContextMenuFixture[] = [
  {
    name: 'default',
    props: {items},
    slots: {default: {tag: 'div', slots: {default: 'Right-click this area'}}},
  },
  {
    name: 'trigger-as-span',
    props: {items, triggerAs: 'span'},
    slots: {default: 'inline trigger'},
  },
  {
    name: 'disabled',
    props: {items, isDisabled: true},
    slots: {default: {tag: 'div', slots: {default: 'Area'}}},
  },
  {
    name: 'menu-width',
    props: {items, menuWidth: 240},
    slots: {default: {tag: 'div', slots: {default: 'Area'}}},
  },
  {
    name: 'size-sm',
    props: {items, size: 'sm'},
    slots: {default: {tag: 'div', slots: {default: 'Area'}}},
  },
  {
    name: 'label',
    props: {items, label: 'Row actions'},
    slots: {default: {tag: 'div', slots: {default: 'Area'}}},
  },
  {
    name: 'compound',
    props: {menuContent: 'Compound menu'},
    slots: {default: {tag: 'div', slots: {default: 'Area'}}},
  },
  {
    name: 'className',
    props: {items, className: 'my-context-menu'},
    slots: {default: {tag: 'div', slots: {default: 'Area'}}},
  },
];

// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file CommandPaletteList.fixtures.ts
 * @output CommandPaletteList 的 parity:dom 输入（独立组合：恒为 listbox）
 * @position 覆盖默认 label / 自定义 label / className / 子内容。
 *
 * 子元素用元素 schema（可 JSON 序列化）：官方 List 的 children 是 ReactNode，
 * parity harness 在两侧用同一套 schema 渲染，因此这里用普通 `role=option` div
 * 表达条目结构；真实组合（CommandPaletteItem / Group）由组件单测覆盖。
 */

const option = (value: string, label: string) => ({
  tag: 'div',
  attrs: {role: 'option', 'data-value': value},
  slots: {default: label},
});

export const fixtures = [
  {
    name: 'default',
    props: {},
    slots: {default: [option('home', 'Home')]},
  },
  {
    name: 'label-custom',
    props: {label: 'Quick actions'},
    slots: {default: [option('a', 'Alpha'), option('b', 'Beta')]},
  },
  {
    name: 'class-name',
    props: {className: 'consumer-list'},
    slots: {default: [option('home', 'Home')]},
  },
] as const;

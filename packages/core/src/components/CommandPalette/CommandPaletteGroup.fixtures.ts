// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file CommandPaletteGroup.fixtures.ts
 * @output CommandPaletteGroup 的 parity:dom 输入
 * @position 覆盖默认标题 / 中文标题 / 子内容 / className。
 *
 * 官方 Group 的 DOM：`<div role="group" aria-label=heading>` +
 * `<div aria-hidden="true" class="…-group-heading">heading</div>` + children。
 */

const option = (value: string, label: string) => ({
  tag: 'div',
  attrs: {role: 'option', 'data-value': value},
  slots: {default: label},
});

export const fixtures = [
  {
    name: 'default',
    props: {heading: 'Navigation'},
    slots: {default: [option('home', 'Home')]},
  },
  {
    name: 'multi-children',
    props: {heading: 'Actions'},
    slots: {default: [option('new', 'New file'), option('open', 'Open file')]},
  },
  {
    name: 'unicode-heading',
    props: {heading: '导航'},
    slots: {default: [option('home', 'Home')]},
  },
  {
    name: 'class-name',
    props: {heading: 'Navigation', className: 'consumer-group'},
    slots: {default: [option('home', 'Home')]},
  },
] as const;

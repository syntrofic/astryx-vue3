// Copyright (c) Meta Platforms, Inc. and affiliates.
// CollapsibleGroup parity fixtures（parity-dom 的输入）。

/**
 * @file CollapsibleGroup.fixtures.ts
 * @output CollapsibleGroup 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs CollapsibleGroup` 的输入。
 *
 * 覆盖：默认（**不渲染 wrapper**，只输出 children）、hasDividers（wrapper +
 * data-density=balanced）、hasDividers + density 三档、hasDividers=false +
 * density（无 wrapper，density 只进上下文）、single / multiple 模式、受控 value、
 * className / data-testid（wrapper 模式合并）。
 *
 * 说明：官方 items 的 group chrome（data-divided / data-density）需要真实的
 * Collapsible 子树才能观测，fixtures schema 只支持原生标签；那部分由
 * CollapsibleGroup.test.ts 覆盖。
 */

export const fixtures = [
  {
    name: 'default-no-wrapper',
    props: {},
    slots: {default: {tag: 'div', attrs: {class: 'item'}, slots: {default: 'A'}}},
  },
  {
    name: 'multiple-no-wrapper',
    props: {type: 'multiple', defaultValue: ['a', 'b']},
    slots: {default: {tag: 'div', attrs: {class: 'item'}, slots: {default: 'A'}}},
  },
  {
    name: 'controlled-single-no-wrapper',
    props: {type: 'single', value: 'a'},
    slots: {default: {tag: 'div', attrs: {class: 'item'}, slots: {default: 'A'}}},
  },
  {
    name: 'has-dividers-default-density',
    props: {hasDividers: true},
    slots: {default: {tag: 'div', attrs: {class: 'item'}, slots: {default: 'A'}}},
  },
  {
    name: 'has-dividers-density-compact',
    props: {hasDividers: true, density: 'compact'},
    slots: {default: {tag: 'div', attrs: {class: 'item'}, slots: {default: 'A'}}},
  },
  {
    name: 'has-dividers-density-spacious',
    props: {hasDividers: true, density: 'spacious'},
    slots: {default: {tag: 'div', attrs: {class: 'item'}, slots: {default: 'A'}}},
  },
  {
    name: 'no-dividers-explicit-density',
    props: {hasDividers: false, density: 'compact'},
    slots: {default: {tag: 'div', attrs: {class: 'item'}, slots: {default: 'A'}}},
  },
  {
    name: 'has-dividers-class-and-testid',
    props: {hasDividers: true, className: 'custom-group', 'data-testid': 'group'},
    slots: {default: {tag: 'div', attrs: {class: 'item'}, slots: {default: 'A'}}},
  },
  {
    name: 'chevron-position-start-dividers',
    props: {hasDividers: true, chevronPosition: 'start'},
    slots: {default: {tag: 'div', attrs: {class: 'item'}, slots: {default: 'A'}}},
  },
] as const;

// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file SelectableCard.fixtures.ts
 * @output `fixtures` —— parity:dom 的输入（React 官方 / Vue 版共用同一份）
 * @position L2 一致性校验数据。约束：
 * - **必须可 JSON 序列化**（`onChange` 等回调由单测覆盖）；
 * - 插槽内容用 `{slots: {default: '文本'}}` 或元素 schema 描述；
 * - 覆盖每个枚举值 + 每个条件渲染分支（选中/未选中 × 变体 × 禁用）。
 */

import type {CardVariant} from '../Card';

/** 可 JSON 化的插槽节点 schema（harness 会转成 React element / Vue VNode）。 */
export type FixtureNode =
  | string
  | {
      tag: string;
      attrs?: Record<string, string | number | boolean>;
      slots?: {default?: FixtureNode | FixtureNode[]};
    };

export interface SelectableCardFixture {
  name: string;
  props?: Record<string, unknown>;
  slots?: {default?: FixtureNode | FixtureNode[]};
}

const VARIANT_NAMES: readonly CardVariant[] = [
  'default',
  'transparent',
  'muted',
  'blue',
  'cyan',
  'gray',
  'green',
  'orange',
  'pink',
  'purple',
  'red',
  'teal',
  'yellow',
];

/**
 * 覆盖：未选中/选中两个状态、13 个变体（选中态 × 每个变体 → 选中环色分支）、
 * 禁用 ×（未选中 / 选中）、4 个 elevation、显式 padding、sizing、
 * 调用方 attrs、嵌套交互元素内容。
 */
export const fixtures: readonly SelectableCardFixture[] = [
  // ---- 未选中 / 选中（data-selected 始终输出）----
  {
    name: 'unselected',
    props: {label: 'Option', isSelected: false},
    slots: {default: 'Option content'},
  },
  {
    name: 'selected',
    props: {label: 'Option', isSelected: true},
    slots: {default: 'Selected content'},
  },

  // ---- 变体 ×（选中 / 未选中）----
  ...VARIANT_NAMES.flatMap(variant => [
    {
      name: `variant-${variant}-unselected`,
      props: {label: `${variant} option`, isSelected: false, variant},
      slots: {default: `${variant} unselected`},
    },
    {
      name: `variant-${variant}-selected`,
      props: {label: `${variant} option`, isSelected: true, variant},
      slots: {default: `${variant} selected`},
    },
  ]),

  // ---- 禁用 ----
  {
    name: 'disabled-unselected',
    props: {label: 'Disabled option', isSelected: false, isDisabled: true},
    slots: {default: 'Disabled'},
  },
  {
    name: 'disabled-selected',
    props: {label: 'Disabled option', isSelected: true, isDisabled: true},
    slots: {default: 'Disabled selected'},
  },

  // ---- 海拔 ----
  {name: 'elevation-low', props: {label: 'Low', isSelected: true, elevation: 'low'}, slots: {default: 'Low'}},
  {name: 'elevation-med', props: {label: 'Med', isSelected: true, elevation: 'med'}, slots: {default: 'Med'}},
  {name: 'elevation-high', props: {label: 'High', isSelected: true, elevation: 'high'}, slots: {default: 'High'}},

  // ---- 显式 padding ----
  {
    name: 'padding-0',
    props: {label: 'Flush', isSelected: false, padding: 0},
    slots: {default: 'Flush'},
  },
  {
    name: 'padding-4',
    props: {label: 'Padded', isSelected: true, padding: 4},
    slots: {default: 'Padded'},
  },

  // ---- sizing ----
  {
    name: 'width-height',
    props: {label: 'Sized', isSelected: false, width: 300, height: 180},
    slots: {default: 'Sized body'},
  },
  {
    name: 'max-width',
    props: {label: 'Max width', isSelected: true, maxWidth: '50%'},
    slots: {default: 'Half width'},
  },

  // ---- 调用方 attrs ----
  {
    name: 'consumer-attrs',
    props: {
      label: 'Attrs',
      isSelected: false,
      className: 'consumer-card',
      'data-testid': 'selectable-card',
    },
    slots: {default: 'Consumer attrs'},
  },

  // ---- 嵌套交互元素 ----
  {
    name: 'nested-interactive',
    props: {label: 'Card with actions', isSelected: true},
    slots: {
      default: [
        {tag: 'span', slots: {default: 'Card title'}},
        {
          tag: 'button',
          attrs: {type: 'button'},
          slots: {default: 'Inner action'},
        },
      ],
    },
  },
];

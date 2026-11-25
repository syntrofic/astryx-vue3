// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Card.fixtures.ts
 * @output `fixtures` —— parity:dom 的输入（React 官方 / Vue 版共用同一份）
 * @position L2 一致性校验数据。约束：
 * - **必须可 JSON 序列化**（禁止函数、StyleX 对象、Date 等）；
 * - 插槽内容用 `{slots: {default: '文本'}}` 或元素 schema
 *   `{tag: 'img', attrs: {src, alt}}` 描述，harness 在两侧用同一 schema 渲染；
 * - 覆盖每个枚举值 + 每个条件渲染分支 + 默认值单列。
 */

import type {CardVariant} from './Card.types';

/** 可 JSON 化的插槽节点 schema（harness 会转成 React element / Vue VNode）。 */
export type FixtureNode =
  | string
  | {
      tag: string;
      attrs?: Record<string, string | number | boolean>;
      slots?: {default?: FixtureNode | FixtureNode[]};
    };

export interface CardFixture {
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
 * 覆盖：默认值（variant default + elevation none + 主题默认 padding）、
 * 13 个变体（含显式 default）、4 个 elevation、11 个显式 padding step、
 * sizing 的四种属性（数字 → px / 字符串原样 / auto / 组合）、
 * 固定高度滚动分支、调用方 attrs（class / data-*）透传、嵌套插槽元素。
 */
export const fixtures: readonly CardFixture[] = [
  // ---- 默认分支（三个默认值同时输出）----
  {name: 'default', slots: {default: 'Card content'}},
  {
    name: 'default-with-explicit-props',
    props: {variant: 'default', elevation: 'none'},
    slots: {default: 'Card content'},
  },

  // ---- 变体：每个枚举值一例 ----
  ...VARIANT_NAMES.filter(variant => variant !== 'default').map(variant => ({
    name: `variant-${variant}`,
    props: {variant},
    slots: {default: `${variant} card`},
  })),

  // ---- 海拔：每个枚举值一例 ----
  {name: 'elevation-low', props: {elevation: 'low'}, slots: {default: 'Low'}},
  {name: 'elevation-med', props: {elevation: 'med'}, slots: {default: 'Med'}},
  {name: 'elevation-high', props: {elevation: 'high'}, slots: {default: 'High'}},

  // ---- 显式 padding：每个 spacing step 一例 ----
  ...[0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10].map(padding => ({
    name: `padding-${String(padding).replace('.', '-')}`,
    props: {padding},
    slots: {default: `padding ${padding}`},
  })),

  // ---- sizing 动态样式（数字 → px；字符串原样）----
  {
    name: 'width-number',
    props: {width: 300},
    slots: {default: 'Width 300'},
  },
  {
    name: 'width-string',
    props: {width: '100%'},
    slots: {default: 'Width 100%'},
  },
  {
    name: 'height-fixed',
    props: {height: 200},
    slots: {default: 'Fixed height → scrollable'},
  },
  {
    name: 'height-auto',
    props: {height: 'auto'},
    slots: {default: 'Auto height → not scrollable'},
  },
  {
    name: 'max-width',
    props: {maxWidth: '50%'},
    slots: {default: 'Max width 50%'},
  },
  {
    name: 'min-height',
    props: {minHeight: 120},
    slots: {default: 'Min height 120'},
  },
  {
    name: 'sizing-all',
    props: {width: 320, height: 240, maxWidth: '80%', minHeight: 100},
    slots: {default: 'All sizing props'},
  },
  {
    name: 'variant-elevation-padding-combo',
    props: {variant: 'blue', elevation: 'med', padding: 6, width: 280},
    slots: {default: 'Combo'},
  },

  // ---- 调用方 attrs 透传（class / data-*）----
  {
    name: 'consumer-class-data',
    props: {className: 'consumer-card', 'data-testid': 'card'},
    slots: {default: 'Consumer attrs'},
  },

  // ---- 嵌套插槽元素（结构化内容）----
  {
    name: 'nested-content',
    slots: {
      default: [
        {tag: 'span', slots: {default: 'Title'}},
        {tag: 'p', slots: {default: 'Body text'}},
      ],
    },
  },
];

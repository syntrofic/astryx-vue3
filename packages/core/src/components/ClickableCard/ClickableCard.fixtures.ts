// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file ClickableCard.fixtures.ts
 * @output `fixtures` —— parity:dom 的输入（React 官方 / Vue 版共用同一份）
 * @position L2 一致性校验数据。约束：
 * - **必须可 JSON 序列化**（禁止函数、StyleX 对象、Date 等；`onClick` 等回调由单测覆盖）；
 * - 插槽内容用 `{slots: {default: '文本'}}` 或元素 schema
 *   `{tag: 'img', attrs: {...}}` 描述，harness 在两侧用同一 schema 渲染；
 * - 覆盖每个枚举值 + 每个条件渲染分支（button / link / disabled link / variant）。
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

export interface ClickableCardFixture {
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
 * 覆盖：默认分支（无 href → 隐藏 button）、href 分支（隐藏 a）、target、
 * 禁用 ×（无 href / 有 href）两个分支、13 个变体、4 个 elevation、
 * 显式 padding、sizing、调用方 class/data-*、嵌套交互元素内容。
 */
export const fixtures: readonly ClickableCardFixture[] = [
  // ---- 默认：无 href → 隐藏 <button> ----
  {
    name: 'default-button',
    props: {label: 'Open card'},
    slots: {default: 'Card body'},
  },
  // ---- href → 隐藏 <a>（导航分支）----
  {
    name: 'link',
    props: {label: 'Open settings', href: '/settings'},
    slots: {default: 'Settings'},
  },
  {
    name: 'link-target-blank',
    props: {label: 'Open docs', href: 'https://example.com/docs', target: '_blank'},
    slots: {default: 'Docs'},
  },
  // ---- 禁用：button / link 两个分支 ----
  {
    name: 'disabled-button',
    props: {label: 'Unavailable', isDisabled: true},
    slots: {default: 'Disabled card'},
  },
  {
    name: 'disabled-link',
    props: {label: 'Unavailable link', href: '/settings', isDisabled: true},
    slots: {default: 'Disabled link card'},
  },

  // ---- 变体：每个枚举值一例 ----
  ...VARIANT_NAMES.map(variant => ({
    name: `variant-${variant}`,
    props: {label: `${variant} card`, variant},
    slots: {default: `${variant} card`},
  })),

  // ---- 海拔 ----
  {name: 'elevation-none', props: {label: 'Flat', elevation: 'none'}, slots: {default: 'Flat'}},
  {name: 'elevation-low', props: {label: 'Low', elevation: 'low'}, slots: {default: 'Low'}},
  {name: 'elevation-med', props: {label: 'Med', elevation: 'med'}, slots: {default: 'Med'}},
  {name: 'elevation-high', props: {label: 'High', elevation: 'high'}, slots: {default: 'High'}},

  // ---- 显式 padding ----
  {
    name: 'padding-0',
    props: {label: 'No padding', padding: 0},
    slots: {default: 'Flush'},
  },
  {
    name: 'padding-4',
    props: {label: 'Padding 4', padding: 4},
    slots: {default: 'Padded'},
  },

  // ---- sizing ----
  {
    name: 'width-height',
    props: {label: 'Sized', width: 300, height: 180},
    slots: {default: 'Sized body'},
  },
  {
    name: 'max-width',
    props: {label: 'Max width', maxWidth: '50%'},
    slots: {default: 'Half width'},
  },

  // ---- 调用方 attrs ----
  {
    name: 'consumer-attrs',
    props: {label: 'Attrs', className: 'consumer-card', 'data-testid': 'clickable-card'},
    slots: {default: 'Consumer attrs'},
  },

  // ---- 嵌套交互元素（点击它们不触发卡片动作；DOM 上只是子元素）----
  {
    name: 'nested-interactive',
    props: {label: 'Card with actions'},
    slots: {
      default: [
        {tag: 'span', slots: {default: 'Card title'}},
        {
          tag: 'button',
          attrs: {type: 'button'},
          slots: {default: 'Inner action'},
        },
        {
          tag: 'a',
          attrs: {href: '/nested'},
          slots: {default: 'Inner link'},
        },
      ],
    },
  },
];

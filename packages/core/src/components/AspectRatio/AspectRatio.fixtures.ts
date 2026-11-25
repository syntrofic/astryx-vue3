// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file AspectRatio.fixtures.ts
 * @output `fixtures` —— parity:dom 的输入（React 官方 / Vue 版共用同一份）
 * @position L2 一致性校验数据。约束：
 * - **必须可 JSON 序列化**（禁止函数、StyleX 对象、Date 等）；
 * - 插槽内容用 `{slots: {default: '文本'}}` 或元素 schema
 *   `{tag: 'img', attrs: {src, alt}}` 描述，harness 在两侧用同一 schema 渲染；
 * - 覆盖每个枚举值 + 每个条件渲染分支。
 */

import type {AspectRatioFit, AspectRatioShape} from './AspectRatio.types';

/** 可 JSON 化的插槽节点 schema（harness 会转成 React element / Vue VNode）。 */
export type FixtureNode =
  | string
  | {
      tag: string;
      attrs?: Record<string, string | number | boolean>;
      slots?: {default?: FixtureNode | FixtureNode[]};
    };

export interface AspectRatioFixture {
  name: string;
  props: {
    ratio: number;
    shape?: AspectRatioShape;
    fit?: AspectRatioFit;
  };
  slots?: {default?: FixtureNode | FixtureNode[]};
}

/**
 * 覆盖：默认分支（shape 省略 → data-shape=rectangle）、shape=ellipse、
 * fit=cover/contain/center、显式 ratio=16:9、组合分支（ellipse+cover）。
 */
export const fixtures: readonly AspectRatioFixture[] = [
  {
    name: 'default',
    props: {ratio: 16 / 9},
    slots: {default: '16:9'},
  },
  {
    name: 'ratio-16-9',
    props: {ratio: 16 / 9, shape: 'rectangle'},
    slots: {default: 'ratio 16 / 9'},
  },
  {
    name: 'ellipse',
    props: {ratio: 1, shape: 'ellipse'},
    slots: {default: {tag: 'img', attrs: {src: '/avatar.jpg', alt: ''}}},
  },
  {
    name: 'fit-cover',
    props: {ratio: 16 / 9, fit: 'cover'},
    slots: {
      default: {tag: 'img', attrs: {src: '/widescreen.jpg', alt: 'Widescreen image'}},
    },
  },
  {
    name: 'fit-contain',
    props: {ratio: 4 / 3, fit: 'contain'},
    slots: {default: {tag: 'img', attrs: {src: '/photo.jpg', alt: 'Photo'}}},
  },
  {
    name: 'fit-center',
    props: {ratio: 3 / 2, fit: 'center'},
    slots: {default: {tag: 'div', slots: {default: 'centered'}}},
  },
  {
    name: 'ellipse-cover',
    props: {ratio: 1, shape: 'ellipse', fit: 'cover'},
    slots: {default: {tag: 'img', attrs: {src: '/avatar.jpg', alt: ''}}},
  },
];

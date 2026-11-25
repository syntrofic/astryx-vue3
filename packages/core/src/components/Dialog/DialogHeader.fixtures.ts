// Copyright (c) Meta Platforms, Inc. and affiliates.
// DialogHeader fixtures：与官方 DialogHeader（React）共用；props 可 JSON 序列化。

/**
 * @file DialogHeader.fixtures.ts
 * @output DialogHeader 的 parity fixtures
 * @position parity-dom / SSR 冒烟输入。关闭按钮分支依赖 `onOpenChange` 函数
 *   prop（fixtures 禁止函数），因此关闭按钮的 DOM 由单测覆盖（见 README）。
 *   说明：startContent/endContent 是 ReactNode prop，fixtures 里用字符串
 *   （element schema 只支持默认插槽）。
 */

export interface DialogHeaderFixture {
  name: string;
  props: Record<string, unknown>;
}

export const fixtures: readonly DialogHeaderFixture[] = [
  {name: 'title', props: {title: 'Dialog title'}},
  {name: 'title-subtitle', props: {title: 'Dialog title', subtitle: 'Supporting text'}},
  {
    name: 'start-content',
    props: {title: 'Dialog title', startContent: 'Back'},
  },
  {
    name: 'end-content',
    props: {title: 'Dialog title', endContent: 'Action'},
  },
  {
    name: 'start-end-content',
    props: {title: 'Dialog title', startContent: 'Back', endContent: 'Action'},
  },
  {
    name: 'divider',
    props: {title: 'Dialog title', hasDivider: true},
  },
  {
    name: 'end-compensation-inline',
    props: {title: 'Dialog title', endContent: 'Action', endContentEdgeCompensation: 'inline'},
  },
  {
    name: 'end-compensation-block',
    props: {title: 'Dialog title', endContent: 'Action', endContentEdgeCompensation: 'block'},
  },
  {
    name: 'end-compensation-all',
    props: {title: 'Dialog title', endContent: 'Action', endContentEdgeCompensation: 'all'},
  },
  {
    name: 'aria-label',
    props: {title: 'Dialog title', 'aria-label': 'Dialog header'},
  },
  {
    name: 'className',
    props: {title: 'Dialog title', className: 'custom-header'},
  },
];

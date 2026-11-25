// Copyright (c) Meta Platforms, Inc. and affiliates.
// AlertDialog fixtures：与官方 AlertDialog（React）共用；props 可 JSON 序列化。

/**
 * @file AlertDialog.fixtures.ts
 * @output AlertDialog 的 parity fixtures
 * @position parity-dom / SSR 冒烟输入。回调 props 省略（fixtures 禁止函数），
 *   不影响 SSR DOM；行为由单测覆盖。
 */

export interface AlertDialogFixture {
  name: string;
  props: Record<string, unknown>;
}

const BASE = {
  isOpen: true,
  title: 'Delete item?',
  description: 'This action cannot be undone.',
  actionLabel: 'Delete',
};

export const fixtures: readonly AlertDialogFixture[] = [
  {name: 'default', props: {...BASE}},
  {name: 'cancel-label', props: {...BASE, cancelLabel: 'Keep'}},
  {name: 'action-secondary', props: {...BASE, actionVariant: 'secondary'}},
  {name: 'action-loading', props: {...BASE, isActionLoading: true}},
  {name: 'width-string', props: {...BASE, width: '90%'}},
  {name: 'width-number', props: {...BASE, width: 320}},
  {name: 'inline', props: {...BASE, isInline: true}},
  {name: 'className', props: {...BASE, className: 'custom-alert'}},
  {name: 'data-testid', props: {...BASE, 'data-testid': 'alert'}},
];

// Copyright (c) Meta Platforms, Inc. and affiliates.
// VisuallyHidden parity fixtures（parity-dom 的输入）。

/**
 * @file VisuallyHidden.fixtures.ts
 * @output VisuallyHidden 的 parity fixtures
 * @position `pnpm parity:dom -- VisuallyHidden` 的输入。
 *
 * 官方 `className` / `style` 不在接口内且运行期被丢弃，因此 fixtures 不覆盖它们；
 * `xstyle` 在 fixtures 中不可 JSON 表达（StyleXStyles），由单测覆盖。
 */
export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'Hidden text'}},
  {name: 'as-div', props: {as: 'div'}, slots: {default: 'Hidden text'}},
  {name: 'as-span-explicit', props: {as: 'span'}, slots: {default: 'Hidden text'}},
  {
    name: 'aria-live-region',
    props: {as: 'div', 'aria-live': 'polite'},
    slots: {default: 'Moved task to Done'},
  },
  {name: 'with-id', props: {id: 'live-region'}, slots: {default: 'Status'}},
  {
    name: 'with-data-attr',
    props: {'data-testid': 'vh', role: 'status'},
    slots: {default: 'Status'},
  },
] as const;

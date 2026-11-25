// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file ListItem.fixtures.ts
 * @output parity:dom 输入（React 官方 ListItem vs Vue ListItem，同一份 props）
 * @position ListItem 独立渲染（不在 List 内，无 marker / 无 List 上下文），
 *   覆盖 label / description / startContent / endContent / align /
 *   isSelected / isDisabled / href / target / rel / itemKey 分支。
 *   onClick / interactiveRef 是函数/ref，不可 JSON 序列化 → 由单测覆盖。
 */

export interface ListItemFixture {
  name: string;
  props: Record<string, unknown>;
}

export const fixtures: readonly ListItemFixture[] = [
  {name: 'default', props: {label: 'List item'}},
  {name: 'with-description', props: {label: 'Primary', description: 'Supporting text'}},
  {
    name: 'start-and-end',
    props: {label: 'Primary', startContent: 'S', endContent: 'E'},
  },
  {
    name: 'description-start-end',
    props: {
      label: 'Primary',
      description: 'Supporting',
      startContent: 'S',
      endContent: 'E',
    },
  },
  {name: 'align-center', props: {label: 'x', align: 'center'}},
  {name: 'align-start', props: {label: 'x', align: 'start'}},
  {name: 'align-first-line', props: {label: 'x', align: 'first-line'}},
  {name: 'selected', props: {label: 'Selected', isSelected: true}},
  {
    name: 'selected-with-description',
    props: {label: 'Selected', description: 'detail', isSelected: true},
  },
  {name: 'disabled', props: {label: 'Disabled', isDisabled: true}},
  {name: 'href', props: {label: 'Docs', href: '/docs'}},
  {
    name: 'href-target-blank',
    props: {label: 'Docs', href: '/docs', target: '_blank', rel: 'noreferrer'},
  },
  {name: 'href-disabled', props: {label: 'Docs', href: '/docs', isDisabled: true}},
  {name: 'item-key-string', props: {label: 'Keyed', itemKey: 'row-a'}},
  {name: 'item-key-number', props: {label: 'Keyed', itemKey: 7}},
  {name: 'numeric-label', props: {label: 42}},
  {name: 'caller-class', props: {label: 'x', className: 'caller-class'}},
  {name: 'caller-id', props: {label: 'x', id: 'row-id'}},
];

// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file DropdownMenuItem.fixtures.ts
 * @output parity:dom 输入（React 官方 vs Vue SSR 同一份 props）
 * @position 覆盖：默认 / 描述 / 图标 / destructive / 禁用 / 链接行 / 行尾内容 /
 *   className。props 必须可 JSON 序列化（禁止函数 / xstyle）。
 */

export interface DropdownMenuItemFixture {
  name: string;
  props: Record<string, unknown>;
}

export const fixtures: readonly DropdownMenuItemFixture[] = [
  {name: 'default', props: {label: 'Edit'}},
  {name: 'with-description', props: {label: 'Share', description: 'Copy a link'}},
  {name: 'with-icon', props: {label: 'Download', icon: 'arrowDown'}},
  {name: 'destructive', props: {label: 'Delete', variant: 'destructive'}},
  {
    name: 'destructive-with-icon',
    props: {label: 'Delete', variant: 'destructive', icon: 'trash'},
  },
  {name: 'disabled', props: {label: 'Archive', isDisabled: true}},
  {name: 'end-content', props: {label: 'Undo', endContent: '⌘Z'}},
  {
    name: 'link-row',
    props: {label: 'Docs', href: 'https://example.com/docs'},
  },
  {
    name: 'link-row-blank',
    props: {
      label: 'External',
      href: 'https://example.com',
      target: '_blank',
      rel: 'noreferrer',
    },
  },
  // target=_blank 无 rel：官方 computeTargetAndRel 自动补 noopener + noreferrer。
  {
    name: 'link-row-blank-no-rel',
    props: {label: 'External', href: 'https://example.com', target: '_blank'},
  },
  // 禁用链接行：保留 role/tabindex 但根元素没有 href（官方 linkRootProps）。
  {
    name: 'link-row-disabled',
    props: {label: 'Docs', href: 'https://example.com/docs', isDisabled: true},
  },
  {name: 'className', props: {label: 'Edit', className: 'my-item'}},
];

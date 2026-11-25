// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file IconButton.fixtures.ts
 * @output parity:dom 输入
 * @position IconButton 是 Button 的薄包装（isIconOnly 固定 true），fixtures 覆盖
 *   variant / size / loading / disabled / href 与 icon 内容，以及 tooltip 的 SSR
 *   注入分支（继承 Button：悬空 aria-describedby + 惰性 template 哨兵）。icon 用
 *   字符串以保持 JSON 可序列化（harness 两侧都渲染成文本节点）。
 */

export interface IconButtonFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

export const fixtures: readonly IconButtonFixture[] = [
  {name: 'default', props: {label: 'Settings', icon: 'G'}},
  {
    name: 'primary-sm',
    props: {label: 'Add', icon: '+', variant: 'primary', size: 'sm'},
  },
  {
    name: 'ghost-lg',
    props: {label: 'More', icon: '…', variant: 'ghost', size: 'lg'},
  },
  {
    name: 'destructive',
    props: {label: 'Delete', icon: 'X', variant: 'destructive'},
  },
  {name: 'loading', props: {label: 'Saving', icon: 'S', isLoading: true}},
  {name: 'disabled', props: {label: 'Off', icon: 'O', isDisabled: true}},
  {
    name: 'link',
    props: {label: 'Open', icon: '↗', href: 'https://example.com'},
  },
  {
    name: 'elevation',
    props: {label: 'Float', icon: 'F', elevation: 'high'},
  },
  {
    name: 'tooltip-differs-from-label',
    props: {label: 'Settings', icon: 'G', tooltip: 'Open settings'},
  },
  {
    // tooltip 与可访问名相同 → 不输出 aria-describedby，但仍渲染惰性哨兵。
    name: 'tooltip-equals-label',
    props: {label: 'Settings', icon: 'G', tooltip: 'Settings'},
  },
  {
    name: 'tooltip-ghost-sm',
    props: {label: 'More', icon: '…', variant: 'ghost', size: 'sm', tooltip: 'More actions'},
  },
];

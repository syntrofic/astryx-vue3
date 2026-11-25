// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Button.fixtures.ts
 * @output parity:dom 输入（React 官方 vs Vue SSR 同一份 props）
 * @position 覆盖每个 variant / size / elevation / isDisabled / isLoading /
 *   isIconOnly / href / type / width / icon / endContent / children 分支，
 *   以及 tooltip 的 SSR 注入全分支（悬空 aria-describedby + 惰性 template 哨兵、
 *   tooltip 等于可访问名时不输出 aria-describedby、调用方 aria-describedby 组合）。
 *   props 必须可 JSON 序列化（禁止函数 / xstyle / VNode）。
 */

export interface ButtonFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

export const fixtures: readonly ButtonFixture[] = [
  {name: 'default', props: {label: 'Click me'}},
  {
    name: 'secondary-md',
    props: {label: 'Click me', variant: 'secondary', size: 'md'},
  },
  {
    name: 'primary-sm',
    props: {label: 'Save', variant: 'primary', size: 'sm'},
  },
  {
    name: 'ghost-lg',
    props: {label: 'Cancel', variant: 'ghost', size: 'lg'},
  },
  {
    name: 'destructive-elev-high',
    props: {label: 'Delete', variant: 'destructive', elevation: 'high'},
  },
  {
    name: 'elevation-low',
    props: {label: 'Float', elevation: 'low'},
  },
  {
    name: 'elevation-med',
    props: {label: 'Float', elevation: 'med'},
  },
  {
    name: 'icon-only',
    props: {label: 'Settings', isIconOnly: true, variant: 'ghost'},
  },
  {
    name: 'icon-only-primary',
    props: {label: 'Add', isIconOnly: true, variant: 'primary', size: 'sm'},
  },
  {
    name: 'loading',
    props: {label: 'Saving', isLoading: true},
  },
  {
    name: 'loading-icon-only',
    props: {label: 'Saving', isLoading: true, isIconOnly: true},
  },
  {
    name: 'loading-interruptible',
    props: {label: 'Loading', isLoading: true, isInterruptible: true},
  },
  {
    name: 'disabled',
    props: {label: 'Nope', isDisabled: true},
  },
  {
    name: 'disabled-link-falls-back-to-button',
    props: {label: 'Visit', href: 'https://example.com', isDisabled: true},
  },
  {
    name: 'link',
    props: {
      label: 'Visit',
      href: 'https://example.com',
      target: '_blank',
      rel: 'noopener noreferrer',
    },
  },
  {
    name: 'link-primary',
    props: {label: 'Visit', href: 'https://example.com', variant: 'primary'},
  },
  {
    name: 'type-submit',
    props: {label: 'Send', type: 'submit'},
  },
  {
    name: 'type-submit-disabled',
    props: {label: 'Send', type: 'submit', isDisabled: true},
  },
  {
    name: 'width-percent',
    props: {label: 'Full width', width: '100%'},
  },
  {
    name: 'width-number',
    props: {label: 'Fixed', width: 240},
  },
  {
    name: 'icon-string',
    props: {label: 'Edit', icon: 'E'},
  },
  {
    name: 'end-content-string',
    props: {label: 'Messages', endContent: '3'},
  },
  {
    name: 'children-differs-from-label',
    props: {label: 'Accessible name'},
    slots: {default: 'Visible label'},
  },
  {
    name: 'children-text-equals-label',
    props: {label: 'Same'},
    slots: {default: 'Same'},
  },
  {
    name: 'icon-and-end-content',
    props: {label: 'Edit', icon: 'E', endContent: 'New'},
  },
  // ---- tooltip 分支（官方 useTooltip 的 context 层：SSR 只出 aria-describedby + 哨兵） ----
  {
    name: 'tooltip-differs-from-label',
    props: {label: 'Save', tooltip: 'Save your work'},
  },
  {
    name: 'tooltip-equals-label',
    props: {label: 'Save', tooltip: 'Save'},
  },
  {
    name: 'tooltip-icon-only',
    props: {label: 'Settings', tooltip: 'Open settings', isIconOnly: true},
  },
  {
    name: 'tooltip-icon-only-equals-label',
    props: {label: 'Settings', tooltip: 'Settings', isIconOnly: true},
  },
  {
    name: 'tooltip-with-icon-string',
    props: {label: 'Save', tooltip: 'Save your work', icon: 'E'},
  },
  {
    name: 'tooltip-with-end-content',
    props: {label: 'Messages', tooltip: 'Open messages', endContent: '3'},
  },
  {
    name: 'tooltip-with-caller-describedby',
    props: {'aria-describedby': 'caller-hint', label: 'Save', tooltip: 'Save your work'},
  },
  {
    name: 'tooltip-with-caller-aria-label',
    props: {'aria-label': 'Save document', label: 'Save', tooltip: 'Save document'},
  },
  {
    name: 'tooltip-link',
    props: {label: 'Visit', tooltip: 'Open the site', href: 'https://example.com'},
  },
  {
    name: 'tooltip-disabled',
    props: {label: 'Nope', tooltip: 'Not available', isDisabled: true},
  },
  {
    name: 'tooltip-loading',
    props: {label: 'Saving', tooltip: 'Save your work', isLoading: true},
  },
  {
    // 官方行为镜像：空字符串 tooltip 是 `tooltip != null` 但 `{tooltip ? …}` 为假，
    // 于是输出悬空 aria-describedby 而不渲染哨兵。
    name: 'tooltip-empty-string',
    props: {label: 'Save', tooltip: ''},
  },
];

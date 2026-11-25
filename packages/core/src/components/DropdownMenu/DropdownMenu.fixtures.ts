// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file DropdownMenu.fixtures.ts
 * @output parity:dom 输入（React 官方 vs Vue SSR 同一份 props）
 * @position 覆盖：默认/尺寸/variant/isDisabled/isIconOnly/hasChevron/
 *   header+footer（aria-haspopup=dialog）/placement/alignment/menuWidth/
 *   menuMaxHeight/数据模式的 divider+section+子菜单（内容不参与 SSR，但 props
 *   形状与 trigger ARIA 会被比较）。props 必须可 JSON 序列化（禁止函数/xstyle）。
 */

export interface DropdownMenuFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

const sampleItems = [
  {label: 'Edit'},
  {label: 'Duplicate'},
  {type: 'divider'},
  {label: 'Delete', variant: 'destructive'},
];

export const fixtures: readonly DropdownMenuFixture[] = [
  {
    name: 'default',
    props: {button: {label: 'Actions'}, items: sampleItems},
  },
  {
    name: 'empty-items',
    props: {button: {label: 'Actions'}, items: []},
  },
  {
    name: 'button-variants-primary-sm',
    props: {
      button: {label: 'Create', variant: 'primary', size: 'sm'},
      items: [{label: 'New file'}],
    },
  },
  {
    name: 'button-ghost-lg',
    props: {
      button: {label: 'Options', variant: 'ghost', size: 'lg'},
      items: [{label: 'Rename'}],
    },
  },
  {
    name: 'button-icon-only',
    props: {
      button: {label: 'More', isIconOnly: true, variant: 'ghost'},
      items: [{label: 'Copy'}],
    },
  },
  {
    name: 'has-chevron-false',
    props: {
      button: {label: 'Actions'},
      hasChevron: false,
      items: [{label: 'Edit'}],
    },
  },
  {
    name: 'is-disabled',
    props: {
      button: {label: 'Actions', isDisabled: true},
      items: [{label: 'Edit'}],
    },
  },
  // header/footer（regions）分支：官方此时 trigger 的 `aria-controls` 指向 popover
  // 的悬空 React id（`_R_0H2_`，含 tree hash）。`normalize.mjs` 现按文档出现顺序
  // 归一化悬空引用（`#ref-N`），两侧可比；打开后的 dialog 区域/Tab 循环仍由
  // DropdownMenu.test.ts 与 docs/parity/DropdownMenu.md 覆盖。
  {
    name: 'header-footer',
    props: {
      button: {label: 'Actions'},
      header: 'Header content',
      footer: 'Footer content',
      items: [{label: 'Edit'}],
    },
  },
  {
    name: 'header-only',
    props: {button: {label: 'Actions'}, header: 'Header only', items: [{label: 'Edit'}]},
  },
  {
    name: 'footer-only',
    props: {button: {label: 'Actions'}, footer: 'Footer only', items: [{label: 'Edit'}]},
  },
  {
    name: 'placement-above-end',
    props: {
      button: {label: 'Actions'},
      placement: 'above',
      alignment: 'end',
      items: [{label: 'Edit'}],
    },
  },
  {
    name: 'menu-width',
    props: {
      button: {label: 'Actions'},
      menuWidth: 240,
      items: [{label: 'A very long row label'}],
    },
  },
  {
    name: 'menu-max-height',
    props: {
      button: {label: 'Actions'},
      menuMaxHeight: 480,
      items: [{label: 'Edit'}],
    },
  },
  {
    name: 'items-with-sections',
    props: {
      button: {label: 'Actions'},
      items: [
        {type: 'section', title: 'Edit', items: [{label: 'Cut'}, {label: 'Copy'}]},
        {type: 'divider'},
        {label: 'Share', icon: 'link', description: 'Copy a link'},
        {label: 'Archive', endContent: '⌘A'},
        {label: 'More', items: [{label: 'Nested'}]},
        {label: 'Open', href: 'https://example.com', target: '_blank', rel: 'noreferrer'},
      ],
    },
  },
  {
    name: 'controlled-open',
    props: {
      button: {label: 'Actions'},
      isMenuOpen: true,
      items: [{label: 'Edit'}],
    },
  },
  {
    name: 'className',
    props: {
      button: {label: 'Actions'},
      className: 'my-menu',
      items: [{label: 'Edit'}],
    },
  },
  {
    name: 'compound-slot',
    props: {button: {label: 'Actions'}},
    slots: {default: 'Compound content'},
  },
];

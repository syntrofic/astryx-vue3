// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file TreeList.fixtures.ts
 * @output parity:dom 输入（React 官方 TreeList vs Vue TreeList，同一份 props）
 * @position 覆盖 density(3) × variant(2) × header × aria-label × data-testid ×
 *   className × items 分支：扁平/嵌套 3 层/收起父项/选中/禁用/描述/href(+target)/
 *   item.className/item.style/空 items。
 *
 * 约束：props 必须可 JSON 序列化（禁止函数/xstyle）；items[].label 等 ReactNode
 * 在 fixtures 里只用字符串（元素 schema 只作用于 slots，items 是数据对象）。
 */

export interface TreeListFixture {
  name: string;
  props: Record<string, unknown>;
}

const flatItems = [
  {id: 'readme', label: 'README.md'},
  {id: 'package', label: 'package.json'},
  {id: 'license', label: 'LICENSE'},
];

const nestedItems = [
  {
    id: 'src',
    label: 'src',
    isExpanded: true,
    children: [
      {id: 'app', label: 'App.tsx', description: 'Root component'},
      {id: 'index', label: 'index.tsx', isSelected: true},
      {
        id: 'utils',
        label: 'utils',
        isExpanded: true,
        children: [
          {id: 'format', label: 'format.ts'},
          {id: 'parse', label: 'parse.ts', isDisabled: true},
        ],
      },
    ],
  },
  {
    id: 'docs',
    label: 'docs',
    isExpanded: false,
    children: [{id: 'guide', label: 'guide.md'}],
  },
  {id: 'pkg', label: 'package.json', href: '/package.json'},
  {
    id: 'site',
    label: 'Website',
    href: 'https://example.com',
    target: '_blank',
  },
];

const disabledParent = [
  {
    id: 'locked',
    label: 'Locked folder',
    isDisabled: true,
    isExpanded: true,
    children: [{id: 'secret', label: 'secret.txt'}],
  },
  {id: 'open', label: 'Open folder', isExpanded: true, children: [
    {id: 'file', label: 'file.txt'},
  ]},
];

const deeperExpanded = [
  {
    id: 'a',
    label: 'A',
    isExpanded: true,
    children: [
      {
        id: 'a1',
        label: 'A1',
        isExpanded: true,
        children: [
          {id: 'a1x', label: 'A1x'},
          {id: 'a1y', label: 'A1y'},
        ],
      },
      {id: 'a2', label: 'A2'},
    ],
  },
  {id: 'b', label: 'B'},
];

const selectedParent = [
  {
    id: 'group',
    label: 'Selected group',
    isExpanded: true,
    isSelected: true,
    children: [{id: 'leaf', label: 'Leaf'}],
  },
  {id: 'other', label: 'Other'},
];

const allCollapsed = [
  {id: 'a', label: 'Alpha', children: [{id: 'a1', label: 'Alpha child'}]},
  {
    id: 'b',
    label: 'Beta',
    children: [
      {id: 'b1', label: 'Beta child'},
      {id: 'b2', label: 'Beta child 2'},
    ],
  },
];

export const fixtures: readonly TreeListFixture[] = [
  {name: 'default', props: {items: flatItems}},
  {name: 'nested-expanded', props: {items: nestedItems}},
  {name: 'density-compact', props: {items: nestedItems, density: 'compact'}},
  {name: 'density-balanced', props: {items: nestedItems, density: 'balanced'}},
  {name: 'density-spacious', props: {items: nestedItems, density: 'spacious'}},
  {name: 'variant-line-guides', props: {items: nestedItems, variant: 'lineGuides'}},
  {name: 'variant-no-guides', props: {items: nestedItems, variant: 'noGuides'}},
  {name: 'header', props: {items: nestedItems, header: 'Files'}},
  {
    name: 'header-wins-over-aria-label',
    props: {items: nestedItems, header: 'Files', 'aria-label': 'Ignored'},
  },
  {
    name: 'header-wins-over-aria-labelledby',
    props: {items: nestedItems, header: 'Files', 'aria-labelledby': 'external'},
  },
  {
    name: 'aria-label',
    props: {items: flatItems, 'aria-label': 'Project files'},
  },
  {name: 'deeper-expanded', props: {items: deeperExpanded}},
  {name: 'selected-parent', props: {items: selectedParent}},
  {name: 'collapsed-parents', props: {items: allCollapsed}},
  {name: 'disabled-parent', props: {items: disabledParent}},
  {name: 'data-testid', props: {items: flatItems, 'data-testid': 'tree-fixture'}},
  {name: 'caller-class', props: {items: flatItems, className: 'caller-class'}},
  {
    name: 'item-class-and-style',
    props: {
      items: [
        {
          id: 'styled',
          label: 'Styled row',
          className: 'row-class',
          style: {color: 'rgb(1, 2, 3)'},
        },
        {
          id: 'plain',
          label: 'Plain row',
          children: [{id: 'child', label: 'Child'}],
        },
      ],
    },
  },
  {
    name: 'unsafe-href',
    props: {
      items: [{id: 'bad', label: 'Bad link', href: 'javascript:alert(1)'}],
    },
  },
  {
    name: 'empty-description',
    props: {items: [{id: 'row', label: 'Row', description: ''}]},
  },
  {name: 'empty-items', props: {items: []}},
];

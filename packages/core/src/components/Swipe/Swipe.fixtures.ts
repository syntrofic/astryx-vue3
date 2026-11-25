// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Swipe/createSwipe.doc.mjs 的示例形态

/**
 * @file Swipe.fixtures.ts
 * @input —
 * @output `swipeFixtures`：层/手势的条目数据（**可 JSON 序列化**）
 * @position Swipe 是无 SFC 的内部模块，parity-dom/parity-css 按 `*.vue` 发现
 *   组件，因此本文件不是 L2 输入；它是 Swipe.test.ts 的夹具数据（把数据转成
 *   带 `onActivate` 的 `SwipeEntry`）。见 README「模块形态 / parity」。
 */

/** 一个条目的可序列化描述。 */
export interface SwipeFixtureEntry {
  id: string;
  label: string;
  variant?: 'neutral' | 'accent' | 'destructive';
  isDisabled?: boolean;
  hasRemoval?: boolean;
}

/** 一条层夹具：每侧条目 + 行为。 */
export interface SwipeFixture {
  name: string;
  leading: SwipeFixtureEntry[];
  trailing: SwipeFixtureEntry[];
  behavior: 'reveal' | 'commit';
}

export const swipeFixtures: SwipeFixture[] = [
  {
    name: 'trailing-reveal',
    leading: [],
    trailing: [
      {id: 'archive', label: 'Archive'},
      {id: 'delete', label: 'Delete', variant: 'destructive', hasRemoval: true},
    ],
    behavior: 'reveal',
  },
  {
    name: 'both-sides-reveal',
    leading: [{id: 'mark-unread', label: 'Unread', variant: 'neutral'}],
    trailing: [{id: 'flag', label: 'Flag', variant: 'accent'}],
    behavior: 'reveal',
  },
  {
    name: 'commit-single',
    leading: [],
    trailing: [
      {id: 'delete', label: 'Delete', variant: 'destructive', hasRemoval: true},
    ],
    behavior: 'commit',
  },
  {
    name: 'disabled-outer',
    leading: [],
    trailing: [
      {id: 'archive', label: 'Archive'},
      {id: 'delete', label: 'Delete', isDisabled: true},
    ],
    behavior: 'reveal',
  },
];

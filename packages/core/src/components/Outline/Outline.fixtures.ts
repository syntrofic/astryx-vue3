// Copyright (c) Meta Platforms, Inc. and affiliates.
// Outline parity fixtures（parity-dom 输入）。props 必须 JSON 可序列化。
//
// 官方 SSR 侧（React）用同一份 props 渲染；归一化后比较 DOM。Vue 侧把
// `className` 映射为 `class`（harness 负责）。禁止 xstyle。

/** @file Outline.fixtures.ts — `parity-dom Outline` 的输入。 */

const ITEMS = [
  {id: 'overview', label: 'Overview', level: 2},
  {id: 'installation', label: 'Installation', level: 2},
  {id: 'configuration', label: 'Configuration', level: 3},
  {id: 'api-reference', label: 'API reference', level: 2},
];

const ALL_LEVELS = [
  {id: 'h1', label: 'Heading 1', level: 1},
  {id: 'h2', label: 'Heading 2', level: 2},
  {id: 'h3', label: 'Heading 3', level: 3},
  {id: 'h4', label: 'Heading 4', level: 4},
  {id: 'h5', label: 'Heading 5', level: 5},
  {id: 'h6', label: 'Heading 6', level: 6},
];

export const fixtures = [
  // 默认：非受控 → SSR 首项 active（官方 useState(items[0].id)）
  {name: 'default', props: {items: ITEMS}},
  // 密度变体 → data-density
  {name: 'compact', props: {items: ITEMS, density: 'compact'}},
  // 六个 level 的缩进分支
  {name: 'all-levels', props: {items: ALL_LEVELS}},
  // 受控 activeId（官方禁用内置滚动监听，SSR 直接反映该 id）
  {name: 'controlled', props: {items: ITEMS, activeId: 'installation'}},
  // 受控 activeId 指向不存在的条目 → 无 aria-current
  {name: 'controlled-missing', props: {items: ITEMS, activeId: 'nope'}},
  // label prop
  {name: 'label', props: {items: ITEMS, label: 'On this page'}},
  // 调用方 aria-label 优先于 label（官方 ariaLabel ?? label）
  {name: 'aria-label-wins', props: {items: ITEMS, label: 'On this page', 'aria-label': 'Sections'}},
  // 空列表：ul 仍在，无条目
  {name: 'empty', props: {items: []}},
  // data-testid 透传
  {name: 'test-id', props: {items: ITEMS, 'data-testid': 'outline'}},
  // id / className 透传合并（style 不能出现在 fixtures：React 侧要求对象，
  // 内联样式合并由单测覆盖）
  {
    name: 'caller-attrs',
    props: {items: ITEMS, id: 'toc', className: 'custom-outline'},
  },
  // offset / hasScrollOnClick 只影响行为，不得泄漏到 DOM
  {
    name: 'behaviour-props-only',
    props: {items: ITEMS, offset: 64, hasScrollOnClick: false},
  },
  // 单条 level 1
  {name: 'single-level-1', props: {items: [{id: 'intro', label: 'Introduction', level: 1}]}},
] as const;

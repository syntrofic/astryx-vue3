// Copyright (c) Meta Platforms, Inc. and affiliates.
// ChatComposerDrawer parity fixtures。

/**
 * @file ChatComposerDrawer.fixtures.ts
 * @output ChatComposerDrawer 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs ChatComposerDrawer` 的输入。
 *
 * 覆盖：不可折叠（无 count）、可折叠默认展开 / 默认折叠、自定义 label、
 * collapsedSummary（字符串）、受控折叠、data-testid。
 */

export const fixtures = [
  {name: 'no-count', props: {}, slots: {default: 'Chip'}},
  {name: 'count-expanded', props: {count: 3}, slots: {default: 'Chip'}},
  {name: 'count-default-collapsed', props: {count: 2, defaultIsCollapsed: true}, slots: {default: 'Chip'}},
  {name: 'count-custom-label', props: {count: 1, label: 'Files'}, slots: {default: 'Chip'}},
  {
    name: 'count-collapsed-summary',
    props: {count: 4, defaultIsCollapsed: true, collapsedSummary: '4 attachments'},
    slots: {default: 'Chip'},
  },
  {name: 'controlled-collapsed', props: {count: 2, isCollapsed: true}, slots: {default: 'Chip'}},
  {
    name: 'meta-attrs',
    props: {count: 1, 'data-testid': 'drawer', className: 'consumer-class'},
    slots: {default: 'Chip'},
  },
] as const;

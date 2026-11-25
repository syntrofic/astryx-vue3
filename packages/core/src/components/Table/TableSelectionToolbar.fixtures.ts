// Copyright (c) Meta Platforms, Inc. and affiliates.
// TableSelectionToolbar 的 parity fixtures。

/**
 * @file TableSelectionToolbar.fixtures.ts
 * @position `node scripts/parity/parity-dom.mjs TableSelectionToolbar` 的输入。
 *
 * `selection` 只提供 SSR 需要的只读字段（hasSelection / selectedCount）；函数方法
 * `clearSelection` 不参与服务端渲染，fixtures 保持 JSON 可序列化。
 */

const noSelection = {hasSelection: false, selectedCount: 0};
const selected3 = {hasSelection: true, selectedCount: 3};
const selected1 = {hasSelection: true, selectedCount: 1};

export const fixtures = [
  {name: 'no-selection', props: {selection: noSelection}},
  {name: 'selected', props: {selection: selected3}},
  {name: 'selected-one', props: {selection: selected1}},
  {name: 'label-override', props: {selection: selected3, label: 'Bulk'}},
  {name: 'clear-label-override', props: {selection: selected3, clearLabel: 'Clear'}},
  {name: 'size-md', props: {selection: selected3, size: 'md'}},
  {name: 'size-lg', props: {selection: selected3, size: 'lg'}},
  {name: 'variant-transparent', props: {selection: selected3, variant: 'transparent'}},
  {name: 'gap-2', props: {selection: selected3, gap: 2}},
  {name: 'orientation-vertical', props: {selection: selected3, orientation: 'vertical'}},
  {name: 'start-content', props: {selection: selected3, startContent: 'Act'}},
  {
    name: 'start-and-center-content',
    props: {selection: selected3, startContent: 'Act', centerContent: 'Mid'},
  },
  {name: 'center-content-only', props: {selection: selected3, centerContent: 'Mid'}},
  {name: 'consumer-attrs', props: {selection: selected3, id: 'bulk-bar', 'data-testid': 'bulk'}},
  {name: 'consumer-class', props: {selection: selected3, className: 'my-toolbar'}},
  {name: 'dividers', props: {selection: selected3, dividers: ['top', 'bottom']}},
] as const;

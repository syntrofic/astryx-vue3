// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Typeahead.fixtures.ts
 * @output Typeahead 的 parity:dom 输入
 * @position 覆盖 size / placeholder / disabled / status / description /
 *   required / labelHidden / width 分支。
 *
 * 有意排除（docs/parity/Typeahead.md）：
 * - `value`：选中值会渲染 Token + 清除 Button（官方内嵌 Button + Tooltip，
 *   SSR 输出悬空 tooltip id），无法在 Vue 侧无损对齐；单测覆盖；
 * - `renderItem` / `startIcon`：函数/内容型不可 JSON 序列化。
 */

export interface TypeaheadFixture {
  name: string;
  props: Record<string, unknown>;
}

const searchSource = {};

export const fixtures: readonly TypeaheadFixture[] = [
  {name: 'default', props: {label: 'Search', searchSource}},
  {
    name: 'placeholder-custom',
    props: {label: 'Search', searchSource, placeholder: 'Find people'},
  },
  {name: 'size-sm', props: {label: 'Search', searchSource, size: 'sm'}},
  {name: 'size-lg', props: {label: 'Search', searchSource, size: 'lg'}},
  {
    name: 'disabled',
    props: {label: 'Search', searchSource, isDisabled: true},
  },
  {
    name: 'status-error',
    props: {
      label: 'Search',
      searchSource,
      status: {type: 'error', message: 'Search is unavailable'},
    },
  },
  {
    name: 'status-warning-detached',
    props: {
      label: 'Search',
      searchSource,
      status: {type: 'warning', message: 'Careful'},
      statusVariant: 'detached',
    },
  },
  {
    name: 'description-required',
    props: {
      label: 'Search',
      searchSource,
      description: 'Find people by name',
      isRequired: true,
    },
  },
  {
    name: 'label-hidden',
    props: {label: 'Search', searchSource, isLabelHidden: true},
  },
  {
    name: 'width-string',
    props: {label: 'Search', searchSource, width: '320px'},
  },
  {
    name: 'is-default-search-config',
    props: {
      label: 'Search',
      searchSource,
      minQueryLength: 2,
      debounceMs: 200,
      maxMenuItems: 5,
      hasEntriesOnFocus: false,
    },
  },
];

// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file CommandPalette.fixtures.ts
 * @output CommandPalette 的 parity:dom 输入
 * @position 覆盖 inline / modal / 打开与关闭 / 自定义空态文案 / 尺寸 / className。
 *
 * 说明（见 docs/parity/CommandPalette.md）：
 * - `searchSource` 用普通空对象 `{}`：SSR 首帧不调用 search/bootstrap（官方在
 *   effect 里启动搜索），与 Typeahead fixtures 的既有约定一致；
 * - `renderItem` / `input` / `footer` 是函数/内容型，不可 JSON 序列化，由
 *   CommandPalette.test.ts 覆盖；
 * - 默认（无查询、无结果）列表区渲染 `emptyBootstrapText` 空态，SSR 可确定性比较。
 */

const searchSource = {};

export const fixtures = [
  {name: 'inline-default', props: {isOpen: true, isInline: true, searchSource}},
  {
    name: 'inline-custom-texts',
    props: {
      isOpen: true,
      isInline: true,
      searchSource,
      label: 'Quick actions',
      emptyBootstrapText: 'Start typing to search',
      emptySearchText: 'Nothing matched',
    },
  },
  {name: 'modal-open', props: {isOpen: true, searchSource}},
  {name: 'modal-closed', props: {isOpen: false, searchSource}},
  {
    name: 'width-and-height-strings',
    props: {
      isOpen: true,
      isInline: true,
      searchSource,
      width: '50%',
      maxHeight: '60vh',
    },
  },
  {
    name: 'width-number',
    props: {isOpen: true, isInline: true, searchSource, width: 720, maxHeight: 600},
  },
  {
    name: 'aria-label',
    props: {'aria-label': 'Spotlight', isOpen: true, isInline: true, searchSource},
  },
  {
    name: 'class-name',
    props: {
      isOpen: true,
      isInline: true,
      searchSource,
      className: 'consumer-palette',
    },
  },
] as const;

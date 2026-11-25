// Copyright (c) Meta Platforms, Inc. and affiliates.
// MetadataList 的 parity fixtures（docs/02 §7）。
//
// fixtures 只含可 JSON 序列化的 props；子元素用元素 schema 表达（harness 两侧
// 用同一 schema 渲染）。MetadataList 的 children 官方要求 MetadataListItem，
// 而 fixtures 的元素 schema 只能表达原生元素 —— 因此这里用 `<div>` 占位验证
// 容器的 DOM 结构 / data-* / 折叠按钮 / 动态列模板；MetadataListItem 的
// `<dt>/<dd>` 语义由 MetadataListItem.fixtures.ts 独立验证，两者组合的上下文
// 布局由单测（mount）覆盖。

const item = (text: string) => ({
  tag: 'div',
  attrs: {},
  slots: {default: text},
});

const twoItems = {default: [item('Ada'), item('Active')]};
const threeItems = {default: [item('Ada'), item('Active'), item('Admin')]};

export const fixtures = [
  {name: 'default', props: {}, slots: twoItems},
  {name: 'columns-single', props: {columns: 'single'}, slots: twoItems},
  {name: 'columns-multi', props: {columns: 'multi'}, slots: twoItems},
  {name: 'columns-number-1', props: {columns: 1}, slots: twoItems},
  {name: 'columns-number-2', props: {columns: 2}, slots: twoItems},
  {name: 'columns-number-3', props: {columns: 3}, slots: threeItems},
  {name: 'label-top', props: {label: {position: 'top'}}, slots: twoItems},
  {
    name: 'label-width-number',
    props: {label: {width: 120}},
    slots: twoItems,
  },
  {
    name: 'label-width-string',
    props: {label: {width: '8rem'}},
    slots: twoItems,
  },
  {
    name: 'columns-number-2-label-start',
    props: {columns: 2, label: {position: 'start'}},
    slots: twoItems,
  },
  {
    name: 'columns-multi-label-start',
    props: {columns: 'multi', label: {position: 'start'}},
    slots: twoItems,
  },
  {name: 'orientation-horizontal', props: {orientation: 'horizontal'}, slots: twoItems},
  {
    name: 'orientation-horizontal-columns-ignored',
    props: {orientation: 'horizontal', columns: 2, maxNumOfItems: 1},
    slots: twoItems,
  },
  {name: 'title', props: {title: 'Details'}, slots: twoItems},
  {name: 'title-empty-string', props: {title: ''}, slots: twoItems},
  {name: 'title-number', props: {title: 0}, slots: twoItems},
  {name: 'max-items-collapsed', props: {maxNumOfItems: 2}, slots: threeItems},
  {name: 'max-items-not-exceeded', props: {maxNumOfItems: 5}, slots: threeItems},
  {name: 'data-testid', props: {'data-testid': 'meta'}, slots: twoItems},
  {
    name: 'title-and-max-items',
    props: {title: 'Details', maxNumOfItems: 1},
    slots: threeItems,
  },
] as const;

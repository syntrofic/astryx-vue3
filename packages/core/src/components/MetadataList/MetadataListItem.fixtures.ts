// Copyright (c) Meta Platforms, Inc. and affiliates.
// MetadataListItem 的 parity fixtures（docs/02 §7）。
//
// 独立渲染（无父级 MetadataListContext）→ 官方默认 label position 'start'，
// 输出 `<dt>/<dd>` 兄弟节点。stacked 布局需要父级上下文，fixtures 无法表达
// 跨组件上下文，由单测覆盖（见 docs/parity/MetadataListItem.md）。

const value = (text: string) => ({default: text});

export const fixtures = [
  {name: 'default', props: {label: 'Name'}, slots: value('Ada')},
  {name: 'label-and-text', props: {label: 'Status'}, slots: value('Active')},
  {
    name: 'label-long-value',
    props: {label: 'Description'},
    slots: value('A long value that wraps inside its grid track'),
  },
  {
    name: 'data-testid',
    props: {label: 'Name', 'data-testid': 'meta-item'},
    slots: value('Ada'),
  },
  {
    name: 'consumer-attrs',
    props: {label: 'Name', id: 'item-1', 'aria-label': 'labeled'},
    slots: value('Ada'),
  },
  {
    name: 'consumer-class',
    props: {label: 'Name', className: 'my-item'},
    slots: value('Ada'),
  },
] as const;

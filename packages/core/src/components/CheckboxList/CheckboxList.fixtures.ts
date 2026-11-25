// Copyright (c) Meta Platforms, Inc. and affiliates.
// CheckboxList 的 parity fixtures（docs/02 §7）：同一份 props 供 React 官方版与 Vue 版比对。

/**
 * @file CheckboxList.fixtures.ts
 * @output parity:dom 的输入：覆盖 density 两档、hasDividers、disabled、required、
 *   description、labelHidden、status、width、collection 模式与占位子节点分支。
 * @position props 必须可 JSON 序列化。插槽子节点只用元素 schema——CheckboxListItem
 *   是组件，harness 无法在 fixtures 中渲染；其 DOM 由 CheckboxListItem.fixtures.ts
 *   （standalone 模式）与组件测试覆盖。
 */

export interface CheckboxListFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

export const fixtures: readonly CheckboxListFixture[] = [
  {name: 'default', props: {label: 'Notifications'}},
  {
    name: 'collection-mode',
    props: {label: 'Notifications', value: ['email']},
  },
  {
    name: 'collection-mode-required',
    props: {label: 'Notifications', value: [], isRequired: true},
  },
  {name: 'density-compact', props: {label: 'Compact', density: 'compact'}},
  {name: 'has-dividers', props: {label: 'Divided', hasDividers: true}},
  {name: 'disabled', props: {label: 'Disabled group', isDisabled: true}},
  {name: 'read-only', props: {label: 'Read only group', isReadOnly: true}},
  {
    name: 'description',
    props: {label: 'Notifications', description: 'Choose the channels you want'},
  },
  {name: 'label-hidden', props: {label: 'Hidden label', isLabelHidden: true}},
  {name: 'optional', props: {label: 'Optional group', isOptional: true}},
  {name: 'required', props: {label: 'Required group', isRequired: true}},
  {
    name: 'status-error',
    props: {
      label: 'Invalid group',
      status: {type: 'error', message: 'Choose at least one channel'},
    },
  },
  {name: 'width-number', props: {label: 'Fixed width', width: 240}},
  {
    name: 'with-child',
    props: {label: 'Group with content'},
    slots: {default: {tag: 'li', attrs: {}, slots: {default: 'Item'}}},
  },
  {
    name: 'with-two-children',
    props: {label: 'Group with content'},
    slots: {
      default: [
        {tag: 'li', attrs: {}, slots: {default: 'One'}},
        {tag: 'li', attrs: {}, slots: {default: 'Two'}},
      ],
    },
  },
] as const;

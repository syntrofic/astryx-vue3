// Copyright (c) Meta Platforms, Inc. and affiliates.
// RadioList 的 parity fixtures（docs/02 §7）：同一份 props 供 React 官方版与 Vue 版比对。

/**
 * @file RadioList.fixtures.ts
 * @output parity:dom 的输入：覆盖 vertical/horizontal、size、disabled、description、
 *   labelHidden、required/optional、status、width、htmlName 与占位子节点分支。
 * @position fixtures 中的 props 必须可 JSON 序列化（禁止函数 / xstyle / VNode）。
 *   插槽子节点只用元素 schema（RadioListItem 是组件，harness 无法在 fixtures 里
 *   渲染——其 DOM 由 `RadioListItem` 的组件测试覆盖，见 docs/parity/RadioList.md）。
 */

export interface RadioListFixture {
  name: string;
  props: Record<string, unknown>;
  slots?: Record<string, unknown>;
}

export const fixtures: readonly RadioListFixture[] = [
  {name: 'default', props: {label: 'Notification preference', value: ''}},
  {name: 'selected', props: {label: 'Notification preference', value: 'email'}},
  {
    name: 'orientation-horizontal',
    props: {label: 'Inline choice', value: 'a', orientation: 'horizontal'},
  },
  {name: 'size-sm', props: {label: 'Small', value: '', size: 'sm'}},
  {name: 'disabled', props: {label: 'Disabled group', value: '', isDisabled: true}},
  {
    name: 'description',
    props: {label: 'Plan', value: 'pro', description: 'Pick the plan that fits'},
  },
  {name: 'label-hidden', props: {label: 'Hidden label', value: '', isLabelHidden: true}},
  {name: 'required', props: {label: 'Required group', value: '', isRequired: true}},
  {name: 'optional', props: {label: 'Optional group', value: '', isOptional: true}},
  {
    name: 'status-error',
    props: {
      label: 'Invalid group',
      value: '',
      isRequired: true,
      status: {type: 'error', message: 'Pick one option'},
    },
  },
  {name: 'width-number', props: {label: 'Fixed width', value: '', width: 240}},
  {name: 'html-name', props: {label: 'Named group', value: '', htmlName: 'plan'}},
  {
    name: 'label-tooltip',
    props: {
      label: 'Notification preference',
      value: '',
      labelTooltip: 'Choose how we contact you',
    },
  },
  {
    name: 'disabled-message',
    props: {
      label: 'Locked group',
      value: '',
      isDisabled: true,
      disabledMessage: 'You need the Editor role to change this',
    },
  },
  {
    name: 'with-child',
    props: {label: 'Group with content', value: ''},
    slots: {default: {tag: 'span', attrs: {}, slots: {default: 'Option'}}},
  },
  {
    name: 'with-two-children',
    props: {label: 'Group with content', value: 'a'},
    slots: {
      default: [
        {tag: 'span', attrs: {}, slots: {default: 'One'}},
        {tag: 'span', attrs: {}, slots: {default: 'Two'}},
      ],
    },
  },
] as const;

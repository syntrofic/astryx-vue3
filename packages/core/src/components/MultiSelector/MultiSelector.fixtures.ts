// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file MultiSelector.fixtures.ts
 * @output MultiSelector 的 parity:dom 输入
 * @position 覆盖 triggerDisplay（count/labels/badges）/ variant / size /
 *   status / disabled / readOnly / loading / placeholder / htmlName /
 *   description / hasSearch / sections 分支。props 全部 JSON 可序列化。
 *
 * 有意排除（docs/parity/MultiSelector.md）：
 * - hasClear / statusVariant='tooltip' / disabledMessage：官方清除按钮与
 *   Tooltip 的惰性哨兵 + 悬空描述 id 无法在 Vue 侧无损对齐；
 * - renderTrigger / renderOption / formatValue：函数不可 JSON 序列化（单测覆盖）。
 */

export interface MultiSelectorFixture {
  name: string;
  props: Record<string, unknown>;
}

const fruits = ['Apple', 'Banana', 'Cherry', 'Date', 'Elderberry', 'Fig'];

export const fixtures: readonly MultiSelectorFixture[] = [
  {name: 'default', props: {label: 'Fruit', options: fruits, value: []}},
  {
    name: 'selected-two',
    props: {label: 'Fruit', options: fruits, value: ['Apple', 'Cherry']},
  },
  {name: 'selected-six', props: {label: 'Fruit', options: fruits, value: fruits}},
  {
    name: 'placeholder-custom',
    props: {label: 'Fruit', options: fruits, value: [], placeholder: 'Pick fruits'},
  },
  {
    name: 'trigger-display-labels',
    props: {
      label: 'Fruit',
      options: fruits,
      value: ['Apple', 'Banana', 'Cherry', 'Date'],
      triggerDisplay: 'labels',
    },
  },
  {
    name: 'trigger-display-badges',
    props: {
      label: 'Fruit',
      options: fruits,
      value: ['Apple', 'Banana', 'Cherry', 'Date'],
      triggerDisplay: 'badges',
      maxBadges: 2,
    },
  },
  {
    name: 'option-objects',
    props: {
      label: 'Fruit',
      options: [
        {value: 'apple', label: 'Apple'},
        {value: 'banana', label: 'Banana', disabled: true},
      ],
      value: ['apple'],
    },
  },
  {
    name: 'sections-dividers',
    props: {
      label: 'Fruit',
      options: [
        {type: 'section', title: 'A', options: ['A1', 'A2']},
        {type: 'divider'},
        {type: 'section', title: 'B', options: ['B1']},
      ],
      value: ['A2'],
    },
  },
  {name: 'size-sm', props: {label: 'Fruit', options: fruits, size: 'sm', value: ['Fig']}},
  {name: 'size-lg', props: {label: 'Fruit', options: fruits, size: 'lg', value: ['Fig']}},
  {
    name: 'variant-secondary',
    props: {label: 'Fruit', options: fruits, variant: 'secondary', value: ['Fig']},
  },
  {
    name: 'variant-ghost-sm',
    props: {
      label: 'Fruit',
      options: fruits,
      variant: 'ghost',
      size: 'sm',
      value: ['Fig'],
    },
  },
  {
    name: 'disabled',
    props: {label: 'Fruit', options: fruits, value: ['Fig'], isDisabled: true},
  },
  {
    name: 'readonly',
    props: {label: 'Fruit', options: fruits, value: ['Fig'], isReadOnly: true},
  },
  {
    name: 'loading',
    props: {label: 'Fruit', options: fruits, value: ['Fig'], isLoading: true},
  },
  {
    name: 'status-error',
    props: {
      label: 'Fruit',
      options: fruits,
      value: ['Fig'],
      status: {type: 'error', message: 'Pick at least two'},
    },
  },
  {
    name: 'status-secondary-detached',
    props: {
      label: 'Fruit',
      options: fruits,
      value: ['Fig'],
      variant: 'secondary',
      status: {type: 'warning', message: 'Careful'},
    },
  },
  {
    name: 'description-required',
    props: {
      label: 'Fruit',
      description: 'Pick any fruits',
      isRequired: true,
      options: fruits,
      value: [],
    },
  },
  {
    name: 'has-search',
    props: {
      label: 'Fruit',
      options: fruits,
      value: ['Fig'],
      hasSearch: true,
    },
  },
  {
    name: 'html-name',
    props: {
      label: 'Fruit',
      options: fruits,
      value: ['Apple', 'Fig'],
      htmlName: 'fruits',
    },
  },
  {
    name: 'html-name-disabled',
    props: {
      label: 'Fruit',
      options: fruits,
      value: ['Apple'],
      htmlName: 'fruits',
      isDisabled: true,
    },
  },
  {
    name: 'has-select-all',
    props: {
      label: 'Fruit',
      options: fruits,
      value: [],
      hasSelectAll: true,
    },
  },
  {
    name: 'is-default-open',
    props: {
      label: 'Fruit',
      options: fruits,
      value: ['Fig'],
      isDefaultOpen: true,
    },
  },
  {
    name: 'width-string',
    props: {label: 'Fruit', options: fruits, value: [], width: '320px'},
  },
];

// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Selector.fixtures.ts
 * @output parity:dom 输入（React 官方 vs Vue SSR 同一份 props）
 * @position 覆盖每个 variant / size / status / statusVariant / disabled /
 *   readOnly / hasSearch / isLoading / width / description / optionality 分支。
 *   props 必须可 JSON 序列化（禁止函数 / xstyle / VNode）。
 *
 * 有意排除（见 docs/parity/Selector.md「L2 未覆盖」）：
 * - hasClear：官方清除按钮内嵌 Button + Tooltip，SSR 输出悬空 tooltip id
 *   （`aria-describedby="_R_21d_"`）与 Tooltip 的惰性 `<template>` 哨兵，
 *   无法在 Vue 侧无损对齐（Tooltip 子系统未移植）；
 * - statusVariant='tooltip' / disabledMessage：同上（Tooltip 哨兵 + 悬空 id）；
 * - renderOption / renderValue / startIcon：函数或 ReactNode 不可 JSON 序列化；
 * - presentation='bottom-sheet'：SSR 的 activePresentation 由媒体查询决定，
 *   Node 环境下两侧都解析为 popover，但与真实浏览器不一致，故不纳入 L2。
 */

export interface SelectorFixture {
  name: string;
  props: Record<string, unknown>;
}

export const fixtures: readonly SelectorFixture[] = [
  {name: 'default', props: {label: 'Fruit', options: ['Apple', 'Banana', 'Cherry']}},
  {
    name: 'with-value',
    props: {
      label: 'Fruit',
      options: ['Apple', 'Banana', 'Cherry'],
      value: 'Banana',
    },
  },
  {
    name: 'placeholder-custom',
    props: {
      label: 'Fruit',
      options: ['Apple', 'Banana'],
      placeholder: 'Pick a fruit',
    },
  },
  {
    name: 'value-not-in-options',
    props: {label: 'Fruit', options: ['Apple'], value: 'Missing'},
  },
  {
    name: 'option-objects',
    props: {
      label: 'Owner',
      options: [
        {value: 'jane', label: 'Jane Doe', description: 'Engineer'},
        {value: 'sam', label: 'Sam Lee'},
      ],
      value: 'jane',
    },
  },
  {
    name: 'sections-and-dividers',
    props: {
      label: 'Group',
      options: [
        {type: 'section', title: 'A', options: ['A1', 'A2']},
        {type: 'divider'},
        {type: 'section', title: 'B', options: ['B1']},
      ],
      value: 'A2',
    },
  },
  {name: 'size-sm', props: {label: 'Fruit', options: ['Apple'], size: 'sm'}},
  {name: 'size-md', props: {label: 'Fruit', options: ['Apple'], size: 'md'}},
  {name: 'size-lg', props: {label: 'Fruit', options: ['Apple'], size: 'lg'}},
  {
    name: 'variant-secondary',
    props: {label: 'Fruit', options: ['Apple'], variant: 'secondary'},
  },
  {
    name: 'variant-secondary-sm',
    props: {
      label: 'Fruit',
      options: ['Apple'],
      variant: 'secondary',
      size: 'sm',
      value: 'Apple',
    },
  },
  {
    name: 'variant-ghost',
    props: {label: 'Fruit', options: ['Apple'], variant: 'ghost', size: 'lg'},
  },
  {
    name: 'description',
    props: {
      label: 'Owner',
      description: 'Who can edit this page',
      options: ['Jane', 'Sam'],
      value: 'Jane',
    },
  },
  {
    name: 'description-optional',
    props: {
      label: 'Owner',
      description: 'Who can edit this page',
      options: ['Jane'],
      isOptional: true,
    },
  },
  {name: 'is-required', props: {label: 'Owner', options: ['Jane'], isRequired: true}},
  {
    name: 'label-hidden',
    props: {label: 'Owner', options: ['Jane'], isLabelHidden: true},
  },
  {
    name: 'is-disabled',
    props: {label: 'Owner', options: ['Jane'], isDisabled: true, value: 'Jane'},
  },
  {
    name: 'is-disabled-required',
    props: {
      label: 'Owner',
      options: ['Jane'],
      isDisabled: true,
      isRequired: true,
    },
  },
  {
    name: 'is-readonly',
    props: {label: 'Owner', options: ['Jane', 'Sam'], isReadOnly: true, value: 'Jane'},
  },
  {
    name: 'is-readonly-required',
    props: {
      label: 'Owner',
      options: ['Jane'],
      isReadOnly: true,
      isRequired: true,
      value: 'Jane',
    },
  },
  {
    name: 'status-error-no-message',
    props: {
      label: 'Owner',
      options: ['Jane'],
      status: {type: 'error'},
      value: 'Jane',
    },
  },
  {
    name: 'status-error-message',
    props: {
      label: 'Owner',
      options: ['Jane'],
      status: {type: 'error', message: 'This field is required'},
    },
  },
  {
    name: 'status-warning-message',
    props: {
      label: 'Owner',
      options: ['Jane'],
      status: {type: 'warning', message: 'Check this value'},
      value: 'Jane',
    },
  },
  {
    name: 'status-success-detached',
    props: {
      label: 'Owner',
      options: ['Jane'],
      status: {type: 'success', message: 'Saved'},
      statusVariant: 'detached',
      value: 'Jane',
    },
  },
  {
    name: 'status-secondary-detached-default',
    props: {
      label: 'Owner',
      options: ['Jane'],
      variant: 'secondary',
      status: {type: 'warning', message: 'Careful'},
      value: 'Jane',
    },
  },
  {
    name: 'has-search',
    props: {
      label: 'Owner',
      options: ['Jane', 'Sam'],
      hasSearch: true,
      value: 'Jane',
    },
  },
  {
    name: 'has-search-no-value',
    props: {
      label: 'Owner',
      options: ['Jane', 'Sam'],
      hasSearch: true,
      searchPlaceholder: 'Search people',
    },
  },
  {
    name: 'is-loading',
    props: {label: 'Owner', options: ['Jane'], isLoading: true, value: 'Jane'},
  },
  {
    name: 'width-string',
    props: {label: 'Owner', options: ['Jane'], width: '320px'},
  },
  {
    name: 'width-number',
    props: {label: 'Owner', options: ['Jane'], width: 240},
  },
  {
    name: 'html-name',
    props: {
      label: 'Owner',
      options: ['Jane'],
      value: 'Jane',
      htmlName: 'owner',
    },
  },
  {
    name: 'html-name-disabled',
    props: {
      label: 'Owner',
      options: ['Jane'],
      value: 'Jane',
      htmlName: 'owner',
      isDisabled: true,
    },
  },
  {
    name: 'is-default-open',
    props: {
      label: 'Owner',
      options: ['Jane', 'Sam'],
      isDefaultOpen: true,
      value: 'Jane',
    },
  },
  {
    name: 'data-testid',
    props: {
      label: 'Owner',
      options: ['Jane'],
      value: 'Jane',
      'data-testid': 'owner-selector',
    },
  },
  {
    name: 'disabled-option-selected',
    props: {
      label: 'Owner',
      options: [{value: 'jane', label: 'Jane', disabled: true}, 'Sam'],
      value: 'jane',
    },
  },
];

// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file PowerSearch.fixtures.ts
 * @output PowerSearch 的 parity:dom 输入
 * @position 覆盖：默认空态 / label 显示 / placeholder / size / 带过滤器
 *   （交互 token + EndLane）/ read-only / disabled / resultCount / endContent /
 *   data-testid。所有 props 可 JSON 序列化（config 是纯对象）。
 *
 * 注意：`hasClear:false` 用于带过滤器的 fixtures：官方 Clear all 按钮内部复用
 * InputClearButton 与提示组件，包含名称去重和 live region。该组合
 * 不在 L2 范围内（行为由 PowerSearch.test.ts 覆盖），见 docs/parity/PowerSearch.md。
 */

export interface PowerSearchFixture {
  name: string;
  props: Record<string, unknown>;
}

const config = {
  name: 'IssueSearch',
  fields: [
    {
      key: 'title',
      label: 'Title',
      operators: [
        {key: 'contains', label: 'contains', value: {type: 'string'}},
        {key: 'is', label: 'is', value: {type: 'string'}},
      ],
    },
    {
      key: 'status',
      label: 'Status',
      group: 'Meta',
      description: 'Current status',
      operators: [
        {
          key: 'is',
          label: 'is',
          value: {
            type: 'enum',
            values: [
              {value: 'open', label: 'Open'},
              {value: 'closed', label: 'Closed'},
            ],
          },
        },
        {
          key: 'is_not',
          label: 'is not',
          value: {
            type: 'enum',
            values: [
              {value: 'open', label: 'Open'},
              {value: 'closed', label: 'Closed'},
            ],
          },
        },
      ],
    },
    {
      key: 'priority',
      label: 'Priority',
      group: 'Meta',
      operators: [
        {
          key: 'is',
          label: 'is',
          value: {
            type: 'enum',
            values: [
              {value: 'p1', label: 'P1'},
              {value: 'p2', label: 'P2'},
            ],
          },
        },
      ],
    },
    {
      key: 'archived',
      label: 'Archived',
      operators: [
        {key: 'is_true', label: 'is true', value: {type: 'empty'}},
        {key: 'is_false', label: 'is false', value: {type: 'empty'}},
      ],
    },
    {
      key: 'created',
      label: 'Created',
      operators: [
        {key: 'after', label: 'is after', value: {type: 'date_absolute'}},
      ],
    },
    {
      key: 'score',
      label: 'Score',
      operators: [
        {
          key: 'greater_than',
          label: 'is greater than',
          value: {type: 'float', units: 'pts'},
        },
      ],
    },
  ],
};

const filters = [
  {
    field: 'status',
    operator: 'is',
    value: {type: 'enum', value: 'open'},
  },
  {
    field: 'archived',
    operator: 'is_true',
    value: {type: 'empty'},
  },
];

export const fixtures: readonly PowerSearchFixture[] = [
  {name: 'default', props: {config, filters: []}},
  {
    name: 'sheet-status',
    props: {config, presentation: 'bottom-sheet', filters: [], status: {type: 'error', message: 'Invalid filter'}},
  },
  {
    name: 'sheet-status-tooltip',
    props: {config, presentation: 'bottom-sheet', filters: [], status: {type: 'warning', message: 'Filters incomplete'}, statusVariant: 'tooltip'},
  },
  {
    name: 'sheet-tokens-and-results',
    props: {config, presentation: 'bottom-sheet', filters, resultCount: 12},
  },
  {
    name: 'label-shown',
    props: {config, filters: [], isLabelHidden: false, label: 'Filters'},
  },
  {
    name: 'placeholder-custom',
    props: {config, filters: [], placeholder: 'Search issues…'},
  },
  {name: 'size-sm', props: {config, filters: [], size: 'sm'}},
  {name: 'size-lg', props: {config, filters: [], size: 'lg'}},
  {
    name: 'filters',
    props: {config, filters, hasClear: false},
  },
  {
    name: 'filters-size-sm',
    props: {config, filters, hasClear: false, size: 'sm'},
  },
  {
    name: 'read-only-filters',
    props: {config, filters, isReadOnly: true},
  },
  {
    name: 'disabled-filters',
    props: {config, filters, isDisabled: true},
  },
  {
    name: 'disabled-empty',
    props: {config, filters: [], isDisabled: true},
  },
  {name: 'result-count', props: {config, filters: [], resultCount: 12}},
  {
    name: 'result-count-string',
    props: {config, filters: [], resultCount: 'No matches'},
  },
  {
    name: 'result-count-end-content',
    props: {config, filters: [], resultCount: 3, endContent: 'XYZ'},
  },
  {
    name: 'data-testid',
    props: {config, filters: [], 'data-testid': 'issue-search'},
  },
];

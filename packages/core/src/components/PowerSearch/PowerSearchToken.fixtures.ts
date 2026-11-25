// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file PowerSearchToken.fixtures.ts
 * @output PowerSearchToken 的 parity:dom 输入
 * @position 覆盖：enum 值 / 空 operator / string 值 / 数字带单位 / disabled。
 *   官方组件只渲染 Token（无回调时纯展示），props 全部可 JSON 序列化。
 */

export interface PowerSearchTokenFixture {
  name: string;
  props: Record<string, unknown>;
}

const config = {
  name: 'TokenFixture',
  fields: [
    {
      key: 'status',
      label: 'Status',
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
      ],
    },
    {
      key: 'title',
      label: 'Title',
      operators: [
        {key: 'contains', label: 'contains', value: {type: 'string'}},
      ],
    },
    {
      key: 'archived',
      label: 'Archived',
      operators: [{key: 'is_true', label: 'is true', value: {type: 'empty'}}],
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

const field = (key: string) =>
  config.fields.find(candidate => candidate.key === key);
const operator = (fieldKey: string, key: string) =>
  field(fieldKey)?.operators.find(candidate => candidate.key === key);

const statusField = field('status')!;
const statusOperator = operator('status', 'is')!;
const titleField = field('title')!;
const titleOperator = operator('title', 'contains')!;
const archivedField = field('archived')!;
const archivedOperator = operator('archived', 'is_true')!;
const scoreField = field('score')!;
const scoreOperator = operator('score', 'greater_than')!;

export const fixtures: readonly PowerSearchTokenFixture[] = [
  {
    name: 'enum',
    props: {
      config,
      field: statusField,
      operator: statusOperator,
      filter: {
        field: 'status',
        operator: 'is',
        value: {type: 'enum', value: 'open'},
      },
      maxLength: 40,
    },
  },
  {
    name: 'empty-operator',
    props: {
      config,
      field: archivedField,
      operator: archivedOperator,
      filter: {
        field: 'archived',
        operator: 'is_true',
        value: {type: 'empty'},
      },
      maxLength: 40,
    },
  },
  {
    name: 'string',
    props: {
      config,
      field: titleField,
      operator: titleOperator,
      filter: {
        field: 'title',
        operator: 'contains',
        value: {type: 'string', value: 'billing bug'},
      },
      maxLength: 40,
    },
  },
  {
    name: 'number-units',
    props: {
      config,
      field: scoreField,
      operator: scoreOperator,
      filter: {
        field: 'score',
        operator: 'greater_than',
        value: {type: 'float', value: 12.5},
      },
      maxLength: 40,
    },
  },
  {
    name: 'disabled',
    props: {
      config,
      field: statusField,
      operator: statusOperator,
      filter: {
        field: 'status',
        operator: 'is',
        value: {type: 'enum', value: 'closed'},
      },
      maxLength: 40,
      isDisabled: true,
    },
  },
];

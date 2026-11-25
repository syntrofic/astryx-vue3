// Copyright (c) Meta Platforms, Inc. and affiliates.
// Table 的 parity fixtures（docs/02 §7 / parity-dom 输入）。

/**
 * @file Table.fixtures.ts
 * @output data 模式（列/密度/分隔线/条带/hover/对齐/宽度/aria 行索引/空状态/自动列）
 *   与 children 模式的 fixtures
 * @position `node scripts/parity/parity-dom.mjs Table` 的输入。
 *
 * 说明：children 分支的 slot 用原始元素 schema（parity harness 只能构造原生元素）；
 * data 模式完全由服务端渲染覆盖。
 */

const rows = [
  {name: 'Alice Chen', role: 'Engineer', status: 'Active'},
  {name: 'Bob Smith', role: 'Designer', status: 'Away'},
  {name: 'Carol Wu', role: 'PM', status: 'Active'},
] as const;

const columns = [
  {key: 'name', header: 'Name'},
  {key: 'role', header: 'Role'},
  {key: 'status', header: 'Status'},
];

const childrenTbody = {
  tag: 'tbody',
  attrs: {},
  slots: {
    default: {
      tag: 'tr',
      attrs: {},
      slots: {
        default: [
          {tag: 'td', attrs: {}, slots: {default: 'Alice'}},
          {tag: 'td', attrs: {}, slots: {default: '30'}},
        ],
      },
    },
  },
};

const childrenFull = [
  {
    tag: 'thead',
    attrs: {},
    slots: {
      default: {
        tag: 'tr',
        attrs: {},
        slots: {
          default: [
            {tag: 'th', attrs: {scope: 'col'}, slots: {default: 'Name'}},
            {tag: 'th', attrs: {scope: 'col'}, slots: {default: 'Age'}},
          ],
        },
      },
    },
  },
  {
    tag: 'tbody',
    attrs: {},
    slots: {
      default: {
        tag: 'tr',
        attrs: {},
        slots: {
          default: [
            {tag: 'td', attrs: {}, slots: {default: 'Alice'}},
            {tag: 'td', attrs: {}, slots: {default: '30'}},
          ],
        },
      },
    },
  },
  {
    tag: 'tfoot',
    attrs: {},
    slots: {
      default: {
        tag: 'tr',
        attrs: {},
        slots: {
          default: {
            tag: 'td',
            attrs: {colspan: '2'},
            slots: {default: 'Total: 1'},
          },
        },
      },
    },
  },
];

export const fixtures = [
  // ---- data 模式：默认 / 变体 ----
  {name: 'data-default', props: {data: rows, columns}},
  {name: 'data-auto-columns', props: {data: rows}},
  {
    name: 'data-density-compact',
    props: {data: rows, columns, density: 'compact'},
  },
  {
    name: 'data-density-spacious',
    props: {data: rows, columns, density: 'spacious'},
  },
  {
    name: 'data-dividers-columns',
    props: {data: rows, columns, dividers: 'columns'},
  },
  {name: 'data-dividers-grid', props: {data: rows, columns, dividers: 'grid'}},
  {name: 'data-dividers-none', props: {data: rows, columns, dividers: 'none'}},
  {
    name: 'data-striped',
    props: {data: rows, columns, isStriped: true},
  },
  {
    name: 'data-hover',
    props: {data: rows, columns, hasHover: true},
  },
  {
    name: 'data-striped-hover',
    props: {data: rows, columns, isStriped: true, hasHover: true},
  },
  {
    name: 'data-vertical-align-top',
    props: {data: rows, columns, verticalAlign: 'top'},
  },
  {
    name: 'data-vertical-align-bottom',
    props: {data: rows, columns, verticalAlign: 'bottom'},
  },
  {
    name: 'data-align-center-end',
    props: {
      data: rows,
      columns: [
        {key: 'name', header: 'Name', align: 'center'},
        {key: 'role', header: 'Role', align: 'end'},
      ],
    },
  },
  {
    name: 'data-text-overflow-truncate',
    props: {data: rows, columns, textOverflow: 'truncate'},
  },
  {
    name: 'data-widths',
    props: {
      data: rows,
      columns: [
        {key: 'name', header: 'Name', width: {type: 'pixel', value: 80}},
        {
          key: 'role',
          header: 'Role',
          width: {type: 'proportional', value: 2, minWidth: 120},
        },
        {key: 'status', header: 'Status'},
      ],
    },
  },
  {
    name: 'data-header-fallback-key',
    props: {
      data: [{name: 'Alice', role: 'Engineer'}],
      columns: [{key: 'name'}, {key: 'role'}],
    },
  },
  {
    name: 'data-row-index-range',
    props: {data: rows, columns, rowIndexStart: 11, rowCount: 100},
  },
  {
    name: 'data-row-index-start-only',
    props: {data: rows, columns, rowIndexStart: 5},
  },
  // ---- data 模式：空状态分支 ----
  {
    name: 'data-empty-default-state',
    props: {data: [], columns: [{key: 'name', header: 'Name'}]},
  },
  {
    name: 'data-empty-state-false',
    props: {data: [], columns: [{key: 'name', header: 'Name'}], emptyState: false},
  },
  {
    name: 'data-empty-state-string',
    props: {
      data: [],
      columns: [{key: 'name', header: 'Name'}],
      emptyState: 'No results',
    },
  },
  // ---- 无 data / 无 children ----
  {name: 'no-data-no-children', props: {}},
  // ---- 调用方属性 ----
  {
    name: 'consumer-attrs',
    props: {
      data: rows,
      columns,
      id: 'users-table',
      className: 'my-table',
      'data-testid': 'users',
    },
  },
  {
    name: 'consumer-aria-label',
    props: {data: rows, columns, 'aria-label': 'Users'},
  },
  {
    name: 'consumer-aria-labelledby',
    props: {data: rows, columns, 'aria-labelledby': 'table-heading'},
  },
  // ---- children 模式 ----
  {name: 'children-tbody', props: {}, slots: {default: childrenTbody}},
  {name: 'children-full', props: {}, slots: {default: childrenFull}},
  {
    name: 'children-appearance',
    props: {
      density: 'compact',
      dividers: 'grid',
      isStriped: true,
      hasHover: true,
      verticalAlign: 'top',
      textOverflow: 'truncate',
    },
    slots: {default: childrenTbody},
  },
  {
    name: 'children-consumer',
    props: {className: 'my-table', 'data-testid': 'children'},
    slots: {default: childrenTbody},
  },
] as const;

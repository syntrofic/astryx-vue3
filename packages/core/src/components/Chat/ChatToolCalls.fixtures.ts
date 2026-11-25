// Copyright (c) Meta Platforms, Inc. and affiliates.
// ChatToolCalls parity fixtures。

/**
 * @file ChatToolCalls.fixtures.ts
 * @output ChatToolCalls 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs ChatToolCalls` 的输入。
 *
 * 覆盖：空数组（返回 null）、单条 × 4 个 status、单条带 node/target/
 * duration/additions/deletions/stats、多条折叠/展开/受控展开/自定义 label、
 * className。`resultDetail`（ReactNode）与函数 props 由单测覆盖。
 */

export const CHAT_TOOL_STATUSES = ['pending', 'running', 'complete', 'error'] as const;

export const fixtures = [
  {name: 'empty-calls', props: {calls: []}},
  ...CHAT_TOOL_STATUSES.map(status => ({
    name: `single-${status}`,
    props: {calls: [{name: 'search', status}]},
  })),
  {
    name: 'single-rich',
    props: {
      calls: [
        {
          name: 'edit',
          status: 'complete',
          target: 'Button.tsx',
          node: 'navi',
          duration: '1.2s',
          additions: 12,
          deletions: 3,
          stats: 'stats',
        },
      ],
    },
  },
  {
    name: 'single-error-message',
    props: {calls: [{name: 'run', status: 'error', errorMessage: 'boom'}]},
  },
  {
    name: 'multiple-collapsed',
    props: {
      calls: [
        {name: 'read', status: 'complete'},
        {name: 'write', status: 'complete'},
        {name: 'test', status: 'running', target: 'yarn test'},
      ],
    },
  },
  {
    name: 'multiple-expanded',
    props: {
      calls: [
        {name: 'read', status: 'complete'},
        {name: 'write', status: 'complete'},
      ],
      defaultIsExpanded: true,
    },
  },
  {
    name: 'multiple-controlled-expanded',
    props: {
      calls: [{name: 'a', status: 'complete'}, {name: 'b', status: 'complete'}],
      isExpanded: true,
    },
  },
  {
    name: 'multiple-custom-label',
    props: {
      calls: [{name: 'a', status: 'complete'}, {name: 'b', status: 'complete'}],
      defaultIsExpanded: true,
      label: 'All calls',
    },
  },
  {name: 'class-name', props: {calls: [{name: 'x'}], className: 'consumer-class'}},
] as const;

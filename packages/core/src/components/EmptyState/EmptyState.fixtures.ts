// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file EmptyState.fixtures.ts
 * @output `fixtures` —— parity:dom 的输入（React 官方 / Vue 版共用同一份）
 * @position L2 一致性校验数据。约束：
 * - **必须可 JSON 序列化**；
 * - 覆盖 `headingLevel` 1–6、`isCompact` 两个分支、description 有/无、
 *   以及组合（compact + description + 自定义层级）。
 * - `icon` / `actions` 是官方 ReactNode props（Vue 具名插槽），parity:dom 的
 *   fixtures harness 只向两侧传默认插槽作为 children，无法表达这两条分支，
 *   因此由 EmptyState.test.ts 单测覆盖（已登记在 docs/parity/EmptyState.md）。
 */

export interface EmptyStateFixture {
  name: string;
  props: Record<string, unknown>;
}

/**
 * 覆盖：默认（headingLevel=3、非 compact、无 description）→ 三个默认值同时体现；
 * 6 个 headingLevel；description 有无；isCompact 两分支；compact+description 组合。
 */
export const fixtures: readonly EmptyStateFixture[] = [
  {name: 'default', props: {title: 'No results found'}},
  {
    name: 'with-description',
    props: {
      title: 'No results found',
      description: 'Try adjusting your search or filters.',
    },
  },
  // 每个语义标题层级（只影响标签，不影响视觉字号）
  ...[1, 2, 3, 4, 5, 6].map(headingLevel => ({
    name: `heading-level-${headingLevel}`,
    props: {
      title: `Heading level ${headingLevel}`,
      description: 'Description text',
      headingLevel,
    },
  })),
  // 紧凑分支
  {
    name: 'compact',
    props: {title: 'Nothing here', isCompact: true},
  },
  {
    name: 'compact-with-description',
    props: {
      title: 'Nothing here',
      description: 'Add your first item.',
      isCompact: true,
    },
  },
  {
    name: 'compact-heading-level-1',
    props: {
      title: 'Compact H1',
      description: 'Compact description',
      headingLevel: 1,
      isCompact: true,
    },
  },
  {
    name: 'explicit-defaults',
    props: {
      title: 'Explicit defaults',
      headingLevel: 3,
      isCompact: false,
    },
  },
];

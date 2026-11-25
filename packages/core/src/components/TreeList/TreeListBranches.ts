// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TreeList/TreeListBranches.tsx（166 行，逐条照抄）

/**
 * @file TreeListBranches.ts
 * @input ancestorsIsLast / isLast / nestedLevel
 * @output 连接线 DOM（每个祖先层级一列 + 当前项自己的连接列）
 * @position TreeListItem 的展示子组件。官方是 .tsx 组件（无 hooks），Vue 用
 *   render 函数 1:1 翻译 JSX；样式声明集中在 TreeList.vue 的 `<style>`（见 README）。
 *
 * DOM / 内联样式契约（parity:dom 逐字符比较）：
 * - 每个连接列容器是 `div`，**内联** `inset-inline-start: calc(calc(...) + N * var(--tree-list-indent))`
 *   （官方 `mergeProps(stylex.props(styles.container), {style: {insetInlineStart: branchOffset}})`），
 *   不是 CSS 变量形态 —— 必须内联；
 * - 连接线本身是 `div`，携带稳定主题目标类 `astryx-tree-list-guide`；
 * - 官方 `verticalFull` / `verticalLast` 是同一元素上的两个可选样式，Vue 用内部修饰类区分。
 */

import {defineComponent, h, type PropType} from 'vue';
import {cx} from '../../utils';

const GUIDE_COLUMN_WIDTH = 'var(--spacing-5)';

/**
 * The guide owns its alignment to the chevron column. Its 20px container starts
 * where centering it on the natural 16px chevron leaves it after the row's 8px
 * inline padding: 8px + 16px / 2 - 20px / 2 = 6px.
 */
const GUIDE_COLUMN_START = `calc(var(--spacing-2) + var(--spacing-4) / 2 - ${GUIDE_COLUMN_WIDTH} / 2)`;

/**
 * Per-level indent width. Reads the public, themeable `--tree-list-indent`
 * lever set on the tree-list root (default `--spacing-4`, 16px), so the guide
 * lines stay aligned with the row indent when a theme retunes the step.
 */
const LEVEL_INDENT = 'var(--tree-list-indent)';

export const TreeListBranches = defineComponent({
  name: 'AstryxTreeListBranches',
  props: {
    ancestorsIsLast: {
      type: Array as PropType<ReadonlyArray<boolean>>,
      required: true,
    },
    isLast: {type: Boolean, required: true},
    nestedLevel: {type: Number, required: true},
  },
  setup(props) {
    return () => {
      const nodes = [];
      props.ancestorsIsLast.forEach((_isLast, level) => {
        const branchOffset = `calc(${GUIDE_COLUMN_START} + ${level} * ${LEVEL_INDENT})`;
        // A column holds the connector of the ancestor one level deeper, so
        // its line runs past this row while that ancestor has a sibling
        // below. The current item's own connector column (nestedLevel - 1)
        // is rendered below with its terminus or continuation style.
        const continues =
          level < props.nestedLevel - 1 && !props.ancestorsIsLast[level + 1];
        if (!continues) {
          return;
        }
        nodes.push(
          h(
            'div',
            {
              key: `ancestor-${level}`,
              class: 'astryx-tree-list__branch',
              style: {insetInlineStart: branchOffset},
            },
            [
              h('div', {
                class: cx(
                  'astryx-tree-list-guide',
                  'astryx-tree-list-guide--full',
                ),
              }),
            ],
          ),
        );
      });
      if (props.nestedLevel > 0) {
        nodes.push(
          h(
            'div',
            {
              key: 'own',
              class: 'astryx-tree-list__branch',
              style: {
                insetInlineStart: `calc(${GUIDE_COLUMN_START} + ${props.nestedLevel - 1} * ${LEVEL_INDENT})`,
              },
            },
            [
              // The last item in a group has no sibling below, so its connector
              // is clamped to the row box's bottom edge (verticalLast) instead
              // of bridging into the inter-row gap.
              h('div', {
                class: cx(
                  'astryx-tree-list-guide',
                  props.isLast
                    ? 'astryx-tree-list-guide--last'
                    : 'astryx-tree-list-guide--full',
                ),
              }),
            ],
          ),
        );
      }
      return nodes;
    };
  },
});

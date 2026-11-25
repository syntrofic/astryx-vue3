// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/useBaseTablePlugins.ts

/**
 * @file useBaseTablePlugins.ts
 * @input basePlugins（Table 自身的样式插件）+ 调用方命名插件 record
 * @output 稳定排序后的插件数组
 * @position Table 公开 hook（官方 index.ts 导出 `useBaseTablePlugins`）。
 *
 * ## 插件顺序（官方文档语义）
 * 第一方插件按固定顺序排列，保证跨调用方写法一致：
 *   1. columnSettings — 列筛选（先于 sort/selection 看到列）
 *   2. sort           — 表头排序控件
 *   3. tree           — 树列缩进 + 展开器
 *   4. selection      — 复选框列 + 行选择
 *   5. pagination     — 表格外围分页控件
 * 未知/自定义插件按 record 顺序追加在已知集合之后。
 *
 * Vue 语义差异：官方用 `useMemo` 稳定数组引用；Vue 侧调用方通常把结果放进
 * `computed`，本函数本身是纯函数（相同输入同序输出）。
 */

import type {TablePlugin} from './Table.types';
import {sortNamedPlugins} from './table-internals';

export function useBaseTablePlugins<T extends Record<string, unknown>>(
  basePlugins: ReadonlyArray<TablePlugin<T>>,
  userPlugins?: Record<string, TablePlugin<T>>,
): TablePlugin<T>[] {
  return [...basePlugins, ...sortNamedPlugins(userPlugins)];
}

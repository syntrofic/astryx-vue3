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
 * Vue 语义差异：官方用 `useMemo` + `useEffect`；本函数本身是纯函数，
 * 结果经 `internByIdentity` 寄存（相同元素同序输入返回同一数组引用），
 * dev 校验按数组身份去重，每个合并结果只警告一次（官方 effect 的等价物）。
 */

import {devWarn} from '../../composables/devWarning';
import type {TablePlugin} from './Table.types';
import {internByIdentity, sortNamedPlugins} from './table-internals';

// =============================================================================
// Plugin Validation (dev mode only，官方 validatePlugin)
// =============================================================================

/** 官方声明字段（非 transform 键）。 */
const VALID_DECLARATION_KEYS = new Set(['rowModel', 'renderState']);

/** 官方 transform 方法名。 */
const VALID_TRANSFORM_KEYS = new Set([
  'transformColumns',
  'transformTable',
  'transformHeaderRow',
  'transformHeaderCell',
  'transformBodyRow',
  'transformBodyCell',
  'transformScrollWrapper',
  'transformTableContext',
]);

/**
 * Validate a plugin object in development mode.
 * Warns about common mistakes like misspelled transform names,
 * non-function values where functions are expected, or
 * completely empty plugins that add pipeline overhead for nothing.
 */
function validatePlugin<T extends Record<string, unknown>>(
  name: string,
  plugin: TablePlugin<T>,
): void {
  const keys = Object.keys(plugin);

  for (const key of keys) {
    if (!VALID_TRANSFORM_KEYS.has(key) && !VALID_DECLARATION_KEYS.has(key)) {
      devWarn(
        'Table',
        `Plugin "${name}" has unknown key "${key}". ` +
          `Valid keys: ${[...VALID_DECLARATION_KEYS, ...VALID_TRANSFORM_KEYS].join(', ')}. ` +
          `This key will be ignored.`,
      );
    }
  }

  for (const key of keys) {
    if (VALID_TRANSFORM_KEYS.has(key)) {
      const value = (plugin as Record<string, unknown>)[key];
      if (value != null && typeof value !== 'function') {
        devWarn(
          'Table',
          `Plugin "${name}" has non-function value for "${key}" ` +
            `(got ${typeof value}). Transform will be skipped.`,
        );
      }
    }
  }

  const hasTransforms = keys.some(
    key =>
      VALID_TRANSFORM_KEYS.has(key) &&
      typeof (plugin as Record<string, unknown>)[key] === 'function',
  );
  if (!hasTransforms && plugin.renderState == null) {
    devWarn(
      'Table',
      `Plugin "${name}" has no transform methods. ` +
        `It will be included in the pipeline but won't do anything.`,
    );
  }
}

/** Arrays already validated against the dev console (官方 `validatedRef` 的等价物)。 */
const validated = new WeakSet<ReadonlyArray<object>>();

/**
 * Converts a named plugin record (`Record<string, TablePlugin>`) to a stable
 * interned array for `BaseTable`. Compares plugin values by identity so
 * that inline `plugins={{ selection: stablePlugin }}` doesn't break row
 * memoization — only produces a new array when a plugin value actually changes.
 *
 * Plugins are sorted into a canonical order (see PLUGIN_ORDER) so that
 * interactions between first-party plugins are deterministic.
 *
 * @param basePlugins - Stable array of built-in plugins (e.g. Astryx style plugin)
 * @param userPlugins - Named plugin record from the consumer
 * @returns Stable array of plugins suitable for BaseTable. Every caller with
 *   the same plugins gets this one array, so treat it as read-only.
 */
export function useBaseTablePlugins<T extends Record<string, unknown>>(
  basePlugins: ReadonlyArray<TablePlugin<T>>,
  userPlugins?: Record<string, TablePlugin<T>>,
): TablePlugin<T>[] {
  const result = internByIdentity([...basePlugins, ...sortNamedPlugins(userPlugins)]);
  if (!validated.has(result)) {
    validated.add(result);
    if (userPlugins) {
      for (const [name, plugin] of Object.entries(userPlugins)) {
        validatePlugin(name, plugin);
      }
    }
  }
  return result;
}

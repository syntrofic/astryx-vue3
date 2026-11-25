// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/plugins/virtualization/（1186 行，公开出口）。

/**
 * @file plugins/virtualization.ts
 * @input 行高 / 首帧视口几何
 * @output `TableVirtualizationCapability` 不透明能力对象 + 公开配置类型
 * @position Table 虚拟化插件的公开出口：capability 是**纯几何意图**；
 *   Table 负责数据、准入与渲染。窗口计算见 `../windowing/`。
 *
 * 与官方一致：hooks 只冻结并返回能力对象（`Symbol.for` 键，`sharedKey` 等价物）；
 * 非法几何不在 hook 内报错，由 Table 校验并退回全量渲染。
 *
 * 与官方差异：官方 hook 用 `useMemo` 记忆能力对象（Vue setup 只执行一次，
 * 静态配置天然稳定）；配置随 props 响应式变化时需由调用方重建组件。
 */

import {
  createTableColumnsVirtualizationCapability,
  createTableRowsVirtualizationCapability,
  type TableVirtualizationCapability,
  type UseTableColumnsVirtualizationConfig,
  type UseTableRowsVirtualizationConfig,
} from '../windowing/tableVirtualization';

export type {
  TableVirtualizationCapability,
  UseTableColumnsVirtualizationConfig,
  UseTableRowsVirtualizationConfig,
};

/**
 * Opt into fixed-height flat-row Table rendering without transferring data ownership.
 * Unsupported geometry, identity or content falls back to ordinary Table rendering.
 *
 * @example
 * ```
 * const virtualization = useTableRowsVirtualization({rowHeight: 48, initialViewportHeight: 480});
 * <Table data={data} columns={columns} idKey="id" :virtualization="virtualization" />;
 * ```
 */
export function useTableRowsVirtualization(
  config: UseTableRowsVirtualizationConfig,
): TableVirtualizationCapability {
  return createTableRowsVirtualizationCapability({
    rowHeight: config.rowHeight,
    initialViewportHeight: config.initialViewportHeight,
  });
}

/**
 * Opt into Table column windowing: only the unpinned columns near the inline
 * viewport mount. Columns keep their declared widths; unsupported content or
 * structure renders every column.
 *
 * @example
 * ```
 * const virtualization = useTableColumnsVirtualization({initialViewportWidth: 960});
 * <Table data="data" :columns="columns" idKey="id" :virtualization="virtualization" />;
 * ```
 */
export function useTableColumnsVirtualization(
  config: UseTableColumnsVirtualizationConfig,
): TableVirtualizationCapability {
  return createTableColumnsVirtualizationCapability({
    initialViewportWidth: config.initialViewportWidth,
  });
}

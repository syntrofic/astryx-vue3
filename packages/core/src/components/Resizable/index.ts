// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Resizable/index.ts

/**
 * @file Resizable 模块导出（内部模块）
 * @output 对应官方 `src/Resizable/index.ts` 的公共导出：`percent` / `useResizable`
 *   / `ResizeHandle` 与全部类型；另加内部接缝（`@internal`）：`pixel` /
 *   `isResizableRegion` / `resizablePropsOf` / `endResizeAt` /
 *   `getCollapseControls` / `getEffectiveMaxPx` / `separatorAttributes` /
 *   `KEYBOARD_STEP` / `KEYBOARD_LARGE_STEP`，供 LayoutPanel / SideNav 接线与单测。
 * @position `@syntrofic/core/Resizable` 子路径入口。官方是 hook-first 子系统，
 *   Vue 版目录内没有独立 SFC（组件为 `ResizeHandle.ts` 渲染函数 +
 *   `resizable.css`），见 README「模块形态」。
 */

// 手柄的声明（官方在 ResizeHandle.tsx 的 stylex.create 里）。
import './resizable.css';

export {pixel, percent} from './Resizable.utils';
export type {
  PixelWidth,
  ResizablePercentSize,
  ResizableSize,
} from './Resizable.utils';

// 官方 `Resizable/index.ts` 从 useResizable 导出的全部公共面。
export {
  useResizable,
  isResizableRegion,
  endResizeAt,
  getCollapseControls,
  getEffectiveMaxPx,
  resizablePropsOf,
} from './useResizable';
export type {
  ResizableRegion,
  ResizableRegionConfig,
  ResizableProps,
  ResizableConfig,
  UseResizableSingleConfig,
  UseResizableMultiConfig,
} from './Resizable.types';

export {ResizeHandle} from './ResizeHandle';
export type {ResizeHandleProps, PillPlacement} from './Resizable.types';

// ---------------------------------------------------------------------------
// 内部接缝（官方模块内部使用；LayoutPanel 的 `resizable` 契约需要）。@internal
// ---------------------------------------------------------------------------
/** @internal */
export {
  KEYBOARD_LARGE_STEP,
  KEYBOARD_STEP,
} from './ResizeHandle';
/** @internal */
export {
  DEFAULT_COLLAPSED_SIZE,
  DEFAULT_MIN,
  DEFAULT_SIZE_FALLBACK,
  SERVER_BASIS,
  STORAGE_PREFIX,
  clampSize,
  loadPersistedState,
  measureContentBox,
  parseSize,
  persistState,
  separatorAttributes,
  toPixels,
} from './Resizable.model';
/** @internal */
export type {
  LayoutEdge,
  ContainerRefLike,
  ResizableDirection,
} from './Resizable.types';
/** @internal */
export type {
  ParsedSize,
  PersistedResizableState,
  SeparatorAttributes,
  SeparatorState,
  SeparatorValue,
} from './Resizable.model';

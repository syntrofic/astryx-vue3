// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Resizable/utils.ts（server-safe sizing helpers）

/**
 * @file Resizable.utils.ts
 * @output `pixel` / `PixelWidth`（官方从 `Table/utils` re-export）、`percent`、
 *   `ResizablePercentSize` / `ResizableSize`
 * @position 对应官方子路径入口 `@astryxdesign/core/Resizable/utils`。
 *
 * Table 和 Resizable 的公开子路径使用同一个服务端可用的像素构造函数。
 */

import type {PixelWidth} from '../../utils/pixelWidth';
export {pixel, type PixelWidth} from '../../utils/pixelWidth';

/** 带恰好一个像素下限或上限的百分比。 */
export type ResizablePercentSize = {
  type: 'percent';
  value: number;
} & ({min: PixelWidth; max?: never} | {min?: never; max: PixelWidth});

/** 一个 Resizable 尺寸：原子值，或带一个像素边界的结构化尺寸。 */
export type ResizableSize =
  | number
  | `${number}px`
  | `${number}%`
  | PixelWidth
  | ResizablePercentSize;

/**
 * 造一个字面百分比，带一个像素下限或上限。
 *
 * options 参数必填：无界的百分比已经有规范的 `'N%'` 写法。边界用 `pixel()`。
 */
export function percent(
  value: number,
  options: {min: PixelWidth; max?: never} | {min?: never; max: PixelWidth},
): ResizablePercentSize {
  return {type: 'percent', value, ...options};
}

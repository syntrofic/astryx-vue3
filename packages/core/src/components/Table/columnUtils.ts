// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/columnUtils.ts（430 行）

/**
 * @file columnUtils.ts
 * @input TableColumn 类型
 * @output proportional / pixel / generateColumns / resolveColumnWidths /
 *   resolveColumnFloorWidths / resolveTableMinWidth / defaultCellRenderer /
 *   isInvalidDate / capitalize / DEFAULT_MIN_COLUMN_WIDTH
 * @position 纯工具层；Table 的列宽解析与数据驱动渲染使用。
 *
 * `firstCharacter` 是官方 `utils/characters.ts` 的等价物（本仓库其它组件目录有
 * 私有实现，按契约禁止跨目录 import 私有文件，这里保留一份最小实现）。
 */

import type {CSSProperties} from 'vue';
import type {
  ColumnWidth,
  ProportionalWidth,
  TableColumn,
} from './Table.types';

export {pixel} from '../../utils/pixelWidth';

/** Default minimum width (in px) for explicit proportional columns. */
export const DEFAULT_MIN_COLUMN_WIDTH = 120;

/**
 * Compact readability floor (in px) for flexible columns with no width.
 *
 * This is intentionally smaller than the explicit proportional() default:
 * width-less columns remain compact and equal while avoiding near-zero collapse.
 */
export const DEFAULT_FLEXIBLE_COLUMN_MIN_WIDTH = 60;

function resolveFlexibleColumnMinWidth(
  width: ProportionalWidth | undefined,
): number {
  return (
    width?.minWidth ??
    (width == null
      ? DEFAULT_FLEXIBLE_COLUMN_MIN_WIDTH
      : DEFAULT_MIN_COLUMN_WIDTH)
  );
}

// =============================================================================
// Resolved Column Widths
// =============================================================================

/**
 * Pre-computed width information for a single column.
 * Produced by `resolveColumnWidths()`, consumed by header cell rendering.
 */
export interface ResolvedColumnWidth {
  /** Inline style to apply on the `<th>` for this column. */
  style: CSSProperties;
}

/**
 * Result of `resolveColumnWidths()` — per-column width styles and the
 * aggregate table min-width.
 */
export interface ResolvedColumnWidths {
  /** Per-column width styles, indexed by column key. */
  columns: Map<string, ResolvedColumnWidth>;
  /** Minimum table width (px) to prevent proportional columns from shrinking below their minWidth. */
  tableMinWidth: number;
}

interface ColumnSpacePlan {
  totalProportion: number;
  pixelTotal: number;
  maxProportionalSpace: number;
}

function planColumnSpace<T extends Record<string, unknown>>(
  columns: ReadonlyArray<TableColumn<T>>,
): ColumnSpacePlan {
  let totalProportion = 0;
  let pixelTotal = 0;
  const flexibleCols: {proportion: number; minWidth: number}[] = [];

  for (const col of columns) {
    const w = col.width;
    if (w?.type === 'pixel') {
      pixelTotal += w.value;
    } else {
      const proportion = w?.value ?? 1;
      totalProportion += proportion;
      flexibleCols.push({
        proportion,
        minWidth: resolveFlexibleColumnMinWidth(w),
      });
    }
  }

  let maxProportionalSpace = 0;
  if (totalProportion > 0) {
    for (const col of flexibleCols) {
      const required = (col.minWidth * totalProportion) / col.proportion;
      if (required > maxProportionalSpace) {
        maxProportionalSpace = required;
      }
    }
  }
  return {totalProportion, pixelTotal, maxProportionalSpace};
}

/**
 * Inline width (px) of each column while the table sits at its minimum width.
 * Pixel columns keep their value; a flexible column takes its proportional
 * share of the space that satisfies every flexible floor.
 */
export function resolveColumnFloorWidths<T extends Record<string, unknown>>(
  columns: ReadonlyArray<TableColumn<T>>,
): Map<string, number> {
  const {totalProportion, maxProportionalSpace} = planColumnSpace(columns);
  const widths = new Map<string, number>();
  for (const col of columns) {
    const w = col.width;
    if (w?.type === 'pixel') {
      widths.set(col.key, w.value);
    } else {
      const proportion = w?.value ?? 1;
      widths.set(
        col.key,
        totalProportion > 0
          ? (maxProportionalSpace * proportion) / totalProportion
          : 0,
      );
    }
  }
  return widths;
}

// A min-width CSS `max()` accepts: a dimension with a known length unit, a
// percentage, or a math/var() expression.
const MAX_COMPATIBLE_LENGTH =
  /^[+-]?(?:\d+\.?\d*|\.\d+)(?:px|r?em|r?lh|r?ex|r?ch|r?cap|r?ic|vw|vh|vi|vb|vmin|vmax|[sld]v(?:w|h|i|b|min|max)|cq(?:w|h|i|b|min|max)|cm|mm|q|in|pt|pc|%)$/i;
const MAX_COMPATIBLE_FUNCTION = /^(?:calc|min|max|clamp|var)\(/i;
const ZERO_LENGTH = /^[+-]?(?:0+\.?0*|\.0+)(?:[a-z]+|%)?$/i;
const PX_LENGTH = /^(\d+(?:\.\d+)?)px$/i;

/**
 * Inline min-width for a data-driven table: the larger of the column-floor
 * minimum and a min-width the consumer (or a plugin) set.
 */
export function resolveTableMinWidth(
  consumer: CSSProperties['minWidth'],
  floorPx: number,
): string {
  const floor = `${floorPx}px`;
  if (consumer == null) {
    return floor;
  }
  if (typeof consumer === 'number') {
    return `${Math.max(consumer, floorPx)}px`;
  }
  const value = String(consumer).trim();
  if (value === '' || ZERO_LENGTH.test(value)) {
    return floor;
  }
  const px = PX_LENGTH.exec(value);
  if (px) {
    return `${Math.max(Number(px[1]), floorPx)}px`;
  }
  if (
    MAX_COMPATIBLE_LENGTH.test(value) ||
    MAX_COMPATIBLE_FUNCTION.test(value)
  ) {
    return `max(${value}, ${floor})`;
  }
  return floor;
}

export function resolveColumnWidths<T extends Record<string, unknown>>(
  columns: TableColumn<T>[],
): ResolvedColumnWidths {
  const {totalProportion, pixelTotal, maxProportionalSpace} =
    planColumnSpace(columns);
  const tableMinWidth = pixelTotal + maxProportionalSpace;

  const result = new Map<string, ResolvedColumnWidth>();

  for (const col of columns) {
    const w = col.width;
    const style: CSSProperties = {};

    if (w?.type === 'pixel') {
      style.width = `${w.value}px`;
      style.minWidth = `${w.value}px`;
    } else {
      const proportion = w?.value ?? 1;
      if (totalProportion > 0) {
        style.width = `${(proportion / totalProportion) * 100}%`;
      }
      style.minWidth = `${resolveFlexibleColumnMinWidth(w)}px`;
    }

    result.set(col.key, {style});
  }

  return {columns: result, tableMinWidth};
}

/**
 * Create a proportional column width (fr-like).
 *
 * @example
 * ```
 * proportional(2) // twice as wide as proportional(1)
 * proportional(1, { minWidth: 200 }) // explicit min
 * ```
 */
export function proportional(
  value: number = 1,
  options?: {minWidth?: number},
): ProportionalWidth {
  return {
    type: 'proportional',
    value,
    minWidth: options?.minWidth ?? DEFAULT_MIN_COLUMN_WIDTH,
  };
}

/** Reuse a single segmenter when the runtime supports Intl.Segmenter. */
const characterSegmenter =
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, {granularity: 'grapheme'})
    : null;

/** 第一个「用户感知字符」（官方 `utils/characters.ts#firstCharacter` 等价物）。 */
export function firstCharacter(str: string): string {
  if (str.length === 0) return '';
  if (characterSegmenter) {
    const first = characterSegmenter.segment(str)[Symbol.iterator]().next();
    if (!first.done && first.value != null) {
      return String(first.value.segment);
    }
  }
  return [...str][0] ?? '';
}

/**
 * Capitalize the first letter of a string.
 * Used for auto-generating header text from data keys.
 */
export function capitalize(str: string): string {
  if (str.length === 0) {
    return str;
  }
  const first = firstCharacter(str);
  return first.toUpperCase() + str.slice(first.length);
}

/**
 * Whether a value is a Date with no time (`new Date('not a date')`). Table
 * treats it as a missing value: an empty cell, and sorted with null.
 */
export function isInvalidDate(value: unknown): boolean {
  return value instanceof Date && Number.isNaN(value.getTime());
}

/**
 * Default cell renderer — converts the value at `item[key]` to a string.
 */
export function defaultCellRenderer<T extends Record<string, unknown>>(
  item: T,
  key: string,
): string {
  const value = item[key];
  if (value == null || isInvalidDate(value)) {
    return '';
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    typeof value === 'bigint'
  ) {
    return String(value);
  }
  return '';
}

/**
 * Estimate the display width of a value in characters.
 */
function estimateContentLength(value: unknown): number {
  if (value == null) {
    return 0;
  }
  if (typeof value === 'string') {
    return value.length;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value).length;
  }
  return 0;
}

/**
 * Find the longest single word in a value (for min-width estimation).
 */
function longestWord(value: unknown): number {
  if (value == null) {
    return 0;
  }
  if (
    typeof value !== 'string' &&
    typeof value !== 'number' &&
    typeof value !== 'boolean'
  ) {
    return 0;
  }
  const str = String(value);
  let max = 0;
  let current = 0;
  for (let i = 0; i <= str.length; i++) {
    if (
      i === str.length ||
      str[i] === ' ' ||
      str[i] === '\t' ||
      str[i] === '\n'
    ) {
      if (current > max) {
        max = current;
      }
      current = 0;
    } else {
      current++;
    }
  }
  return max;
}

/** Scale factor: approximate px per character for min-width calculation. */
const PX_PER_CHAR = 8;

/**
 * Auto-generate column definitions from the keys of the first data item.
 */
export function generateColumns<T extends Record<string, unknown>>(
  data: T[],
): TableColumn<T>[] {
  if (data.length === 0) {
    return [];
  }
  const firstItem = data[0] as T;
  const keys = Object.keys(firstItem);

  const sampleRows = data.slice(0, Math.min(5, data.length));

  const measurements = keys.map(key => {
    const headerLen = capitalize(key).length;

    let maxContentLen = headerLen;
    let maxWordLen = headerLen;

    for (const row of sampleRows) {
      const contentLen = estimateContentLength(row[key]);
      if (contentLen > maxContentLen) {
        maxContentLen = contentLen;
      }

      const wordLen = longestWord(row[key]);
      if (wordLen > maxWordLen) {
        maxWordLen = wordLen;
      }
    }

    return {key, headerLen, maxContentLen, maxWordLen};
  });

  return measurements.map(m => {
    const proportion = m.maxContentLen <= 6 ? 1 : m.maxContentLen <= 15 ? 2 : 3;

    const minWidth = Math.max(
      Math.max(m.headerLen, m.maxWordLen) * PX_PER_CHAR,
      DEFAULT_FLEXIBLE_COLUMN_MIN_WIDTH,
    );

    return {
      key: m.key,
      header: capitalize(m.key),
      width: proportional(proportion, {minWidth}),
    };
  });
}

/** `ColumnWidth` 类型 re-export（官方 index.ts 只导出 ColumnWidth 类型）。 */
export type {ColumnWidth};

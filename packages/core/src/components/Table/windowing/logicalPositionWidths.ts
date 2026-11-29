// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue port of Astryx Table's logical-position measurement and width projection.

import {measureText, readPixels} from '../../../utils/virtualizationMeasure';
import type {TableColumn} from '../Table.types';
import {getLogicalPositionRenderer} from './tableColumnAdmission';

export interface LogicalPositionMetrics {
  font: string;
  spacing: number;
  chrome: number;
}

function readLogicalPositionMetrics(cell: HTMLTableCellElement): LogicalPositionMetrics | undefined {
  const view = cell.ownerDocument.defaultView;
  if (!view) return undefined;
  const walker = cell.ownerDocument.createTreeWalker(cell, view.NodeFilter.SHOW_TEXT);
  let host: HTMLElement | null = null;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.textContent?.trim()) {
      host = node.parentElement;
      break;
    }
  }
  if (!host) return undefined;
  const style = view.getComputedStyle(host);
  if (style.fontSize === '' || style.fontFamily === '') return undefined;
  const font = [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily]
    .filter(Boolean)
    .join(' ');
  let chrome = 0;
  for (let element: HTMLElement | null = host; element && cell.contains(element); element = element.parentElement) {
    const box = element === host ? style : view.getComputedStyle(element);
    chrome += readPixels(box.paddingLeft) + readPixels(box.paddingRight)
      + readPixels(box.borderLeftWidth) + readPixels(box.borderRightWidth);
  }
  return {font, spacing: readPixels(style.letterSpacing), chrome};
}

// 宽度和字体指标都按**列索引**键控（官方 `ReadonlyMap<number, number>`）：
// 重列序后宽度留在原位置，与官方一致。
export function measureLogicalPositionWidths(
  body: HTMLTableSectionElement,
  columns: ReadonlyArray<TableColumn>,
  rowCount: number,
  previousWidths: ReadonlyMap<number, number>,
  cachedMetrics: Map<number, LogicalPositionMetrics>,
): ReadonlyMap<number, number> {
  if (!rowCount) {
    cachedMetrics.clear();
    return new Map();
  }
  const row = Array.from(body.rows).find(candidate => candidate.getAttribute('aria-hidden') !== 'true');
  if (!row) return previousWidths;
  const widths = new Map<number, number>();
  const cells = Array.from(row.cells);
  const columnsWindowed = cells.some(cell => cell.hasAttribute('aria-colindex'));
  const finalPosition = String(rowCount);

  columns.forEach((column, index) => {
    if (!getLogicalPositionRenderer(column)) return;
    // 被列窗口化裁掉的列保留上次读到的字体/ padding，宽度仍适配当前行数。
    const cell = columnsWindowed
      ? cells.find(candidate => candidate.getAttribute('aria-colindex') === String(index + 1))
      : cells[index];
    const metrics = cell ? readLogicalPositionMetrics(cell) : cachedMetrics.get(index);
    if (!metrics) {
      const previous = previousWidths.get(index);
      if (previous !== undefined) widths.set(index, previous);
      return;
    }
    if (cell) cachedMetrics.set(index, metrics);
    // 官方 `getLogicalPositionWidth`：测量失败不保留旧值，该位置本轮无宽度条目。
    const textWidth = measureText(metrics.font, finalPosition);
    if (textWidth !== undefined && textWidth > 0) {
      widths.set(index, Math.ceil(textWidth + metrics.spacing * finalPosition.length + metrics.chrome + 1));
    }
  });
  return widths;
}

export function withLogicalPositionWidths(
  columns: TableColumn[],
  widths: ReadonlyMap<number, number>,
): TableColumn[] {
  if (widths.size === 0) return columns;
  let changed = false;
  const next = columns.map((column, index) => {
    const width = widths.get(index);
    // 官方只保留「声明 pixel 宽度已经装得下」的列；proportional / 缺省宽度
    // 在窗口化时同样改为测量出的 pixel 宽度，而不是与 60px 地板比较。
    if (
      width === undefined ||
      !getLogicalPositionRenderer(column) ||
      (column.width?.type === 'pixel' && width <= column.width.value)
    ) {
      return column;
    }
    changed = true;
    return {...column, width: {type: 'pixel' as const, value: width}};
  });
  return changed ? next : columns;
}

export function getLogicalPositionExtraVar(index: number): string {
  return `--_table-logical-extra-${index}`;
}

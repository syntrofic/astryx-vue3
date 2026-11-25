// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue port of Astryx Table's logical-position measurement and width projection.

import {measureText, readPixels} from '../../../utils/virtualizationMeasure';
import {resolveColumnFloorWidths} from '../columnUtils';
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

export function measureLogicalPositionWidths(
  body: HTMLTableSectionElement,
  columns: ReadonlyArray<TableColumn>,
  rowCount: number,
  previousWidths: ReadonlyMap<string, number>,
  cachedMetrics: Map<string, LogicalPositionMetrics>,
): ReadonlyMap<string, number> {
  if (!rowCount) {
    cachedMetrics.clear();
    return new Map();
  }
  const row = Array.from(body.rows).find(candidate => candidate.getAttribute('aria-hidden') !== 'true');
  if (!row) return previousWidths;
  const widths = new Map<string, number>();
  const cells = Array.from(row.cells);
  const columnsWindowed = cells.some(cell => cell.hasAttribute('aria-colindex'));
  const finalPosition = String(rowCount);

  columns.forEach((column, index) => {
    if (!getLogicalPositionRenderer(column)) return;
    const cell = columnsWindowed
      ? cells.find(candidate => candidate.getAttribute('aria-colindex') === String(index + 1))
      : cells[index];
    const metrics = cell ? readLogicalPositionMetrics(cell) : cachedMetrics.get(column.key);
    if (!metrics) {
      const previous = previousWidths.get(column.key);
      if (previous !== undefined) widths.set(column.key, previous);
      return;
    }
    cachedMetrics.set(column.key, metrics);
    const textWidth = measureText(metrics.font, finalPosition);
    if (textWidth === undefined) {
      const previous = previousWidths.get(column.key);
      if (previous !== undefined) widths.set(column.key, previous);
    } else if (textWidth > 0) {
      widths.set(column.key, Math.ceil(textWidth + metrics.spacing * finalPosition.length + metrics.chrome + 1));
    }
  });
  return widths;
}

export function withLogicalPositionWidths(
  columns: TableColumn[],
  widths: ReadonlyMap<string, number>,
): TableColumn[] {
  if (widths.size === 0) return columns;
  const floors = resolveColumnFloorWidths(columns);
  let changed = false;
  const next = columns.map(column => {
    const width = widths.get(column.key);
    if (width === undefined || !getLogicalPositionRenderer(column) || width <= (floors.get(column.key) ?? 0)) {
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

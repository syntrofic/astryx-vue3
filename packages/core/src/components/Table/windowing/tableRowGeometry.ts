// Copyright (c) Meta Platforms, Inc. and affiliates.
// Ported from Astryx 0.7.17 Table/plugins/virtualization/useTableWindow.ts.

import {isPositiveFinite} from './listWindow';

const PITCH_TOLERANCE = 0.75;
export const TABLE_ROW_PITCH_EPSILON = 0.01;

type GeometryCheck = {reason: string} | {pitch: number} | undefined;

function hasClippedRowNumber(cell: HTMLTableCellElement): boolean {
  const view = cell.ownerDocument.defaultView;
  if (!view) return false;
  const walker = cell.ownerDocument.createTreeWalker(cell, view.NodeFilter.SHOW_TEXT);
  const range = cell.ownerDocument.createRange();
  if (typeof range.getBoundingClientRect !== 'function') return false;
  for (let text = walker.nextNode(); text !== null; text = walker.nextNode()) {
    range.selectNodeContents(text);
    const width = range.getBoundingClientRect().width;
    if (width <= 0) continue;
    for (let parent = text.parentElement; parent && cell.contains(parent); parent = parent.parentElement) {
      if (parent.clientWidth <= 0) continue;
      const style = view.getComputedStyle(parent);
      const available = parent.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
      if (width > available + 1) return true;
    }
  }
  return false;
}

function getContentViolation(row: HTMLTableRowElement, logicalPositionColumns: ReadonlySet<number>): string | undefined {
  for (const cell of Array.from(row.cells)) {
    if (cell.getAttribute('aria-hidden') === 'true') continue;
    const position = cell.getAttribute('aria-colindex');
    const columnIndex = position === null ? cell.cellIndex : Number(position) - 1;
    if (logicalPositionColumns.has(columnIndex) && hasClippedRowNumber(cell)) {
      return 'Mounted row-number content exceeds the column width.';
    }
    if (cell.clientHeight > 0 && cell.scrollHeight > cell.clientHeight + 1) {
      return 'Mounted cell content exceeds the declared fixed height.';
    }
  }
  return undefined;
}

function measureSharedPitch(rows: HTMLTableRowElement[], logicalPositionColumns: ReadonlySet<number>): GeometryCheck {
  let min = Infinity;
  let max = 0;
  let sum = 0;
  let count = 0;
  for (const row of rows) {
    const height = row.getBoundingClientRect().height;
    if (height <= 0) continue;
    const reason = getContentViolation(row, logicalPositionColumns);
    if (reason) return {reason};
    min = Math.min(min, height);
    max = Math.max(max, height);
    sum += height;
    count++;
  }
  if (count === 0) return undefined;
  if (max - min > PITCH_TOLERANCE) return {reason: 'Mounted rows have different heights.'};
  return {pitch: sum / count};
}

export function checkTableRowGeometry(
  body: HTMLTableSectionElement,
  viewport: HTMLElement,
  table: HTMLTableElement,
  rowHeight: number,
  totalHeight: number,
  logicalPositionColumns: ReadonlySet<number>,
  checkedRows: WeakSet<HTMLTableRowElement>,
  checkExtent: boolean,
): GeometryCheck {
  if (!body.isConnected || !viewport.isConnected || !table.isConnected ||
      !table.contains(body) || !viewport.contains(table) || viewport.clientHeight <= 0) return undefined;

  const rows = Array.from(body.rows).filter(row => row.getAttribute('aria-hidden') !== 'true');
  let shouldCheckExtent = checkExtent;
  for (const row of rows) {
    if (checkedRows.has(row)) continue;
    const height = row.getBoundingClientRect().height;
    if (height > 0 && Math.abs(height - rowHeight) > PITCH_TOLERANCE) {
      const shared = measureSharedPitch(rows, logicalPositionColumns);
      if (!shared || 'reason' in shared || Math.abs(shared.pitch - rowHeight) > PITCH_TOLERANCE) return shared;
      for (const mounted of rows) checkedRows.add(mounted);
      shouldCheckExtent = true;
      break;
    }
    const reason = getContentViolation(row, logicalPositionColumns);
    if (reason) return {reason};
    checkedRows.add(row);
  }
  if (shouldCheckExtent) {
    const bodyHeight = body.getBoundingClientRect().height;
    if (!isPositiveFinite(bodyHeight)) return undefined;
    if (Math.abs(bodyHeight - totalHeight) > 1 ||
        (viewport.scrollHeight > 0 && totalHeight > viewport.scrollHeight + 1)) {
      const shared = measureSharedPitch(rows, logicalPositionColumns);
      if (shared && ('reason' in shared || Math.abs(shared.pitch - rowHeight) > TABLE_ROW_PITCH_EPSILON)) return shared;
      return {reason: 'The browser cannot represent the declared body extent or fixed row pitch.'};
    }
  }
  return undefined;
}

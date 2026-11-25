// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Pagination/Pagination.tsx（generatePageRange + 类名辅助）

/**
 * @file paginationRange.ts
 * @output `generatePageRange`（官方公开导出）+ 内部类名辅助
 * @position SFC 不能具名导出，故把官方 `generatePageRange` 拆到独立模块，
 *   由 index.ts re-export（与 Text/resolvers 同一做法）。
 */

/** 官方 style key → 内部类名（`.astryx-pagination__<kebab>`）。 */
export function paginationStyleKey(key: string): string {
  const kebab = key
    .replace(/\./g, '-')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/_/g, '-')
    .toLowerCase();
  return `astryx-pagination__${kebab}`;
}

/**
 * 生成 `pages` 变体的页码序列（官方实现逐行照抄）。
 *
 * @example
 * generatePageRange(5, 10, 1) → [1, '...', 4, 5, 6, '...', 10]
 */
export function generatePageRange(
  currentPage: number,
  totalPages: number,
  siblingCount: number,
): (number | '...')[] {
  const totalSlots = 5 + 2 * siblingCount;
  if (totalPages <= totalSlots) {
    return Array.from({length: totalPages}, (_, i) => i + 1);
  }
  const leftSiblingIndex = Math.max(currentPage - siblingCount, 1);
  const rightSiblingIndex = Math.min(currentPage + siblingCount, totalPages);
  const showLeftEllipsis = leftSiblingIndex > 2;
  const showRightEllipsis = rightSiblingIndex < totalPages - 1;
  if (!showLeftEllipsis && showRightEllipsis) {
    const leftRange = 3 + 2 * siblingCount;
    const pages: (number | '...')[] = Array.from({length: leftRange}, (_, i) => i + 1);
    pages.push('...', totalPages);
    return pages;
  }
  if (showLeftEllipsis && !showRightEllipsis) {
    const rightRange = 3 + 2 * siblingCount;
    const pages: (number | '...')[] = [1, '...'];
    for (let i = totalPages - rightRange + 1; i <= totalPages; i++) pages.push(i);
    return pages;
  }
  const pages: (number | '...')[] = [1, '...'];
  for (let i = leftSiblingIndex; i <= rightSiblingIndex; i++) pages.push(i);
  pages.push('...', totalPages);
  return pages;
}

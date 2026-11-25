// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue port of Table's official Pagination plugin.

import {Fragment, h, toValue, type MaybeRefOrGetter, type VNodeChild} from 'vue';
import {registerEnglishFallback} from '../../../i18n';
import english from '../../../i18n/generated-english/Table/plugins/pagination/useTablePagination.generated';
import {Pagination, type PaginationSize} from '../../Pagination';
import {VisuallyHidden} from '../../VisuallyHidden';
import type {TablePlugin} from '../Table.types';
import {usePluginTranslator} from './i18n';

registerEnglishFallback(english);

export interface UseTablePaginationConfig {
  /** Controlled page number, starting at 1. */
  page: number;
  onPageChange: (page: number) => void;
  /** Item count used by the count variant and to derive page count. */
  totalItems?: number;
  /** Explicit total page count, if known. */
  totalPages?: number;
  /** Whether another page exists when the page count is unknown. */
  hasMore?: boolean;
  pageSize?: number;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  variant?: 'pages' | 'count' | 'compact' | 'dots' | 'none';
  size?: PaginationSize;
  position?: 'below' | 'above' | 'both' | 'none';
  align?: 'start' | 'center' | 'end';
  /** Accessible label for the pagination navigation landmark. */
  label?: string;
}

function positiveInteger(value: number, fallback: number): number {
  return Number.isFinite(value) ? Math.max(1, Math.floor(value)) : fallback;
}

export function paginateData<T>(data: T[], page: number, pageSize: number): T[] {
  const size = positiveInteger(pageSize, 10);
  const start = (positiveInteger(page, 1) - 1) * size;
  return data.slice(start, start + size);
}

const alignment = {start: 'flex-start', center: 'center', end: 'flex-end'} as const;

export function useTablePagination<
  T extends Record<string, unknown> = Record<string, unknown>,
>(source: MaybeRefOrGetter<UseTablePaginationConfig>): TablePlugin<T> {
  const t = usePluginTranslator();
  return {
    transformTableContext(children) {
      const config = toValue(source);
      const {
        page, totalItems, hasMore, onPageChange, onPageSizeChange, pageSizeOptions,
        variant = 'pages', size = 'md', position = 'below', align = 'center',
      } = config;
      if (position === 'none' || variant === 'none') return children;

      const pageSize = positiveInteger(config.pageSize ?? 10, 10);
      const totalPages = config.totalPages ?? (totalItems == null ? undefined : Math.ceil(totalItems / pageSize));
      if ((totalPages != null && totalPages <= 0) || (totalItems != null && totalItems <= 0) ||
        (totalPages === 1 && hasMore !== true)) return children;

      const label = config.label ?? t('@astryx.table.pagination.label');
      const announcement = totalPages == null
        ? t('@astryx.pagination.pageAnnounce', {current: page})
        : t('@astryx.pagination.pageOfTotal', {current: page, total: totalPages});

      function controls(side: 'above' | 'below') {
        const landmarkLabel = position === 'both'
          ? t(side === 'above' ? '@astryx.table.pagination.labelAbove' : '@astryx.table.pagination.labelBelow', {label})
          : label;
        return h('div', {
          key: side,
          class: 'astryx-table__pagination',
          'data-align': align,
          style: {
            display: 'flex',
            justifyContent: alignment[align],
            [side === 'above' ? 'marginBottom' : 'marginTop']: 'var(--spacing-2)',
          },
        }, [
          h(Pagination, {
            page, totalItems, totalPages, hasMore, pageSize, pageSizeOptions, onPageSizeChange,
            variant, size, label: landmarkLabel, onChange: onPageChange,
          }),
          position !== 'both' || side === 'below'
            ? h(VisuallyHidden, {role: 'status', 'aria-live': 'polite'}, () => announcement)
            : null,
        ]);
      }
      return h(Fragment, [
        position === 'above' || position === 'both' ? controls('above') : null,
        children as VNodeChild,
        position === 'below' || position === 'both' ? controls('below') : null,
      ]);
    },
  };
}

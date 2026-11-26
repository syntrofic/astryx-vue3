// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue port of Table's official Pagination plugin.

import {Fragment, h, toValue, type MaybeRefOrGetter, type VNodeChild} from 'vue';
import {registerEnglishFallback} from '../../../i18n';
import english from '../../../i18n/generated-english/Table/plugins/pagination/useTablePagination.generated';
import {Pagination, type PaginationSize} from '../../Pagination';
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
      if (position === 'none') return children;

      const pageSize = positiveInteger(config.pageSize ?? 10, 10);
      const totalPages = config.totalPages ?? (totalItems == null ? undefined : Math.ceil(totalItems / pageSize));
      // 官方唯一的早退：单页且无更多数据（其余交给 Pagination 自身的空值守卫，
      // 空数据时它仍渲染外层 wrapper + null Pagination）。
      if (totalPages === 1 && hasMore !== true) return children;

      const label = config.label ?? t('@astryx.table.pagination.label');

      function controls(side: 'above' | 'below') {
        const landmarkLabel = position === 'both'
          ? t(side === 'above' ? '@astryx.table.pagination.labelAbove' : '@astryx.table.pagination.labelBelow', {label})
          : label;
        // 官方 wrapper 是静态 StyleX 类（display:flex + 对齐 + 侧向 margin）；
        // 内部修饰类做锚点，规则在 Table.vue 的样式块，主题可覆写。
        return h('div', {
          key: side,
          class: [
            'astryx-table__pagination',
            `astryx-table__pagination--align-${align}`,
            `astryx-table__pagination--${side}`,
          ],
        }, [
          h(Pagination, {
            page, totalItems, totalPages, hasMore, pageSize, pageSizeOptions, onPageSizeChange,
            variant, size, label: landmarkLabel, onChange: onPageChange,
          }),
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

// Copyright (c) Meta Platforms, Inc. and affiliates.
import {expect, expectTypeOf, it, vi} from 'vitest';
import {createSSRApp, h, type VNodeChild} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {Table, type TablePlugin} from '@syntrofic/core/Table';
import type {
  TableServerPage, TableServerPageRequest, TablePrefetchRequest, TablePrefetchTrigger,
  UseTableRowExpansionDataSourceResult, UseTableServerPaginationConfig, UseTableServerPaginationResult,
  UseTableTreeDataSourceResult, UseTablePrefetchOptions,
} from '../index';
import {useTableServerPagination} from './useTableServerPagination';
import {useTableRowExpansionDataSource} from '../TableRowExpansionDataSource/useTableRowExpansionDataSource';
import {useTableTreeDataSource} from '../TableTreeDataSource/useTableTreeDataSource';
import {useTablePrefetch} from '../TablePrefetch/useTablePrefetch';

type Row = {id: number};
// These render-function contracts are checked by vue-tsc and never mounted.
function checkRowContracts(page: UseTableServerPaginationResult<Row>, wrong: TablePlugin<{id: string}>) {
  const plugins = {pagination: page.plugin};
  h(Table<Row>, {data: page.data, idKey: 'id', plugins});
  // @ts-expect-error The row ID is numeric.
  h(Table<Row>, {data: [{id: '1'}], idKey: 'id', plugins});
  // @ts-expect-error The plugin must operate on the same row type.
  h(Table<Row>, {data: page.data, idKey: 'id', plugins: {pagination: wrong}});
  // @ts-expect-error The ID column must exist in Row.
  h(Table<Row>, {data: page.data, idKey: 'name', plugins});
}

it('exposes the public typed loader, callback and Table plugin contracts', () => {
  expectTypeOf(useTableServerPagination<Row>).parameter(0).toEqualTypeOf<UseTableServerPaginationConfig<Row>>();
  expectTypeOf(useTableServerPagination<Row>).returns.toEqualTypeOf<UseTableServerPaginationResult<Row>>();
  expectTypeOf<UseTableServerPaginationConfig<Row>['loadPage']>().toEqualTypeOf<
    (request: TableServerPageRequest) => Promise<TableServerPage<Row>>
  >();
  expectTypeOf(useTableTreeDataSource<Row>).returns.toEqualTypeOf<UseTableTreeDataSourceResult<Row>>();
  expectTypeOf(useTableRowExpansionDataSource<Row, string>).returns.toEqualTypeOf<UseTableRowExpansionDataSourceResult<Row>>();
  expectTypeOf<UseTableRowExpansionDataSourceResult<Row>['renderExpanded']>().returns.toEqualTypeOf<VNodeChild>();
  expectTypeOf(useTablePrefetch<Row>).returns.toEqualTypeOf<TablePlugin<Row>>();
  expectTypeOf(useTablePrefetch<Row>).parameter(0).toEqualTypeOf<UseTablePrefetchOptions<Row>>();
  expectTypeOf<TablePrefetchRequest<Row>['trigger']>().toEqualTypeOf<TablePrefetchTrigger>();
  expectTypeOf<TablePrefetchTrigger>().toEqualTypeOf<'hover' | 'focus' | 'press'>();
});
it('renders a busy server table with at most five placeholders without starting a request', async () => {
  const loadPage = vi.fn(async () => ({rows: [] as Row[], totalItems: 0}));
  const render = (emptyState?: string) => renderToString(createSSRApp({
    setup() {
      const pages = useTableServerPagination<Row>({loadPage, pageSize: 10, formatLoadingLabel: String});
      return () => h(Table<Row>, {
        columns: [{key: 'id'}], idKey: 'id', data: pages.data, emptyState,
        plugins: {pagination: pages.plugin},
      });
    },
  }));
  const html = await render();
  expect(html).toContain('aria-busy="true"');
  expect(html).not.toContain('No data');
  expect(html).not.toContain('astryx-empty-state');
  // BaseTable hides its built-in empty state during loading but always
  // preserves caller-supplied content.
  expect(await render('No rows')).toContain('No rows');
  expect(html.match(/class="[^"]*\bastryx-skeleton\b/g)).toHaveLength(5);
  expect(loadPage).not.toHaveBeenCalled();
});

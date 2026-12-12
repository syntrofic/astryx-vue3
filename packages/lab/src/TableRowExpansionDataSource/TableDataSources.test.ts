// Copyright (c) Meta Platforms, Inc. and affiliates.
// Integration probes against the Vue Table plugin protocol.
import {mount, flushPromises} from '@vue/test-utils';
import {defineComponent, h, KeepAlive, nextTick, shallowRef} from 'vue';
import {describe, expect, it} from 'vitest';
import {Table, useTableTreeData, type TableColumn} from '@syntrofic/core/Table';
import {Pagination} from '@syntrofic/core/Pagination';
import {useTableTreeDataSource} from '../TableTreeDataSource/useTableTreeDataSource';
import {useTableServerPagination, type TableServerPage} from '../TableServerPagination/useTableServerPagination';
import {useTableRowExpansionDataSource} from './useTableRowExpansionDataSource';

type Item = {id: string};
const columns: TableColumn<Item>[] = [{key: 'id', header: 'Name'}];
const labels = {loadingLabel: 'Loading details', errorLabel: 'Could not load', retryLabel: 'Try again'};
const root = {id: 'root'};
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return {promise, resolve, reject};
}

describe('Table data sources', () => {
  it('aborts pending loads while cached and restores expanded rows on activation', async () => {
    const visible = shallowRef(true);
    const requests: AbortSignal[] = [];
    const children = [deferred<Item[]>(), deferred<Item[]>()];
    const content = [deferred<string>(), deferred<string>()];
    let treeCalls = 0;
    let detailCalls = 0;
    const source = defineComponent({
      setup() {
        const files = useTableTreeDataSource<Item>({
          idKey: 'id', data: [root], isItemExpandable: item => item === root, ...labels,
          loadChildren: (_, {signal}) => {
            requests.push(signal);
            return children[treeCalls++]!.promise;
          },
        });
        const tree = useTableTreeData<Item>(files.treeConfig);
        const details = useTableRowExpansionDataSource<Item, string>({
          getRowKey: item => item.id, renderContent: text => text, ...labels,
          loadContent: (_, {signal}) => {
            requests.push(signal);
            return content[detailCalls++]!.promise;
          },
        });
        const pages = useTableServerPagination<Item>({
          formatLoadingLabel: String, loadPage: ({signal}) => {
            requests.push(signal);
            return new Promise(() => {});
          },
        });
        return () => h('div', [
          h(Table<Item>, {columns, data: files.visibleData, idKey: 'id', plugins: {tree, status: files.plugin}}),
          details.renderExpanded(root),
          h('span', String(pages.page)),
        ]);
      },
    });
    const wrapper = mount({render: () => h(KeepAlive, () => visible.value ? h(source) : null)});
    const show = async (value: boolean) => {
      visible.value = value;
      await nextTick();
    };
    await wrapper.get('tbody button[aria-expanded]').trigger('click');
    expect(requests).toHaveLength(3);
    await show(false);
    expect(requests.every(signal => signal.aborted)).toBe(true);
    await show(true);
    expect(requests).toHaveLength(6);
    children[0]!.resolve([{id: 'stale child'}]);
    content[0]!.resolve('stale detail');
    await flushPromises();
    expect(wrapper.text()).not.toContain('stale');
    children[1]!.resolve([{id: 'new child'}]);
    content[1]!.resolve('new detail');
    await flushPromises();
    expect(wrapper.text()).toContain('new child');
    expect(wrapper.text()).toContain('new detail');
    await show(false);
    await show(true);
    expect(treeCalls).toBe(2);
    expect(detailCalls).toBe(2);
    expect(requests).toHaveLength(7);
    wrapper.unmount();
    expect(requests.at(-1)!.aborted).toBe(true);
  });

  it('cancels a detail load on collapse, retries a failure, and invalidates cached details on reset', async () => {
    const open = shallowRef(true);
    const reset = shallowRef(1);
    const signals: AbortSignal[] = [];
    const results = Array.from({length: 4}, () => deferred<string>());
    const wrapper = mount({
      setup() {
        const details = useTableRowExpansionDataSource<Item, string>({
          getRowKey: item => item.id,
          get resetKey() { return reset.value; },
          loadContent: (_, {signal}) => results[signals.push(signal) - 1]!.promise,
          renderContent: content => h('b', content),
          ...labels,
        });
        return () => h('section', [open.value && details.renderExpanded(root)]);
      },
    });
    expect(wrapper.text()).toContain(labels.loadingLabel);
    open.value = false;
    await nextTick();
    expect(signals[0]!.aborted).toBe(true);
    open.value = true;
    await nextTick();
    results[0]!.resolve('stale');
    results[1]!.reject(new Error('offline'));
    await flushPromises();
    expect(wrapper.text()).toContain(labels.errorLabel);
    await wrapper.get('button').trigger('click');
    results[2]!.resolve('answer');
    await flushPromises();
    expect(wrapper.get('b').text()).toBe('answer');
    open.value = false;
    await nextTick();
    open.value = true;
    await nextTick();
    expect(signals).toHaveLength(3);
    expect(wrapper.get('b').text()).toBe('answer');
    reset.value++;
    await nextTick();
    expect(signals).toHaveLength(4);
    expect(wrapper.text()).toContain(labels.loadingLabel);
    wrapper.unmount();
    expect(signals[3]!.aborted).toBe(true);
  });

  it('shows tree status only while expanded, caches loaded children and forgets them on reset', async () => {
    const signals: AbortSignal[] = [];
    const reset = shallowRef(0);
    const results = Array.from({length: 4}, () => deferred<Item[]>());
    const wrapper = mount({
      setup() {
        const files = useTableTreeDataSource<Item>({
          idKey: 'id', data: [root], isItemExpandable: item => item.id === root.id,
          get resetKey() { return reset.value; },
          loadChildren: (_, {signal}) => results[signals.push(signal) - 1]!.promise, ...labels,
        });
        const tree = useTableTreeData<Item>(files.treeConfig);
        return () => h(Table<Item>, {columns, data: files.visibleData, idKey: 'id', plugins: {tree, status: files.plugin}});
      },
    });
    const toggle = () => wrapper.get('tbody button[aria-expanded]').trigger('click');
    await toggle();
    expect(wrapper.get('tbody tr').attributes('aria-busy')).toBe('true');
    expect(wrapper.get('td[colspan="999"]').text()).toContain(labels.loadingLabel);
    await toggle();
    expect(signals[0]!.aborted).toBe(true);
    await toggle();
    results[0]!.resolve([{id: 'stale'}]);
    results[1]!.reject('offline');
    await flushPromises();
    expect(wrapper.text()).toContain(labels.errorLabel);
    expect(wrapper.text()).not.toContain('stale');
    await wrapper.get('td[colspan="999"] button').trigger('click');
    results[2]!.resolve([{id: 'child'}]);
    await flushPromises();
    expect(wrapper.text()).toContain('child');
    await toggle();
    expect(wrapper.text()).not.toContain('child');
    await toggle();
    expect(wrapper.text()).toContain('child');
    expect(signals).toHaveLength(3);
    reset.value++;
    await nextTick();
    expect(wrapper.text()).not.toContain('child');
    await toggle();
    wrapper.unmount();
    expect(signals[3]!.aborted).toBe(true);
  });

  it('retains the visible server page across errors, redirects past the end, and aborts when the size changes', async () => {
    const requests: Array<{page: number; pageSize: number; signal: AbortSignal}> = [];
    const size = shallowRef(3);
    const results = Array.from({length: 6}, () => deferred<TableServerPage<Item>>());
    let pages!: ReturnType<typeof useTableServerPagination<Item>>;
    const wrapper = mount({
      setup() {
        pages = useTableServerPagination<Item>({
          get pageSize() { return size.value; },
          formatLoadingLabel: page => 'Loading page ' + page,
          loadPage: request => results[requests.push(request) - 1]!.promise,
        });
        return () => h(Table<Item>, {columns, data: pages.data, idKey: 'id', plugins: {pagination: pages.plugin}});
      },
    });
    await nextTick();
    expect(wrapper.get('table').attributes('aria-busy')).toBe('true');
    expect(wrapper.findAll('.astryx-skeleton')).toHaveLength(3);
    results[0]!.resolve({rows: [root], totalItems: 12});
    await flushPromises();
    expect(pages.page).toBe(1);
    wrapper.getComponent(Pagination).vm.$emit('change', 4);
    await nextTick();
    expect(wrapper.get('tbody tr').attributes()).toHaveProperty('inert');
    results[1]!.resolve({rows: [], totalItems: NaN});
    await flushPromises();
    expect(pages.error?.message).toContain('totalItems');
    expect(pages.data).toEqual([root]);
    pages.retry();
    results[2]!.resolve({rows: [], totalItems: 5});
    await flushPromises();
    expect(requests.map(r => r.page)).toEqual([1, 4, 4, 2]);
    results[3]!.resolve({rows: [{id: 'page two'}], totalItems: 5});
    await flushPromises();
    expect(pages.page).toBe(2);
    expect(pages.error).toBeNull();
    expect(wrapper.text()).toContain('page two');
    pages.retry();
    size.value = 5;
    await nextTick();
    expect(requests[4]!.signal.aborted).toBe(true);
    expect(requests[5]).toMatchObject({page: 1, pageSize: 5});
    wrapper.unmount();
    expect(requests[5]!.signal.aborted).toBe(true);
  });
});

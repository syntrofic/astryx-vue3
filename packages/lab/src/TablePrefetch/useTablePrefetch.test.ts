// Copyright (c) Meta Platforms, Inc. and affiliates.
import {mount, flushPromises} from '@vue/test-utils';
import {defineComponent, h, KeepAlive, nextTick, shallowRef} from 'vue';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {Table} from '@syntrofic/core/Table';
import {useTablePrefetch, type TablePrefetchRequest} from './useTablePrefetch';

const item = {id: '42', name: 'Ada'};
const columns = [{key: 'id'}, {key: 'name'}];
const onPrefetch = vi.fn<(request: TablePrefetchRequest<typeof item>) => unknown>();
function setup(scope: 'row' | 'cell' = 'row') {
  const enabled = shallowRef(true);
  const wrapper = mount({
    setup() {
      const prefetch = useTablePrefetch<typeof item>({scope, onPrefetch, get isEnabled() { return enabled.value; }});
      return () => h(Table<typeof item>, {columns, data: [item], idKey: 'id', plugins: {prefetch}});
    },
  });
  return {wrapper, enabled, cells: wrapper.findAll('tbody td')};
}
afterEach(() => { vi.useRealTimers(); onPrefetch.mockReset(); });

describe('useTablePrefetch', () => {
  it('exposes a pass-through table plugin with no row transform while disabled', () => {
    const enabled = shallowRef(false);
    const plugin = useTablePrefetch<typeof item>({onPrefetch, get isEnabled() { return enabled.value; }});
    const table = {htmlProps: {className: 'table'}, xstyle: []};
    expect(plugin.transformTable?.(table)).toBe(table);
    expect(plugin.transformBodyRow).toBeUndefined();
    enabled.value = true;
    const row = {htmlProps: {className: 'row'}, xstyle: [], children: null};
    const transformed = plugin.transformBodyRow?.(row, item, 0);
    expect(transformed?.htmlProps).toBe(row.htmlProps);
    expect(transformed?.ref).toBeTypeOf('function');
    expect(plugin.transformBodyCell).toBeUndefined();
    enabled.value = false;
    expect(plugin.transformBodyRow).toBeUndefined();
  });

  it('drops delayed intent on deactivation and resumes after KeepAlive restores the table', async () => {
    vi.useFakeTimers();
    const visible = shallowRef(true);
    const cached = defineComponent({
      setup() {
        const prefetch = useTablePrefetch<typeof item>({onPrefetch});
        return () => h(Table<typeof item>, {columns, data: [item], idKey: 'id', plugins: {prefetch}});
      },
    });
    const wrapper = mount({render: () => h(KeepAlive, () => visible.value ? h(cached) : null)});
    await wrapper.get('tbody td').trigger('focusin');
    visible.value = false;
    await nextTick();
    vi.advanceTimersByTime(500);
    expect(onPrefetch).not.toHaveBeenCalled();
    visible.value = true;
    await nextTick();
    await wrapper.get('tbody td').trigger('focusin');
    vi.advanceTimersByTime(150);
    expect(onPrefetch).toHaveBeenCalledExactlyOnceWith({item, rowKey: '42', trigger: 'focus'});
    wrapper.unmount();
  });

  it('reports each column separately, retries rejected requests and deduplicates successes', async () => {
    const {wrapper, cells} = setup('cell');
    onPrefetch.mockRejectedValueOnce(new Error('offline'));
    await cells[1]!.trigger('pointerdown', {button: 0, pointerType: 'mouse'});
    await flushPromises();
    for (const i of [1, 1, 0]) await cells[i]!.trigger('pointerdown', {button: 0, pointerType: 'pen'});
    expect(onPrefetch.mock.calls.map(([request]) => request.columnKey)).toEqual(['name', 'name', 'id']);
    expect(onPrefetch).toHaveBeenCalledWith({item, rowKey: '42', columnKey: 'name', trigger: 'press'});
    wrapper.unmount();
  });
  it('debounces hover and focus and cancels pending waits on disable', async () => {
    vi.useFakeTimers();
    const {wrapper, cells, enabled} = setup();
    await cells[0]!.trigger('pointerover', {pointerType: 'mouse'});
    vi.advanceTimersByTime(149);
    expect(onPrefetch).not.toHaveBeenCalled();
    await cells[0]!.trigger('pointerout');
    vi.advanceTimersByTime(200);
    expect(onPrefetch).not.toHaveBeenCalled();
    await cells[1]!.trigger('focusin');
    enabled.value = false;
    await nextTick();
    vi.advanceTimersByTime(200);
    expect(onPrefetch).not.toHaveBeenCalled();
    enabled.value = true;
    await nextTick();
    await cells[0]!.trigger('focusin');
    vi.advanceTimersByTime(150);
    expect(onPrefetch).toHaveBeenCalledExactlyOnceWith({item, rowKey: '42', trigger: 'focus'});
    wrapper.unmount();
  });
  it('requires a touch to lift on the same intent target without cancellation', async () => {
    const {wrapper, cells} = setup('cell');
    const touch = {button: 0, pointerType: 'touch', pointerId: 4};
    await cells[1]!.trigger('pointerdown', touch);
    await cells[1]!.trigger('pointercancel', touch);
    await cells[1]!.trigger('pointerup', touch);
    expect(onPrefetch).not.toHaveBeenCalled();
    await cells[1]!.trigger('pointerdown', touch);
    await cells[1]!.trigger('pointerup', touch);
    expect(onPrefetch).toHaveBeenCalledExactlyOnceWith({item, rowKey: '42', columnKey: 'name', trigger: 'press'});
    wrapper.unmount();
  });
});

// Copyright (c) Meta Platforms, Inc. and affiliates.
import {mount, flushPromises} from '@vue/test-utils';
import {h, nextTick, shallowRef} from 'vue';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {Table} from '@syntrofic/core/Table';
import {useTableInfinityMeasuredRows} from './useTableInfinityMeasuredRows';
import {useTableInfinityVirtualization, type TableInfinityOptions} from './useTableInfinityVirtualization';

type Item = {id: number};
const base: TableInfinityOptions<Item> = {
  rowCount: 1_000_000_000, columnCount: 1_000_000_000,
  rowHeight: 32, columnWidth: 80, viewportHeight: 96, viewportWidth: 160, headerHeight: 40,
  viewportLabel: 'Ledger', rowScrollbarLabel: 'Rows', columnScrollbarLabel: 'Columns',
  getRow: index => ({id: index}),
  getColumn: index => ({key: 'c' + index, header: 'Title ' + index, renderCell: item => 'Item ' + item.id}),
};
function setup(options = base) {
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
  vi.stubGlobal('cancelAnimationFrame', () => {});
  let state!: ReturnType<typeof useTableInfinityVirtualization<Item>>;
  const wrapper = mount({
    setup() {
      state = useTableInfinityVirtualization(options);
      return () => h(Table<Item>, {...state.tableProps, idKey: 'id'});
    },
  }, {attachTo: document.body});
  async function frame() {
    frames.splice(0).forEach(callback => callback(0));
    await nextTick();
    await flushPromises();
  }
  return {wrapper, frame, state};
}
afterEach(() => vi.unstubAllGlobals());

describe('useTableInfinityVirtualization', () => {
  it('bounds a billion-cell axis, indexes cells logically and jumps to the last visible window', async () => {
    const {wrapper, frame, state} = setup();
    await frame();
    expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe('Ledger');
    expect(wrapper.get('table').attributes('aria-rowcount')).toBe('1000000001');
    expect(wrapper.get('table').attributes('aria-colcount')).toBe('1000000000');
    expect(wrapper.findAll('tbody tr')).toHaveLength(7);
    expect(wrapper.findAll('thead th')).toHaveLength(6);
    expect(wrapper.findAll('[role="scrollbar"]')).toHaveLength(2);
    state.scrollToCell(999_999_999, 999_999_999);
    await frame();
    expect(state.tableProps.data.at(-1)?.id).toBe(999_999_999);
    expect(wrapper.findAll('tbody tr').at(-1)?.attributes('aria-rowindex')).toBe('1000000001');
    expect(wrapper.findAll('thead th').at(-1)?.attributes('aria-colindex')).toBe('1000000000');
    const vertical = wrapper.get('[aria-label="Rows"]');
    expect(vertical.attributes('aria-valuenow')).toBe(vertical.attributes('aria-valuemax'));
    await vertical.trigger('keydown', {key: 'Home'});
    await frame();
    expect(state.tableProps.data[0]?.id).toBe(0);
    wrapper.unmount();
  });
  it('reverses horizontal wheel motion in RTL and leaves control-wheel zoom alone', async () => {
    const {wrapper, frame} = setup({...base, direction: 'rtl'});
    const viewport = wrapper.get('[role="group"]').element;
    const scroll = new WheelEvent('wheel', {deltaX: -200, bubbles: true, cancelable: true});
    viewport.dispatchEvent(scroll);
    expect(scroll.defaultPrevented).toBe(true);
    await frame();
    expect(wrapper.get('table').element.style.translate).toBe('200px');
    const zoom = new WheelEvent('wheel', {deltaX: -100, ctrlKey: true, bubbles: true, cancelable: true});
    viewport.dispatchEvent(zoom);
    expect(zoom.defaultPrevented).toBe(false);
    wrapper.unmount();
  });
  it('refreshes the window after shrinking the data and adds inert copies only for measured rows', async () => {
    expect(() => useTableInfinityMeasuredRows({columnIndex: -1})).toThrow(RangeError);
    const measuredRows = useTableInfinityMeasuredRows({columnIndex: 10});
    const count = shallowRef(1000);
    const {wrapper, frame, state} = setup({...base, get rowCount() { return count.value; }, measuredRows});
    state.scrollToCell(999, 0);
    await frame();
    expect(wrapper.get('tbody tr td:last-child').attributes('aria-hidden')).toBe('true');
    expect(wrapper.get('tbody tr td:last-child').attributes()).toHaveProperty('inert');
    expect(wrapper.get('tbody tr').attributes('data-astryx-infinity-key')).toMatch(/^k:/);
    count.value = 2;
    await frame();
    expect(state.tableProps.data.map(item => item.id)).toEqual([0, 1]);
    expect(wrapper.find('[aria-label="Rows"]').exists()).toBe(false);
    wrapper.unmount();
  });
});

it('measures mounted copies, retains heights over a size generation, and forgets them for new data', async () => {
  const observers = new Set<{targets: Set<Element>; callback: ResizeObserverCallback}>();
  class TestObserver {
    targets = new Set<Element>();
    constructor(public callback: ResizeObserverCallback) { observers.add(this); }
    observe(node: Element) { this.targets.add(node); }
    unobserve(node: Element) { this.targets.delete(node); }
    disconnect() { this.targets.clear(); }
  }
  vi.stubGlobal('ResizeObserver', TestObserver);
  const measuredRows = useTableInfinityMeasuredRows({columnIndex: 3});
  const data = shallowRef<string | number>('1');
  const size = shallowRef(0);
  const {wrapper, frame} = setup({
    ...base, measuredRows, rowCount: 3, columnCount: 6,
    get dataGeneration() { return data.value; },
    get sizeGeneration() { return size.value; },
  });
  try {
    await frame();
    expect(wrapper.find('[aria-label="Rows"]').exists()).toBe(false);
    const first = wrapper.get('tbody tr');
    const copy = first.get('td:last-child').element;
    const observer = Array.from(observers).find(item => item.targets.has(copy));
    expect(observer).toBeDefined();
    observer!.callback([
      {target: copy, borderBoxSize: [{blockSize: 64}]} as unknown as ResizeObserverEntry,
    ], observer as unknown as ResizeObserver);
    await flushPromises();
    await frame();
    expect((first.element as HTMLElement).style.blockSize).toBe('64px');
    expect(wrapper.get('[aria-label="Rows"]').attributes('role')).toBe('scrollbar');
    size.value++;
    await frame();
    expect((first.element as HTMLElement).style.blockSize).toBe('64px');
    data.value = 1;
    await frame();
    expect((first.element as HTMLElement).style.blockSize).toBe('32px');
    expect(wrapper.find('[aria-label="Rows"]').exists()).toBe(false);
  } finally { wrapper.unmount(); }
  expect(Array.from(observers).every(observer => observer.targets.size === 0)).toBe(true);
});

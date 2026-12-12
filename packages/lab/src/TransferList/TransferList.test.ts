// Copyright (c) Meta Platforms, Inc. and affiliates.
// TransferList jsdom 行为回归：对照固定版 packages/lab/src/TransferList/TransferList.test.tsx。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {defineComponent, h, nextTick, ref, type Component} from 'vue';
import {mount, type VueWrapper} from '@vue/test-utils';
import TransferList from './TransferList.vue';
import type {TransferListOption} from './types';

const OPTIONS: readonly TransferListOption[] = [
  {value: 'name', label: 'Name', description: 'Primary identifier', group: 'Identity'},
  {value: 'owner', label: 'Owner', description: 'Responsible person', group: 'Identity'},
  {value: 'status', label: 'Status', description: 'Lifecycle state', group: 'Workflow'},
  {value: 'updated', label: 'Updated', description: 'Last update time', group: 'Workflow'},
];

const LOCKED_OPTIONS: readonly TransferListOption[] = [
  {value: 'name', label: 'Name'},
  {value: 'owner', label: 'Owner', isTransferDisabled: true, disabledMessage: 'Owner is required.'},
  {value: 'status', label: 'Status'},
  {value: 'updated', label: 'Updated'},
];

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

function mountControlled(props: Record<string, unknown> = {}, initialValue: readonly string[] = ['name']) {
  const changes: Array<readonly string[]> = [];
  const Host = defineComponent({
    setup() {
      const value = ref<readonly string[]>([...initialValue]);
      return () => h(TransferList as Component, {
        label: 'Columns',
        selectedLabel: 'Selected columns',
        availableLabel: 'Available columns',
        options: OPTIONS,
        ...props,
        value: value.value,
        onChange: (next: readonly string[]) => {
          changes.push([...next]);
          value.value = [...next];
        },
      });
    },
  });
  const wrapper = mount(Host, {attachTo: document.body});
  mounted.push(wrapper as VueWrapper);
  return {wrapper, changes};
}

function button(named: string): HTMLButtonElement {
  const found = Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
    .find(node => node.getAttribute('aria-label') === named || node.textContent?.trim() === named);
  if (!found) throw new Error(`button not found: ${named}`);
  return found;
}

function panel(side: 'selected' | 'available'): HTMLElement {
  const found = document.querySelector<HTMLElement>(`.astryx-transfer-list-panel[data-side="${side}"] > .astryx-transfer-list__panel-body`);
  if (!found) throw new Error(`panel not found: ${side}`);
  return found;
}

async function click(node: HTMLElement) {
  node.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
  await nextTick();
  await nextTick();
}

describe('TransferList 搜索过滤（固定版回归）', () => {
  it('共享搜索框同时过滤两个面板，空结果使用调用方文案', async () => {
    mountControlled({
      hasSearch: true,
      searchLabel: 'Filter columns',
      searchPlaceholder: 'Find a column',
      noResultsText: 'No matching columns',
    }, ['name', 'status']);
    await nextTick();

    const search = document.querySelector<HTMLInputElement>('input[role="searchbox"]');
    expect(search).not.toBeNull();
    // TextInput 的隐藏 label 使用原生 label/for 连线（官方 standalone input 形态）。
    const inputId = search?.id;
    expect(inputId).toBeTruthy();
    expect(document.querySelector(`label[for="${inputId}"]`)?.textContent?.trim()).toBe('Filter columns');
    expect(search?.placeholder).toBe('Find a column');

    search!.value = 'owner';
    search!.dispatchEvent(new Event('input', {bubbles: true}));
    await nextTick();
    await nextTick();

    expect(panel('available').textContent).toContain('Owner');
    expect(panel('available').textContent).not.toContain('Updated');
    expect(panel('selected').textContent).not.toContain('Name');
    expect(panel('selected').textContent).toContain('No matching columns');
  });

  it('搜索匹配 label、字符串 description 与 group，忽略大小写并修剪两端空白', async () => {
    mountControlled({hasSearch: true}, []);
    await nextTick();
    const search = document.querySelector<HTMLInputElement>('input[role="searchbox"]')!;

    search.value = '  PRIMARY IDENTIFIER  ';
    search.dispatchEvent(new Event('input', {bubbles: true}));
    await nextTick();
    expect(panel('available').textContent).toContain('Name');
    expect(panel('available').textContent).not.toContain('Owner');

    search.value = 'workflow';
    search.dispatchEvent(new Event('input', {bubbles: true}));
    await nextTick();
    expect(panel('available').textContent).toContain('Status');
    expect(panel('available').textContent).toContain('Updated');
    expect(panel('available').textContent).not.toContain('Name');
  });
});

describe('TransferList 转移与批量动作（固定版回归）', () => {
  it('Add 追加到已选末尾，Remove 保持剩余顺序', async () => {
    const {changes} = mountControlled({}, ['status', 'name']);
    await nextTick();

    await click(button('Add Owner'));
    expect(changes.at(-1)).toEqual(['status', 'name', 'owner']);
    await click(button('Remove Name'));
    expect(changes.at(-1)).toEqual(['status', 'owner']);
  });

  it('Add all 按 options 顺序添加所有可转移项，Clear 保留 transfer-disabled 项', async () => {
    const changes: Array<readonly string[]> = [];
    const Host = defineComponent({
      setup() {
        const value = ref<readonly string[]>(['status', 'owner']);
        return () => h(TransferList as Component, {
          label: 'Columns', options: LOCKED_OPTIONS, value: value.value,
          hasSelectAll: true, hasClear: true,
          onChange: (next: readonly string[]) => {
            changes.push([...next]);
            value.value = [...next];
          },
        });
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    mounted.push(wrapper as VueWrapper);
    await nextTick();

    await click(button('Add all'));
    expect(changes.at(-1)).toEqual(['status', 'owner', 'name', 'updated']);
    await click(button('Clear'));
    expect(changes.at(-1)).toEqual(['owner']);
  });

  it('transfer-disabled 的行动作保持可见且 aria-disabled，点击不提交', async () => {
    const {changes} = mountControlled({options: LOCKED_OPTIONS}, ['owner']);
    await nextTick();
    const remove = button('Remove Owner');
    expect(remove.getAttribute('aria-disabled')).toBe('true');
    await click(remove);
    expect(changes).toEqual([]);
  });

  it('isDisabled 禁用全部转移与搜索行为，控件仍保持可聚焦的 aria-disabled 形态', async () => {
    mountControlled({hasSearch: true, hasSelectAll: true, hasClear: true, isDisabled: true}, ['name']);
    await nextTick();
    const search = document.querySelector<HTMLInputElement>('input[role="searchbox"]')!;
    expect(search.getAttribute('aria-disabled')).toBe('true');
    expect(search.disabled).toBe(false);

    for (const name of ['Remove Name', 'Add Owner', 'Add all', 'Clear']) {
      const control = button(name);
      expect(control.getAttribute('aria-disabled')).toBe('true');
      expect(control.disabled).toBe(false);
    }
  });
});

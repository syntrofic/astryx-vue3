// Copyright (c) Meta Platforms, Inc. and affiliates.
// Tokenizer bottom-sheet 的 TEMP-PENDING 清扫契约（Wave 9 batch B）：
// 渐进长列表（每批 50）、Clear all / discard 二次确认、busy/结果数播报。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {nextTick} from 'vue';
import type {Component} from 'vue';
import {mount} from '@vue/test-utils';
import Tokenizer from './Tokenizer.vue';
import {__resetLiveRegionsForTest} from '../../composables';
import type {SearchableItem, SearchSource} from './Tokenizer.types';

const SOURCE: SearchSource<SearchableItem> = {
  bootstrap: () => [
    {id: 'a', label: 'Alpha'},
    {id: 'b', label: 'Bravo'},
    {id: 'c', label: 'Charlie'},
  ],
  search: (query: string) =>
    [
      {id: 'a', label: 'Alpha'},
      {id: 'b', label: 'Bravo'},
      {id: 'c', label: 'Charlie'},
    ].filter(item => item.label.toLowerCase().includes(query.toLowerCase())),
};

function manyItems(count: number): SearchableItem[] {
  return Array.from({length: count}, (_, index) => ({
    id: `item-${index + 1}`,
    label: `Item ${index + 1}`,
  }));
}

async function flush(): Promise<void> {
  await nextTick();
  await nextTick();
  await nextTick();
}

/** 让 live region 的「下一帧写入」落地。 */
async function flushFrames(): Promise<void> {
  await new Promise<void>(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  );
}

function buttonsIn(root: ParentNode, label: string): HTMLButtonElement[] {
  return Array.from(root.querySelectorAll('button')).filter(
    button => button.textContent?.trim() === label,
  );
}

function politeRegion(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>(
    '[data-astryx-live-region="polite"]',
  );
}

async function mountAndOpen(
  props: Record<string, unknown> = {},
): Promise<ReturnType<typeof mount>> {
  const wrapper = mount(Tokenizer as Component, {
    attachTo: document.body,
    props: {
      label: 'Labels',
      searchSource: SOURCE,
      presentation: 'bottom-sheet',
      value: [],
      ...props,
    },
  });
  await flush();
  await wrapper.find('button[aria-haspopup="dialog"]').trigger('click');
  await flush();
  return wrapper;
}

afterEach(() => {
  document.body.innerHTML = '';
  __resetLiveRegionsForTest();
  vi.restoreAllMocks();
});

describe('Tokenizer bottom-sheet — 渐进长列表（每批 50）', () => {
  it('首屏只渲染 50 行，data-rendered-count/total-count 反映整集', async () => {
    // 长列表来自「已选项」：source 结果本身被 maxMenuItems 截断（与官方一致）。
    const wrapper = await mountAndOpen({
      value: manyItems(120),
      searchSource: {bootstrap: () => [], search: () => []},
    });
    const list = document.body.querySelector<HTMLElement>(
      '.astryx-tokenizer__sheet-list',
    );
    expect(list).not.toBeNull();
    expect(list?.getAttribute('data-rendered-count')).toBe('50');
    expect(list?.getAttribute('data-total-count')).toBe('120');
    expect(
      list?.querySelectorAll('button[role="checkbox"]').length,
    ).toBe(50);
    // listitem 的 aria-setsize/posinset 按整集计算，不是渲染窗口。
    const firstRow = list?.querySelector('[role="listitem"]');
    expect(firstRow?.getAttribute('aria-setsize')).toBe('120');
    expect(firstRow?.getAttribute('aria-posinset')).toBe('1');
    wrapper.unmount();
  });

  it('滚动到距底部 200px 内渲染下一批；焦点到最后一个已渲染行同样触发', async () => {
    const wrapper = await mountAndOpen({
      value: manyItems(120),
      searchSource: {bootstrap: () => [], search: () => []},
    });
    const list = document.body.querySelector<HTMLElement>(
      '.astryx-tokenizer__sheet-list',
    );
    expect(list).not.toBeNull();
    if (list == null) throw new Error('list missing');
    Object.defineProperty(list, 'scrollHeight', {configurable: true, value: 1000});
    Object.defineProperty(list, 'clientHeight', {configurable: true, value: 400});
    Object.defineProperty(list, 'scrollTop', {configurable: true, value: 400});
    list.dispatchEvent(new Event('scroll'));
    await flush();
    expect(list.getAttribute('data-rendered-count')).toBe('100');

    // 焦点落在第 100 行（最后已渲染）→ 渲染最后一批。
    const rows = list.querySelectorAll<HTMLButtonElement>('button[role="checkbox"]');
    rows[rows.length - 1]?.dispatchEvent(new FocusEvent('focus'));
    await flush();
    expect(list.getAttribute('data-rendered-count')).toBe('120');
    wrapper.unmount();
  });
});

describe('Tokenizer bottom-sheet — Clear all 二次确认', () => {
  it('Clear all 打开 SheetConfirmation，确认后清空 draft 并播报', async () => {
    const wrapper = await mountAndOpen({
      value: [
        {id: 'a', label: 'Alpha'},
        {id: 'b', label: 'Bravo'},
      ],
    });
    const clearAll = buttonsIn(document.body, 'Clear all')[0];
    expect(clearAll).toBeDefined();
    clearAll?.click();
    await flush();

    // 确认框（alertdialog）出现，sheet 仍在。
    const confirmDialog = document.body.querySelector(
      '[role="alertdialog"]',
    ) as HTMLElement | null;
    expect(confirmDialog).not.toBeNull();
    expect(confirmDialog?.textContent).toContain('Clear all selected items?');
    const sheetDialog = document.body.querySelector<HTMLDialogElement>(
      'dialog[aria-label="Labels"]',
    );
    expect(sheetDialog?.hasAttribute('open')).toBe(true);

    // 取消：draft 保留。
    buttonsIn(confirmDialog ?? document.body, 'Cancel')[0]?.click();
    await flush();
    expect(
      document.body.querySelector('[role="alertdialog"]'),
    ).toBeNull();
    const rows = document.body.querySelectorAll<HTMLButtonElement>(
      '.astryx-tokenizer__sheet-row',
    );
    expect(rows[0]?.getAttribute('aria-checked')).toBe('true');

    // 再次 Clear all → 确认：清空 draft + 播报 “All items removed”。
    buttonsIn(document.body, 'Clear all')[0]?.click();
    await flush();
    buttonsIn(
      document.body.querySelector('[role="alertdialog"]') ?? document.body,
      'Clear selection',
    )[0]?.click();
    await flush();
    await flushFrames();
    const after = document.body.querySelectorAll<HTMLButtonElement>(
      '.astryx-tokenizer__sheet-row',
    );
    expect(after[0]?.getAttribute('aria-checked')).toBe('false');
    expect(politeRegion()?.textContent).toContain('All items removed');
    wrapper.unmount();
  });
});

describe('Tokenizer bottom-sheet — 脏 draft 关闭二次确认', () => {
  it('Escape 脏 draft 先确认：Keep editing 保持打开，Discard changes 关闭并丢弃', async () => {
    const wrapper = await mountAndOpen();
    // 选一行 → draft 变脏。
    document.body
      .querySelector<HTMLButtonElement>('.astryx-tokenizer__sheet-row')
      ?.click();
    await flush();

    document.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}),
    );
    await flush();
    const confirm = document.body.querySelector(
      '[role="alertdialog"]',
    ) as HTMLElement | null;
    expect(confirm).not.toBeNull();
    expect(confirm?.textContent).toContain('Discard changes?');
    // sheet 没有被关闭（openChange 被 requestDismiss 拦下）。
    expect(
      document.body.querySelector('button[aria-haspopup="dialog"]')?.getAttribute('aria-expanded'),
    ).toBe('true');

    buttonsIn(confirm ?? document.body, 'Keep editing')[0]?.click();
    await flush();
    expect(document.body.querySelector('[role="alertdialog"]')).toBeNull();
    expect(
      document.body.querySelector('button[aria-haspopup="dialog"]')?.getAttribute('aria-expanded'),
    ).toBe('true');

    // 再 Escape → Discard changes → sheet 关闭。
    document.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}),
    );
    await flush();
    buttonsIn(
      document.body.querySelector('[role="alertdialog"]') ?? document.body,
      'Discard changes',
    )[0]?.click();
    await flush();
    const trigger = wrapper.find('button[aria-haspopup="dialog"]');
    expect(trigger.attributes('aria-expanded')).toBe('false');
    wrapper.unmount();
  });
});

describe('Tokenizer bottom-sheet — busy / 结果数播报', () => {
  it('异步 search：先显示 busy，settle 后按搜索编号播报结果数一次', async () => {
    const pendingSearch: {resolve: ((items: SearchableItem[]) => void) | null} = {
      resolve: null,
    };
    const asyncSource: SearchSource<SearchableItem> = {
      bootstrap: () => [],
      search: () =>
        new Promise<SearchableItem[]>(resolve => {
          pendingSearch.resolve = resolve;
        }),
    };
    const wrapper = await mountAndOpen({
      searchSource: asyncSource,
      debounceMs: 0,
    });
    const input = document.body.querySelector<HTMLInputElement>(
      '.astryx-tokenizer__sheet-search-row input',
    );
    expect(input).not.toBeNull();
    input!.value = 'it';
    input!.dispatchEvent(new Event('input'));
    await flush();
    expect(
      document.body.querySelector('.astryx-tokenizer__sheet-pending'),
    ).not.toBeNull();
    expect(
      document.body.querySelector('.astryx-tokenizer__sheet-list')?.getAttribute('aria-busy'),
    ).toBe('true');

    pendingSearch.resolve?.(manyItems(3));
    await flush();
    await flushFrames();
    expect(
      document.body.querySelector('.astryx-tokenizer__sheet-pending'),
    ).toBeNull();
    expect(politeRegion()?.textContent).toBe('3 results');
    wrapper.unmount();
  });

  it('输入低于 minQueryLength 的查询不播报结果数', async () => {
    const wrapper = await mountAndOpen({minQueryLength: 3});
    const input = document.body.querySelector<HTMLInputElement>(
      '.astryx-tokenizer__sheet-search-row input',
    );
    expect(input).not.toBeNull();
    input!.value = 'ab';
    input!.dispatchEvent(new Event('input'));
    await flush();
    await flushFrames();
    expect(politeRegion()?.textContent ?? '').not.toMatch(/results/);
    wrapper.unmount();
  });
});

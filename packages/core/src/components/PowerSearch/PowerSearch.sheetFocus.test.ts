// 焦点恢复的行为测试：行删除 / Clear all 确认 / 受控更新移除聚焦行之后，
// 焦点按官方 nearestEditableIndex 数学落在最近可编辑行的 remove 按钮上，
// 或回退到 Add filter。对照官方 PowerSearchBottomSheet.tsx 的受控更新
// useLayoutEffect 与 useEnsureFocusInSheet 契约。
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {nextTick, type Component} from 'vue';
import {mount} from '@vue/test-utils';
import PowerSearch from './PowerSearch.vue';
import {__resetLiveRegionsForTest} from '../../composables';
import type {
  PowerSearchConfig,
  PowerSearchFilter,
  PowerSearchPresentation,
} from './PowerSearch.types';

const CONFIG: PowerSearchConfig = {
  name: 'IssueSearch',
  fields: [
    {
      key: 'title',
      label: 'Title',
      operators: [{key: 'contains', label: 'contains', value: {type: 'string'}}],
    },
    {
      key: 'status',
      label: 'Status',
      group: 'Meta',
      operators: [
        {
          key: 'is',
          label: 'is',
          value: {
            type: 'enum',
            values: [
              {value: 'open', label: 'Open'},
              {value: 'closed', label: 'Closed'},
            ],
          },
        },
      ],
    },
    {
      key: 'archived',
      label: 'Archived',
      group: 'Meta',
      operators: [{key: 'is_true', label: 'is true', value: {type: 'empty'}}],
    },
  ],
};

const THREE_FILTERS: PowerSearchFilter[] = [
  {field: 'status', operator: 'is', value: {type: 'enum', value: 'open'}},
  {field: 'archived', operator: 'is_true', value: {type: 'empty'}},
  {field: 'title', operator: 'contains', value: {type: 'string', value: 'x'}},
];

function stubMatchMedia(): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string): MediaQueryList =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  });
}

async function flush(): Promise<void> {
  await nextTick();
  await nextTick();
  await nextTick();
  await nextTick();
}

async function mountAndOpen(props: Record<string, unknown> = {}) {
  const wrapper = mount(PowerSearch as Component, {
    attachTo: document.body,
    props: {
      config: CONFIG,
      filters: [],
      presentation: 'bottom-sheet' as PowerSearchPresentation,
      ...props,
    },
  });
  await flush();
  await wrapper.find('button[aria-haspopup="dialog"]').trigger('click');
  await flush();
  return wrapper;
}

function removeButtons(): HTMLButtonElement[] {
  return Array.from(
    document.body.querySelectorAll<HTMLButtonElement>('[data-sheet-remove]'),
  );
}

/** 聚焦元素所在行（data-sheet-row-index）+ 是否 remove 按钮的描述。 */
function activeRowIndex(): string {
  const el = document.activeElement as HTMLElement | null;
  if (el == null || el === document.body) return 'body';
  const row = el.closest<HTMLElement>('[data-sheet-row-index]');
  const part = el.hasAttribute('data-sheet-remove')
    ? 'remove'
    : el.hasAttribute('data-sheet-add')
      ? 'add'
      : el.tagName.toLowerCase();
  return `${row?.dataset.sheetRowIndex ?? '?'}:${part}`;
}

beforeEach(() => {
  stubMatchMedia();
});

afterEach(() => {
  document.body.innerHTML = '';
  __resetLiveRegionsForTest();
});

describe('PowerSearch sheet — 行删除的焦点恢复（nearestEditableIndex）', () => {
  it('删除中间行：焦点落到被删位置的 remove 按钮（原下一行移上来，距离 0）', async () => {
    const wrapper = await mountAndOpen({filters: THREE_FILTERS});
    expect(removeButtons().length).toBe(3);
    removeButtons()[1]!.click();
    await flush();
    // 剩余 [status(0), title(1)]，removedIndex=1 → 新 index 1（title 行）。
    expect(removeButtons().length).toBe(2);
    expect(activeRowIndex()).toBe('1:remove');
    wrapper.unmount();
  });

  it('删除末尾行：焦点落到前一行 remove', async () => {
    const wrapper = await mountAndOpen({filters: THREE_FILTERS});
    removeButtons()[2]!.click();
    await flush();
    // 剩余 [status(0), archived(1)]，removedIndex=2 → 最近候选 index 1。
    expect(activeRowIndex()).toBe('1:remove');
    wrapper.unmount();
  });

  it('删除唯一行：焦点落到 Add filter', async () => {
    const wrapper = await mountAndOpen({filters: [THREE_FILTERS[0]!]});
    expect(removeButtons().length).toBe(1);
    removeButtons()[0]!.click();
    await flush();
    expect(removeButtons().length).toBe(0);
    expect(activeRowIndex()).toBe('?:add');
    wrapper.unmount();
  });

  it('跨过只读行：[editable, readonly, editable] 删首行 → 焦点到唯一可编辑行', async () => {
    const rows: PowerSearchFilter[] = [
      {field: 'status', operator: 'is', value: {type: 'enum', value: 'open'}},
      {field: 'archived', operator: 'is_true', value: {type: 'empty'}, isReadOnly: true},
      {field: 'title', operator: 'contains', value: {type: 'string', value: 'x'}},
    ];
    const wrapper = await mountAndOpen({filters: rows});
    // 只读行没有 remove 按钮：removes = [status 行, title 行]。
    expect(removeButtons().length).toBe(2);
    removeButtons()[0]!.click();
    await flush();
    // 剩余 [archived(0,只读), title(1)] → 候选只有 index 1。
    expect(activeRowIndex()).toBe('1:remove');
    wrapper.unmount();
  });

  it('连续删除不需要重新瞄准：第二次删除后焦点仍在新近行 remove 上', async () => {
    const wrapper = await mountAndOpen({filters: THREE_FILTERS});
    removeButtons()[1]!.click();
    await flush();
    expect(activeRowIndex()).toBe('1:remove');
    // 焦点已在 remove 按钮上，直接再次激活（连续删除路径）。
    (document.activeElement as HTMLButtonElement).click();
    await flush();
    expect(removeButtons().length).toBe(1);
    // 剩余 [status(0)]，removedIndex=1 → 候选 0。
    expect(activeRowIndex()).toBe('0:remove');
    wrapper.unmount();
  });
});

describe('PowerSearch sheet — Clear all 确认后的焦点', () => {
  it('确认清空后焦点落到 Add filter（Clear all 按钮自身已卸载）', async () => {
    const wrapper = await mountAndOpen({filters: THREE_FILTERS, hasClear: true});
    const clearAll = [...document.body.querySelectorAll('button')].find(
      b => b.textContent?.trim() === 'Clear all',
    ) as HTMLButtonElement | undefined;
    expect(clearAll).not.toBeUndefined();
    clearAll!.click();
    await flush();
    const confirmation = document.body.querySelector('[role="alertdialog"]');
    const confirm = [...(confirmation ?? document.body).querySelectorAll('button')].find(
      b => b.textContent?.trim() === 'Clear filters',
    ) as HTMLButtonElement | undefined;
    expect(confirm).not.toBeUndefined();
    confirm!.click();
    await flush();
    expect(removeButtons().length).toBe(0);
    expect(activeRowIndex()).toBe('?:add');
    wrapper.unmount();
  });
});

describe('PowerSearch sheet — 受控 config 更新移除聚焦行', () => {
  it('Add filter 中聚焦字段行被受控 config 更新移除后焦点留在 sheet 内', async () => {
    const wrapper = await mountAndOpen({filters: []});
    const fieldRows = Array.from(
      document.body.querySelectorAll<HTMLButtonElement>('.astryx-power-search__bs-field-row'),
    );
    expect(fieldRows.length).toBe(3);
    fieldRows[1]!.focus();
    await flush();
    expect(document.activeElement).toBe(fieldRows[1]);
    // 受控 config 更新：移除 status 字段。
    await wrapper.setProps({
      config: {
        ...CONFIG,
        fields: CONFIG.fields.filter(field => field.key !== 'status'),
      },
    });
    await flush();
    const active = document.activeElement as HTMLElement | null;
    expect(active).not.toBeNull();
    expect(active).not.toBe(document.body);
    // 焦点落在 sheet 内的某个可交互元素上（另一字段行或 Add filter 控件）。
    expect(active?.closest('.astryx-power-search__bs-sheet')).not.toBeNull();
    wrapper.unmount();
  });
});

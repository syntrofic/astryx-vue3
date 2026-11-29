// Copyright (c) Meta Platforms, Inc. and affiliates.
// PowerSearch bottom-sheet 的 TEMP-PENDING 清扫契约（Wave 9 batch B）：
// content-search、字段分组标题、1000 行浏览上限、Clear all / discard 二次确认。

import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {nextTick} from 'vue';
import type {Component} from 'vue';
import {mount} from '@vue/test-utils';
import PowerSearch from './PowerSearch.vue';
import {__resetLiveRegionsForTest} from '../../composables';
import type {
  PowerSearchConfig,
  PowerSearchFilter,
  PowerSearchPresentation,
} from './PowerSearch.types';

const BASE_CONFIG: PowerSearchConfig = {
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

const FILTERS: PowerSearchFilter[] = [
  {
    field: 'status',
    operator: 'is',
    value: {type: 'enum', value: 'open'},
  },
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
}

function buttonsIn(root: ParentNode, label: string): HTMLButtonElement[] {
  return Array.from(root.querySelectorAll('button')).filter(
    button => button.textContent?.trim() === label,
  );
}

/** 栈顶的打开 dialog：优先 data-sheet-stack="top"，否则最后一个打开。 */
function sheetDialog(): HTMLDialogElement | null {
  const dialogs = Array.from(
    document.body.querySelectorAll<HTMLDialogElement>('dialog[aria-label]'),
  );
  const top = dialogs.find(
    dialog =>
      dialog.hasAttribute('open') &&
      dialog.getAttribute('data-sheet-stack') === 'top',
  );
  if (top != null) return top;
  const open = dialogs.filter(dialog => dialog.hasAttribute('open'));
  return open[open.length - 1] ?? null;
}

function confirmationDialog(): HTMLElement | null {
  return document.body.querySelector('[role="alertdialog"]');
}

async function mountAndOpen(
  props: Record<string, unknown> = {},
): Promise<ReturnType<typeof mount>> {
  const wrapper = mount(PowerSearch as Component, {
    attachTo: document.body,
    props: {
      config: BASE_CONFIG,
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

beforeEach(() => {
  stubMatchMedia();
});

afterEach(() => {
  document.body.innerHTML = '';
  __resetLiveRegionsForTest();
});

describe('PowerSearch bottom-sheet — 字段分组标题', () => {
  it('ungrouped 字段在前（标题 General），其后按 group 首次出现顺序分组', async () => {
    const wrapper = await mountAndOpen();
    // 空 filters + 可交互：直接从 Add filter 进入。
    expect(sheetDialog()?.getAttribute('aria-label')).toBe('Add filter');
    const sheet = document.body.querySelector('.astryx-power-search__bs-sheet');
    expect(sheet).not.toBeNull();
    const titles = Array.from(
      document.body.querySelectorAll('.astryx-power-search__bs-field-group-title'),
    ).map(node => node.textContent?.trim());
    expect(titles).toEqual(['General', 'Meta']);
    // General 组只含 Title；Meta 组含 Status / Archived。
    const groups = document.body.querySelectorAll(
      '.astryx-power-search__bs-field-group',
    );
    expect(groups[0]?.querySelectorAll('.astryx-power-search__bs-field-row').length).toBe(1);
    expect(groups[1]?.querySelectorAll('.astryx-power-search__bs-field-row').length).toBe(2);
    wrapper.unmount();
  });
});

describe('PowerSearch bottom-sheet — content-search', () => {
  const CONTENT_CONFIG: PowerSearchConfig = {
    ...BASE_CONFIG,
    contentSearchFieldKey: 'title',
  };

  it('contentSearchFieldKey 用搜索框替代字段浏览，bootstrap 建议列出字段', async () => {
    const wrapper = await mountAndOpen({config: CONTENT_CONFIG});
    const searchbox = document.body.querySelector<HTMLInputElement>(
      '[role="searchbox"]',
    );
    expect(searchbox).not.toBeNull();
    // bootstrap 建议 = 全部字段。
    const rows = document.body.querySelectorAll(
      '.astryx-power-search__bs-sheet li',
    );
    expect(rows.length).toBe(3);
    wrapper.unmount();
  });

  it('键入过滤建议；点击建议进入 value 步，Cancel 回到 content-search', async () => {
    const wrapper = await mountAndOpen({
      config: CONTENT_CONFIG,
      presentation: 'bottom-sheet' as PowerSearchPresentation,
    });
    const searchbox = document.body.querySelector<HTMLInputElement>(
      '[role="searchbox"]',
    );
    expect(searchbox).not.toBeNull();
    searchbox!.value = 'Status';
    searchbox!.dispatchEvent(new Event('input'));
    await flush();
    const rows = Array.from(
      document.body.querySelectorAll('.astryx-power-search__bs-sheet li'),
    );
    expect(rows.map(row => row.textContent?.trim())).toContain('Status');
    // 点击 Status → create 编辑器（value 步）。
    (rows.find(row => row.textContent?.trim() === 'Status')
      ?.querySelector('button') as HTMLButtonElement | null)?.click();
    await flush();
    const dialog = sheetDialog();
    expect(dialog?.getAttribute('aria-label')).toBe('Status is');
    // Cancel → 回到 Add filter（content-search）。
    buttonsIn(document.body, 'Cancel')[0]?.click();
    await flush();
    expect(sheetDialog()?.getAttribute('aria-label')).toBe('Add filter');
    wrapper.unmount();
  });
});

describe('PowerSearch bottom-sheet — 1000 行浏览上限', () => {
  it('空查询的字段浏览最多渲染 1000 行（MAX_BROWSE_MENU_ITEMS）', async () => {
    const fields = Array.from({length: 1200}, (_, index) => ({
      key: `field-${index + 1}`,
      label: `Field ${index + 1}`,
      operators: [{key: 'is', label: 'is', value: {type: 'empty' as const}}],
    }));
    const bigConfig: PowerSearchConfig = {
      name: 'BigSearch',
      fields,
    };
    const wrapper = await mountAndOpen({config: bigConfig});
    const rows = document.body.querySelectorAll(
      '.astryx-power-search__bs-field-row',
    );
    expect(rows.length).toBe(1000);
    wrapper.unmount();
  }, 15000);
});

describe('PowerSearch bottom-sheet — 三 sheet 堆叠', () => {
  it('Filters 上打开 Add filter，Escape 只关顶层并露出 Filters', async () => {
    const wrapper = await mountAndOpen({filters: FILTERS});
    expect(sheetDialog()?.getAttribute('aria-label')).toBe('Filters');
    // manage header 的 Add filter（icon-only，aria-label）。
    const addFilter = document.body.querySelector<HTMLButtonElement>(
      'button[aria-label="Add filter"]',
    );
    expect(addFilter).not.toBeNull();
    addFilter!.click();
    await flush();
    expect(sheetDialog()?.getAttribute('aria-label')).toBe('Add filter');
    // 两张都打开：Filters 被覆盖 + 让位 + inert。
    const filtersDialog = Array.from(
      document.body.querySelectorAll<HTMLDialogElement>('dialog[aria-label]'),
    ).find(dialog => dialog.getAttribute('aria-label') === 'Filters');
    expect(filtersDialog?.hasAttribute('open')).toBe(true);
    expect(filtersDialog?.getAttribute('data-sheet-stack')).toBe('covered');
    expect(filtersDialog?.hasAttribute('inert')).toBe(true);

    // Escape：只关顶层 Add filter，露出 Filters。
    document.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}),
    );
    await flush();
    await flush();
    expect(sheetDialog()?.getAttribute('aria-label')).toBe('Filters');
    expect(
      Array.from(
        document.body.querySelectorAll<HTMLDialogElement>('dialog[aria-label]'),
      ).find(dialog => dialog.getAttribute('aria-label') === 'Filters')
        ?.getAttribute('data-sheet-stack'),
    ).toBeNull();
    wrapper.unmount();
  });
});

describe('PowerSearch bottom-sheet — Clear all 二次确认', () => {
  it('Clear all 先确认：Keep filters 保留，Clear filters 清空可编辑 filter', async () => {
    const wrapper = await mountAndOpen({
      filters: FILTERS,
      hasClear: true,
    });
    expect(sheetDialog()?.getAttribute('aria-label')).toBe('Filters');
    buttonsIn(document.body, 'Clear all')[0]?.click();
    await flush();
    expect(confirmationDialog()).not.toBeNull();
    expect(confirmationDialog()?.textContent).toContain('Clear all filters?');
    // Keep filters：草稿保留。
    buttonsIn(confirmationDialog() ?? document.body, 'Keep filters')[0]?.click();
    await flush();
    expect(confirmationDialog()).toBeNull();
    expect(document.body.textContent).toContain('Status');
    // 再确认 → 清空草稿行（不立即 emit），并回到 Filters 空态。
    buttonsIn(document.body, 'Clear all')[0]?.click();
    await flush();
    buttonsIn(confirmationDialog() ?? document.body, 'Clear filters')[0]?.click();
    await flush();
    expect(confirmationDialog()).toBeNull();
    // 清空后 draft 已脏：官方空态标题是 "No filters"（noFiltersInDraft）。
    expect(document.body.textContent).toContain('No filters');
    expect(wrapper.emitted('change')).toBeUndefined();
    wrapper.unmount();
  });
});

describe('PowerSearch bottom-sheet — 脏 draft 关闭二次确认', () => {
  it('Escape 脏 draft 先确认：Keep editing 保持打开，Discard changes 丢弃', async () => {
    const wrapper = await mountAndOpen({filters: FILTERS});
    // 行删除 → draft 变脏。
    const remove = [...document.body.querySelectorAll('button')].find(button =>
      button.getAttribute('aria-label')?.startsWith('Remove Status'),
    );
    expect(remove).not.toBeUndefined();
    remove!.click();
    await flush();
    document.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}),
    );
    await flush();
    expect(confirmationDialog()).not.toBeNull();
    expect(confirmationDialog()?.textContent).toContain('Discard changes?');
    // sheet 仍未关闭。
    expect(sheetDialog()?.hasAttribute('open')).toBe(true);
    buttonsIn(confirmationDialog() ?? document.body, 'Keep editing')[0]?.click();
    await flush();
    expect(confirmationDialog()).toBeNull();
    // 再次 Escape → Discard changes → 关闭且不提交。
    document.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}),
    );
    await flush();
    buttonsIn(
      confirmationDialog() ?? document.body,
      'Discard changes',
    )[0]?.click();
    await flush();
    expect(wrapper.emitted('change')).toBeUndefined();
    expect(
      wrapper.find('button[aria-haspopup="dialog"]').attributes('aria-expanded'),
    ).toBe('false');
    wrapper.unmount();
  });
});

describe('PowerSearch bottom-sheet — value 步 footer 契约', () => {
  /** 进入 create value 步（Title 字段，string 类型）。 */
  async function enterCreateValueStep(wrapper: unknown): Promise<void> {
    void wrapper;
    const rows = Array.from(
      document.body.querySelectorAll<HTMLElement>('.astryx-power-search__bs-field-row'),
    );
    // 字段行自身就是 button（与 sheetOverride 测试的点击方式一致）。
    rows.find(row => row.textContent?.includes('Title'))?.click();
    await flush();
  }

  function valueSheetFooter(): HTMLElement | null {
    // value 步的 footer 不带 fixed-footer（整片滚动 + sticky footer）。
    return Array.from(
      document.body.querySelectorAll<HTMLElement>('.astryx-power-search__bs-footer'),
    ).find(el => !el.classList.contains('astryx-power-search__bs-fixed-footer')) ?? null;
  }

  it('create 模式主按钮文案为 Add filter，未填值时禁用；edit 模式为 Apply', async () => {
    const wrapper = await mountAndOpen();
    await enterCreateValueStep(wrapper);
    const footer = valueSheetFooter();
    expect(footer).not.toBeNull();
    // 官方 saveButtonLabel：create 草稿用 sheet.addFilter。
    const addButtons = buttonsIn(footer!, 'Add filter');
    expect(addButtons.length).toBe(1);
    // 草稿还没有值 → isSaveDisabled。
    expect(addButtons[0]?.getAttribute('aria-disabled')).toBe('true');
    // Cancel + Apply 双按钮，均带 equal-action 类。
    expect(buttonsIn(footer!, 'Cancel').length).toBe(1);
    expect(
      footer!.querySelectorAll('.astryx-power-search__bs-footer-equal-action').length,
    ).toBe(2);
    wrapper.unmount();

    // edit 模式：点击 Filters 行进入，主按钮文案 Apply（官方 editor.apply）。
    const wrapper2 = await mountAndOpen({filters: FILTERS});
    const rowMain = document.body.querySelector<HTMLButtonElement>(
      '[data-sheet-row-index] button',
    );
    rowMain?.click();
    await flush();
    const footer2 = valueSheetFooter();
    expect(footer2).not.toBeNull();
    expect(buttonsIn(footer2!, 'Apply').length).toBe(1);
    // 行自带的值就位 → Apply 可点。
    expect(buttonsIn(footer2!, 'Apply')[0]?.getAttribute('aria-disabled')).toBeNull();
    wrapper2.unmount();
  });

  it('isReadOnly 时 footer 只有 solo Cancel（width 100% + sole-action + touch-hit-area）', async () => {
    const wrapper = await mountAndOpen({filters: FILTERS, isReadOnly: true});
    const rowMain = document.body.querySelector<HTMLButtonElement>(
      '[data-sheet-row-index] button',
    );
    rowMain?.click();
    await flush();
    const footer = valueSheetFooter();
    expect(footer).not.toBeNull();
    const buttons = footer!.querySelectorAll(':scope > button');
    expect(buttons.length).toBe(1);
    expect(buttons[0]?.textContent?.trim()).toBe('Cancel');
    expect(buttons[0]?.classList.contains('astryx-power-search__bs-footer-sole-action')).toBe(true);
    expect(buttons[0]?.classList.contains('astryx-power-search__sheet-touch-hit-area')).toBe(true);
    expect(buttonsIn(footer!, 'Apply').length).toBe(0);
    expect(buttonsIn(footer!, 'Add filter').length).toBe(0);
    wrapper.unmount();
  });

  it('value sheet 根不带 with-fixed-footer、body 无 scroll viewport 包裹（整片滚动）', async () => {
    const wrapper = await mountAndOpen();
    await enterCreateValueStep(wrapper);
    const footer = valueSheetFooter();
    const sheet = footer?.closest<HTMLElement>('.astryx-power-search__bs-sheet');
    expect(sheet).not.toBeNull();
    expect(sheet?.classList.contains('astryx-power-search__bs-sheet-with-fixed-footer')).toBe(false);
    expect(sheet?.querySelector('.astryx-power-search__bs-scroll-viewport')).toBeNull();
    // string 输入型编辑器包在 editorInput 里（官方 SheetValueEditor）。
    expect(sheet?.querySelector('.astryx-power-search__bs-editor-input')).not.toBeNull();
    wrapper.unmount();
  });

  it('Operator 组：多可见操作符时渲染 RadioList，切换同值类型操作符保留值', async () => {
    const multiConfig: PowerSearchConfig = {
      name: 'MultiSearch',
      fields: [
        {
          key: 'title',
          label: 'Title',
          operators: [
            {key: 'contains', label: 'contains', value: {type: 'string'}},
            {key: 'equals', label: 'equals', value: {type: 'string'}},
          ],
        },
      ],
    };
    const wrapper = await mountAndOpen({config: multiConfig});
    await enterCreateValueStep(wrapper);
    // Operator 组在 control-section 里，是 RadioList（radiogroup）。
    const section = document.body.querySelector<HTMLElement>(
      '.astryx-power-search__bs-control-section',
    );
    expect(section).not.toBeNull();
    const group = section?.querySelector<HTMLElement>('[role="radiogroup"]');
    expect(group).not.toBeNull();
    // 行 label 是 fieldOperator 全文（官方 sheet.fieldOperator）。
    const radios = Array.from(section!.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
    expect(radios.length).toBe(2);
    expect(section!.textContent).toContain('Title contains');
    expect(section!.textContent).toContain('Title equals');

    // 填入值后切换 equals（同 string 类型）→ 值保留，Apply 保持可点。
    const input = document.body.querySelector<HTMLInputElement>(
      '.astryx-power-search__bs-editor-input input',
    );
    expect(input).not.toBeNull();
    input!.value = 'hello';
    input!.dispatchEvent(new Event('input'));
    await flush();
    const equalsRadio = radios.find(radio => radio.value === 'equals');
    equalsRadio?.click();
    await flush();
    const footer = valueSheetFooter();
    expect(buttonsIn(footer!, 'Add filter')[0]?.getAttribute('aria-disabled')).toBeNull();
    const inputAfter = document.body.querySelector<HTMLInputElement>(
      '.astryx-power-search__bs-editor-input input',
    );
    expect(inputAfter?.value).toBe('hello');
    wrapper.unmount();
  });
});

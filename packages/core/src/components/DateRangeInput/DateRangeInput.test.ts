// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file DateRangeInput.test.ts
 * @output SSR 冒烟 + size/status/disabled/required 变体 + 受控/非受控 +
 *   清除 + 预设区间 + 范围 span 校验 + 弹层开合 + 日历选择
 * @position 契约 §7（SSR 冒烟 + 变体 + 关键交互 + v-model/update:value）。
 */

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, nextTick} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import DateRangeInput from './DateRangeInput.vue';
import {calendarLoader} from './DateRangeSheet';
import type {DateRange} from './DateRangeInput.types';
import type {DateRangeInputPresentation} from './index';

async function renderSsr(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({render: () => h(DateRangeInput, props as never)});
  return renderToString(app);
}

const RANGE: DateRange = {start: '2026-01-01', end: '2026-01-31'};

describe('DateRangeInput presentation', () => {
  it.each<DateRangeInputPresentation>(['popover', 'adaptive-bottom-sheet', 'bottom-sheet'])(
    'keeps %s out of the DOM until activated', async presentation => {
      const html = await renderSsr({label: 'Range', presentation});
      expect(html).not.toContain(' presentation=');
      expect(html).not.toContain('<dialog');
      expect(html).toContain('aria-expanded="false"');
    },
  );

  it('cancels an opening held during the first sheet load on Escape', async () => {
    const wrapper = mount(DateRangeInput, {
      props: {label: 'Book', presentation: 'bottom-sheet', value: RANGE},
      attachTo: document.body,
    });
    try {
      const trigger = wrapper.get('.astryx-date-range-input__trigger');
      trigger.element.dispatchEvent(new MouseEvent('click', {bubbles: true}));
      trigger.element.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
      await vi.dynamicImportSettled();
      expect(trigger.attributes('aria-expanded')).toBe('false');
      expect(wrapper.find('dialog').exists()).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });

  it.each(['focusout', 'outside', 'disabled', 'unmount'])('drops a pending popover on %s', async action => {
    const calendar = await calendarLoader.load();
    expect(calendar).toBeDefined();
    let resolve!: (frame: typeof calendar) => void;
    const pending = new Promise<typeof calendar>(done => { resolve = done; });
    const loaded = vi.spyOn(calendarLoader, 'loaded').mockReturnValue(undefined);
    const load = vi.spyOn(calendarLoader, 'load').mockReturnValue(pending);
    const wrapper = mount(DateRangeInput, {
      props: {label: 'Book', presentation: 'popover', value: RANGE},
      attachTo: document.body,
    });
    try {
      const trigger = wrapper.get('.astryx-date-range-input__trigger');
      await trigger.trigger('click');
      await trigger.trigger('click');
      expect(load).toHaveBeenCalledTimes(1);
      expect(trigger.attributes('aria-expanded')).toBe('false');
      if (action === 'focusout') await trigger.trigger('focusout', {relatedTarget: document.body});
      if (action === 'outside') document.body.dispatchEvent(new Event('pointerdown', {bubbles: true}));
      if (action === 'disabled') await wrapper.setProps({isDisabled: true});
      if (action === 'unmount') wrapper.unmount();
      resolve(calendar);
      await pending;
      await nextTick();
      expect(trigger.attributes('aria-expanded')).toBe('false');
      expect(document.querySelector('[role="dialog"]')).toBeNull();
    } finally {
      if (action !== 'unmount') wrapper.unmount();
      loaded.mockRestore();
      load.mockRestore();
    }
  });

  it('defers a reversed pair of day picks until Apply, with no popover aria-controls', async () => {
    const width = vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(600);
    const wrapper = mount(DateRangeInput, {
      props: {label: 'Book', presentation: 'bottom-sheet', value: RANGE},
      attachTo: document.body,
    });
    try {
      const trigger = wrapper.get('.astryx-date-range-input__trigger');
      await trigger.trigger('click');
      await vi.dynamicImportSettled();
      expect(trigger.attributes('aria-expanded')).toBe('true');
      expect(trigger.attributes('aria-controls')).toBeUndefined();
      const sheet = wrapper.get('.astryx-date-range-input__sheet');
      expect(sheet.get('h2').text()).toBe('Book');
      const apply = sheet.get('.astryx-date-range-input__sheet-footer button');
      expect(apply.text()).toContain('Apply');
      await sheet.get('button[data-date="2026-01-19"]').trigger('click');
      expect(apply.attributes('aria-disabled')).toBe('true');
      await sheet.get('button[data-date="2026-01-07"]').trigger('click');
      expect(wrapper.emitted('change')).toBeUndefined();
      await apply.trigger('click');
      expect(wrapper.emitted('change')).toEqual([[{start: '2026-01-07', end: '2026-01-19'}]]);
      expect(trigger.attributes('aria-expanded')).toBe('false');
    } finally {
      width.mockRestore();
      wrapper.unmount();
    }
  });

  it('chooses the adaptive sheet by primary pointer, drops a dismissed draft and applies a preset once', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(pointer: coarse)', media: query,
      addEventListener() {}, removeEventListener() {},
    }));
    const wrapper = mount(DateRangeInput, {
      props: {label: 'Period', presentation: 'adaptive-bottom-sheet', value: null,
        presets: [{label: 'January', getRange: () => RANGE}]},
      attachTo: document.body,
    });
    try {
      await nextTick();
      const trigger = wrapper.get('.astryx-date-range-input__trigger');
      await trigger.trigger('click');
      await vi.dynamicImportSettled();
      const preset = '.astryx-date-range-input__preset-row button';
      const apply = '.astryx-date-range-input__sheet-footer button';
      await wrapper.get(preset).trigger('click');
      expect(wrapper.get(preset).attributes('aria-current')).toBe('true');
      await trigger.trigger('click');
      await trigger.trigger('click');
      expect(wrapper.get(preset).attributes('aria-current')).toBeUndefined();
      expect(wrapper.emitted('change')).toBeUndefined();
      await wrapper.get(preset).trigger('click');
      await wrapper.get(apply).trigger('click');
      expect(wrapper.emitted('change')).toEqual([[RANGE]]);
      await wrapper.setProps({presentation: 'popover'});
      await trigger.trigger('click');
      await vi.dynamicImportSettled();
      expect(trigger.attributes('aria-controls')).toBeTruthy();
    } finally {
      wrapper.unmount();
      vi.unstubAllGlobals();
    }
  });
});

describe('DateRangeInput — SSR', () => {
  it('渲染 Field 外壳 + 控件盒 + 日历切换 + 触发器', async () => {
    const html = await renderSsr({label: 'Range', value: null});
    expect(html).toContain('class="astryx-field');
    expect(html).toContain('class="astryx-date-range-input');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('aria-label="Open calendar"');
    expect(html).toContain('aria-label="Range: Select date range"');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('<template>');
  });

  it('value 显示为短日期区间（SSR today 未知 → 带年份）', async () => {
    const html = await renderSsr({label: 'Range', value: RANGE, hasClear: false});
    expect(html).toContain('Jan 1, 2026 – Jan 31, 2026');
  });

  it('size 反射 data-size，disabled 反射 data-disabled 与 aria-disabled', async () => {
    const sm = await renderSsr({label: 'R', value: null, size: 'sm'});
    expect(sm).toContain('data-size="sm"');
    const disabled = await renderSsr({
      label: 'R',
      value: null,
      isDisabled: true,
    });
    expect(disabled).toContain('data-disabled="disabled"');
    expect(disabled).toContain('aria-disabled="true"');
  });

  it('required 渲染 Field 标记 + 隐藏 Required 描述', async () => {
    const html = await renderSsr({label: 'R', value: null, isRequired: true});
    expect(html).toContain('Required');
    expect(html).toContain('class="astryx-visually-hidden__clip"');
  });

  it('status 反射 data-status、aria-invalid 与消息框', async () => {
    const html = await renderSsr({
      label: 'R',
      value: null,
      status: {type: 'error', message: 'Bad'},
    });
    expect(html).toContain('data-status="error"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('astryx-field-status');
    expect(html).toContain('astryx-input-status-icon');
  });

  it('statusVariant="detached" 不渲染 on-field 状态图标', async () => {
    const html = await renderSsr({
      label: 'R',
      value: null,
      status: {type: 'error', message: 'Bad'},
      statusVariant: 'detached',
    });
    expect(html).not.toContain('astryx-input-status-icon');
    expect(html).toContain('data-variant="detached"');
  });

  it('loading → spinner + aria-busy', async () => {
    const html = await renderSsr({
      label: 'R',
      value: RANGE,
      isLoading: true,
      hasClear: false,
    });
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('astryx-spinner');
  });

  it('自定义 placeholder 与 hasClear 默认 true（有值时）', async () => {
    const html = await renderSsr({
      label: 'R',
      value: null,
      placeholder: 'Pick',
    });
    expect(html).toContain('Pick');
    const clear = await renderSsr({label: 'R', value: RANGE});
    expect(clear).toContain('astryx-input-clear-button');
    expect(clear).toContain('aria-label="Clear R"');
  });
});

describe('DateRangeInput — 受控 / 非受控', () => {
  it('受控：value 为准，change 与 update:value 均触发', async () => {
    const wrapper = mount(DateRangeInput, {
      props: {
        label: 'R',
        value: RANGE,
        hasClear: true,
        presets: [
          {
            label: 'March',
            getRange: () => ({start: '2026-03-01', end: '2026-03-31'}),
          },
        ],
      },
      attachTo: document.body,
    });
    const clearButton = wrapper.find('.astryx-input-clear-button');
    expect(clearButton.exists()).toBe(true);
    await clearButton.trigger('click');
    expect(wrapper.emitted('change')?.[0]).toEqual([null]);
    expect(wrapper.emitted('update:value')?.[0]).toEqual([null]);
    // 受控：显示值不变（jsdom 里 today 已知且同一年 → 短格式）
    expect(wrapper.find('.astryx-date-range-input__trigger').text()).toContain(
      'Jan 1 – Jan 31',
    );
    wrapper.unmount();
  });

  it('非受控 defaultValue：选择预设后内部值更新并 emit', async () => {
    const wrapper = mount(DateRangeInput, {
      props: {
        label: 'R',
        defaultValue: null,
        presets: [
          {
            label: 'March',
            getRange: () => ({start: '2026-03-01', end: '2026-03-31'}),
          },
        ],
      },
      attachTo: document.body,
    });
    await wrapper.find('.astryx-date-range-input__trigger').trigger('click');
    await vi.dynamicImportSettled();
    const dialog = document.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    const preset = dialog!.querySelector(
      '.astryx-date-range-input__preset-button',
    ) as HTMLButtonElement;
    preset.click();
    await nextTick();
    expect(wrapper.emitted('change')?.[0]).toEqual([
      {start: '2026-03-01', end: '2026-03-31'},
    ]);
    expect(
      wrapper.find('.astryx-date-range-input__trigger').text(),
    ).toContain('Mar 1 – Mar 31');
    // 选择后弹层关闭
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    wrapper.unmount();
  });
});

describe('DateRangeInput — 范围校验与预设', () => {
  it('超出 maxRangeSpan 的预设被禁用且点击不提交', async () => {
    const wrapper = mount(DateRangeInput, {
      props: {
        label: 'R',
        value: null,
        maxRangeSpan: 7,
        presets: [
          {
            label: 'Too long',
            getRange: () => ({start: '2026-01-01', end: '2026-01-31'}),
          },
          {
            label: 'Fits',
            getRange: () => ({start: '2026-01-01', end: '2026-01-07'}),
          },
        ],
      },
      attachTo: document.body,
    });
    await wrapper.find('.astryx-date-range-input__trigger').trigger('click');
    await vi.dynamicImportSettled();
    const buttons = [
      ...document.querySelectorAll(
        '.astryx-date-range-input__preset-button',
      ),
    ] as HTMLButtonElement[];
    expect(buttons[0]!.getAttribute('aria-disabled')).toBe('true');
    expect(buttons[1]!.getAttribute('aria-disabled')).toBeNull();
    buttons[0]!.click();
    await nextTick();
    expect(wrapper.emitted('change')).toBeUndefined();
    wrapper.unmount();
  });

  it('min/max 外的预设被禁用', async () => {
    const wrapper = mount(DateRangeInput, {
      props: {
        label: 'R',
        value: null,
        min: '2026-02-01',
        max: '2026-12-31',
        presets: [
          {
            label: 'Out',
            getRange: () => ({start: '2026-01-01', end: '2026-01-31'}),
          },
        ],
      },
      attachTo: document.body,
    });
    await wrapper.find('.astryx-date-range-input__trigger').trigger('click');
    await vi.dynamicImportSettled();
    const button = document.querySelector(
      '.astryx-date-range-input__preset-button',
    ) as HTMLButtonElement;
    expect(button.getAttribute('aria-disabled')).toBe('true');
    wrapper.unmount();
  });

  it('弹层 Escape 关闭', async () => {
    const wrapper = mount(DateRangeInput, {
      props: {label: 'R', value: RANGE, hasClear: false},
      attachTo: document.body,
    });
    await wrapper.find('.astryx-date-range-input__trigger').trigger('click');
    await vi.dynamicImportSettled();
    expect(wrapper.find('.astryx-date-range-input__trigger').attributes('aria-expanded')).toBe('true');
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog).not.toBeNull();
    dialog.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}),
    );
    await nextTick();
    expect(wrapper.find('.astryx-date-range-input__trigger').attributes('aria-expanded')).toBe('false');
    wrapper.unmount();
  });
});

describe('DateRangeInput — 日历选择', () => {
  it('两次点击日期提交区间（反向自动交换）', async () => {
    const wrapper = mount(DateRangeInput, {
      props: {
        label: 'R',
        value: {start: '2026-03-01', end: '2026-03-31'},
        numberOfMonths: 1,
        hasClear: false,
      },
      attachTo: document.body,
    });
    await wrapper.find('.astryx-date-range-input__trigger').trigger('click');
    await vi.dynamicImportSettled();
    const find = (iso: string) =>
      document.querySelector(
        `.astryx-calendar-day[data-date="${iso}"]`,
      ) as HTMLButtonElement | null;
    const end = find('2026-03-31');
    const start = find('2026-03-01');
    expect(start).toBeTruthy();
    expect(end).toBeTruthy();
    start!.click();
    await nextTick();
    end!.click();
    await nextTick();
    expect(wrapper.emitted('change')?.[0]).toEqual([
      {start: '2026-03-01', end: '2026-03-31'},
    ]);
    wrapper.unmount();
  });

  it('maxRangeSpan 在选中起点后禁用远端日期', async () => {
    const wrapper = mount(DateRangeInput, {
      props: {
        label: 'R',
        value: {start: '2026-03-01', end: '2026-03-31'},
        numberOfMonths: 1,
        maxRangeSpan: 3,
        hasClear: false,
      },
      attachTo: document.body,
    });
    await wrapper.find('.astryx-date-range-input__trigger').trigger('click');
    await vi.dynamicImportSettled();
    const find = (iso: string) =>
      document.querySelector(
        `.astryx-calendar-day[data-date="${iso}"]`,
      ) as HTMLButtonElement | null;
    find('2026-03-10')!.click();
    await nextTick();
    expect(find('2026-03-12')!.getAttribute('aria-disabled')).toBeNull();
    expect(find('2026-03-14')!.getAttribute('aria-disabled')).toBe('true');
    wrapper.unmount();
  });
});

describe('DateRangeInput — 非 Gregorian 历法显示', () => {
  it.each<[string, string]>([
    ['persian', 'Farvardin 1, 1403 AP – Farvardin 3, 1403 AP'],
    ['hebrew', '10 Adar II 5784 – 12 Adar II 5784'],
    ['islamic-umalqura', 'Ram. 10, 1445 AH – Ram. 12, 1445 AH'],
    ['japanese', 'Mar 20, 6 Reiwa – Mar 22, 6 Reiwa'],
    ['chinese', 'Mo2 11, 2024 – Mo2 13, 2024'],
  ])('calendar="%s" 的触发器文本按历法格式化', async (calendar, expected) => {
    const html = await renderSsr({
      label: 'R',
      value: {start: '2024-03-20', end: '2024-03-22'},
      calendar,
      hasClear: false,
    });
    expect(html).toContain(`aria-label="R: ${expected}"`);
  });
});

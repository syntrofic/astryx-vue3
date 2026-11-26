// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file DateTimeInput.test.ts
 * @output SSR 冒烟 + size/status/disabled/required/loading/timeOptionInterval 变体 +
 *   受控/非受控 + 键入日期/时间提交与拒绝 + 方向键步进 + 清除 + 日历/时间列表弹层
 * @position 契约 §7（SSR 冒烟 + 变体 + 关键交互 + v-model/update:value）。
 */

import {describe, expect, it} from 'vitest';
import {createSSRApp, h, nextTick} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import DateTimeInput from './DateTimeInput.vue';
import {InternationalizationProvider} from '../InternationalizationProvider';
import type {DateInputEntryError, ISODateTimeString} from './DateTimeInput.types';

const dt = (value: string): ISODateTimeString => value as ISODateTimeString;

async function renderSsr(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({render: () => h(DateTimeInput, props as never)});
  return renderToString(app);
}

describe('DateTimeInput — SSR', () => {
  it('渲染 Field 外壳 + 日期/时间两段 + 浏览器 inactive 弹层哨兵', async () => {
    const html = await renderSsr({label: 'Meeting'});
    expect(html).toContain('class="astryx-field');
    expect(html).toContain('class="astryx-date-time-input');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('aria-label="Open calendar"');
    expect(html).toMatch(/role="combobox"/);
    expect(html).toContain('placeholder="Select a date"');
    expect(html).toContain('placeholder="Select a time"');
    expect(html).toContain('aria-label="Meeting time"');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('<template>');
  });

  it('value 显示为 date_long + 12h 时间', async () => {
    const html = await renderSsr({
      label: 'Meeting',
      value: dt('2026-01-15T14:30'),
    });
    expect(html).toContain('value="January 15, 2026"');
    expect(html).toContain('value="2:30 PM"');
  });

  it('hasSeconds / hourFormat / timeLabel', async () => {
    const seconds = await renderSsr({
      label: 'Meeting',
      value: dt('2026-01-15T14:30:15'),
      hasSeconds: true,
    });
    expect(seconds).toContain('value="2:30:15 PM"');
    const hour24 = await renderSsr({
      label: 'Meeting',
      value: dt('2026-01-15T14:30'),
      hourFormat: '24h',
    });
    expect(hour24).toContain('value="14:30"');
    const custom = await renderSsr({
      label: 'Meeting',
      value: dt('2026-01-15T14:30'),
      timeLabel: 'When',
    });
    expect(custom).toContain('aria-label="When"');
  });

  it('size 反射 data-size 到行与两段', async () => {
    const html = await renderSsr({label: 'Meeting', size: 'lg'});
    expect(html).toContain('data-size="lg"');
  });

  it('required：两个 input 都带 aria-required，Field 显示标记', async () => {
    const html = await renderSsr({label: 'Meeting', isRequired: true});
    expect(html).toContain('Required');
    const count = (html.match(/aria-required="true"/g) ?? []).length;
    expect(count).toBe(2);
  });

  it('disabled：data-disabled + aria-disabled + readonly', async () => {
    const html = await renderSsr({
      label: 'Meeting',
      value: dt('2026-01-15T14:30'),
      isDisabled: true,
    });
    expect(html).toContain('data-disabled="disabled"');
    expect(html).toContain('aria-disabled="true"');
    expect((html.match(/readonly/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });

  it('status：data-status 反射到行与两段，消息走 detached FieldStatus', async () => {
    const html = await renderSsr({
      label: 'Meeting',
      value: dt('2026-01-15T14:30'),
      status: {type: 'warning', message: 'Careful'},
    });
    expect(html).toContain('data-status="warning"');
    expect(html).toMatch(/aria-describedby="[^"]+"/);
    expect(html).toContain('data-variant="detached"');
    expect(html).toContain('Careful');
  });

  it('loading：spinner 在日期段内 + 两个 input aria-busy', async () => {
    const html = await renderSsr({
      label: 'Meeting',
      value: dt('2026-01-15T14:30'),
      isLoading: true,
    });
    expect(html).toContain('astryx-spinner');
    expect((html.match(/aria-busy="true"/g) ?? []).length).toBe(2);
  });

  it('timeOptionInterval：时间字段变为 combobox 且出现第二个弹层哨兵', async () => {
    const html = await renderSsr({
      label: 'Meeting',
      value: dt('2026-01-15T14:30'),
      timeOptionInterval: 15,
    });
    expect(html).toMatch(/role="combobox"/);
    expect(html).toContain('aria-autocomplete="list"');
    expect((html.match(/<template>/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });

  it('hasClear 有值时渲染清除按钮', async () => {
    const html = await renderSsr({
      label: 'Meeting',
      value: dt('2026-01-15T14:30'),
      hasClear: true,
    });
    expect(html).toContain('astryx-input-clear-button');
    expect(html).toContain('aria-label="Clear Meeting"');
  });
});

describe('DateTimeInput — 受控 / 非受控', () => {
  it('受控：清除触发 change/update:value，但显示值不变', async () => {
    const wrapper = mount(DateTimeInput, {
      props: {
        label: 'Meeting',
        value: dt('2026-01-15T14:30'),
        hasClear: true,
      },
      attachTo: document.body,
    });
    await wrapper.find('.astryx-input-clear-button').trigger('click');
    expect(wrapper.emitted('change')?.[0]).toEqual([undefined]);
    expect(wrapper.emitted('update:value')?.[0]).toEqual([undefined]);
    const dateInput = wrapper.find('input[role="combobox"]');
    expect((dateInput.element as HTMLInputElement).value).toBe(
      'January 15, 2026',
    );
    wrapper.unmount();
  });

  it('非受控 defaultValue：键入日期后内部值更新', async () => {
    const wrapper = mount(DateTimeInput, {
      props: {
        label: 'Meeting',
        defaultValue: dt('2026-01-15T14:30'),
        hourFormat: '24h',
      },
      attachTo: document.body,
    });
    const dateInput = wrapper.find('input[role="combobox"]');
    await dateInput.setValue('2026-03-01');
    await dateInput.trigger('keydown', {key: 'Enter'});
    const emitted = wrapper.emitted('change')?.[0]?.[0] as string;
    expect(emitted.startsWith('2026-03-01T')).toBe(true);
    expect(wrapper.emitted('update:value')).toBeTruthy();
    wrapper.unmount();
  });
});

describe('DateTimeInput — 键入 / 键盘', () => {
  it('键入时间在完整时提交并保留日期', async () => {
    const wrapper = mount(DateTimeInput, {
      props: {label: 'Meeting', value: dt('2026-01-15T14:30'), hourFormat: '24h'},
      attachTo: document.body,
    });
    const timeInput = wrapper.findAll('input')[1]!;
    await timeInput.setValue('15:45');
    expect(wrapper.emitted('change')?.[0]).toEqual(['2026-01-15T15:45']);
    wrapper.unmount();
  });

  it('不可读日期在 Enter 后保持文本并显示 Invalid date', async () => {
    const entryErrors: Array<DateInputEntryError | null> = [];
    const wrapper = mount(DateTimeInput, {
      props: {
        label: 'Meeting',
        value: dt('2026-01-15T14:30'),
        onEntryErrorChange: (error: DateInputEntryError | null) => {
          entryErrors.push(error);
        },
      },
      attachTo: document.body,
    });
    const dateInput = wrapper.find('input[role="combobox"]');
    await dateInput.setValue('not a date');
    await dateInput.trigger('keydown', {key: 'Enter'});
    expect(dateInput.attributes('aria-invalid')).toBe('true');
    expect(wrapper.text()).toContain('Invalid date');
    expect(entryErrors).toEqual([{kind: 'unreadable', text: 'not a date'}]);
    expect(wrapper.emitted('entryErrorChange')?.[0]).toEqual([
      {kind: 'unreadable', text: 'not a date'},
    ]);
    wrapper.unmount();
  });

  it('时间字段 ArrowUp/ArrowDown 按 timeIncrement 步进', async () => {
    const wrapper = mount(DateTimeInput, {
      props: {
        label: 'Meeting',
        value: dt('2026-01-15T14:30'),
        hourFormat: '24h',
        timeIncrement: 15,
      },
      attachTo: document.body,
    });
    const timeInput = wrapper.findAll('input')[1]!;
    await timeInput.trigger('keydown', {key: 'ArrowUp'});
    expect(wrapper.emitted('change')?.[0]).toEqual(['2026-01-15T14:45']);
    await timeInput.trigger('keydown', {key: 'ArrowDown'});
    expect(wrapper.emitted('change')?.[1]).toEqual(['2026-01-15T14:15']);
    wrapper.unmount();
  });

  it('min/max 约束时间步进', async () => {
    const wrapper = mount(DateTimeInput, {
      props: {
        label: 'Meeting',
        value: dt('2026-01-15T17:00'),
        min: dt('2026-01-15T09:00'),
        max: dt('2026-01-15T17:00'),
        hourFormat: '24h',
      },
      attachTo: document.body,
    });
    const timeInput = wrapper.findAll('input')[1]!;
    await timeInput.trigger('keydown', {key: 'ArrowUp'});
    expect(wrapper.emitted('change')).toBeUndefined();
    wrapper.unmount();
  });
});

describe('DateTimeInput — 弹层', () => {
  it('日历打开后点击日期提交组合值', async () => {
    const wrapper = mount(DateTimeInput, {
      props: {
        label: 'Meeting',
        value: dt('2026-01-15T14:30'),
        hourFormat: '24h',
      },
      attachTo: document.body,
    });
    await wrapper.find('button[aria-label="Open calendar"]').trigger('click');
    await nextTick();
    const dialog = document.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    const day = dialog!.querySelector(
      '.astryx-calendar-day[data-date="2026-01-20"]',
    ) as HTMLButtonElement;
    expect(day).toBeTruthy();
    day.click();
    await nextTick();
    expect(wrapper.emitted('change')?.[0]).toEqual(['2026-01-20T14:30']);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    wrapper.unmount();
  });

  it('Escape 关闭日历', async () => {
    const wrapper = mount(DateTimeInput, {
      props: {label: 'Meeting', value: dt('2026-01-15T14:30')},
      attachTo: document.body,
    });
    await wrapper.find('button[aria-label="Open calendar"]').trigger('click');
    await nextTick();
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement;
    dialog.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}),
    );
    await nextTick();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    wrapper.unmount();
  });

  it('timeOptionInterval：点击时间字段打开列表并选择选项提交', async () => {
    const wrapper = mount(DateTimeInput, {
      props: {
        label: 'Meeting',
        value: dt('2026-01-15T14:30'),
        hourFormat: '24h',
        timeOptionInterval: 15,
      },
      attachTo: document.body,
    });
    const timeInput = wrapper.findAll('input')[1]!;
    await timeInput.trigger('click');
    await nextTick();
    const listbox = document.querySelector('[role="listbox"]');
    expect(listbox).not.toBeNull();
    const option = listbox!.querySelector(
      '[aria-selected="false"]',
    ) as HTMLElement;
    expect(option).toBeTruthy();
    option.click();
    await nextTick();
    expect(wrapper.emitted('change')).toBeTruthy();
    wrapper.unmount();
  });
});

describe('DateTimeInput — 表面切换（native / bottom-sheet）', () => {
  it('presentation="native" → 两个原生控件（date + time），无 typed combobox', async () => {
    const html = await renderSsr({
      label: 'Meeting',
      value: dt('2026-01-15T14:30'),
      presentation: 'native',
    });
    expect(html).toMatch(/<input[^>]*type="date"/);
    expect(html).toMatch(/<input[^>]*type="time"/);
    expect(html).not.toMatch(/role="combobox"/);
    // overlay：日期 date_long、时间 12h
    expect(html).toContain('January 15, 2026');
    expect(html).toContain('2:30 PM');
    // 原生表面不渲染日历/时间列表弹层
    expect(html).not.toContain('role="dialog"');
  });

  it('nativePicker="always" → 同一 native 表面', async () => {
    const html = await renderSsr({
      label: 'Meeting',
      value: dt('2026-01-15T14:30'),
      nativePicker: 'always',
    });
    expect(html).toMatch(/<input[^>]*type="date"/);
    expect(html).toMatch(/<input[^>]*type="time"/);
  });

  it('native 空值 → 两个 placeholder overlay', async () => {
    const html = await renderSsr({label: 'Meeting', presentation: 'native'});
    expect(html).toContain('Select a date');
    expect(html).toContain('Select a time');
  });

  it('presentation="bottom-sheet" 关闭态：两个只读 combobox + BottomSheet dialog', async () => {
    const html = await renderSsr({
      label: 'Meeting',
      value: dt('2026-01-15T14:30'),
      presentation: 'bottom-sheet',
    });
    expect(html.match(/role="combobox"/g)?.length).toBe(2);
    expect(html).toContain('inputmode="none"');
    expect(html).toContain('<dialog');
    expect(html).toContain('value="January 15, 2026"');
    expect(html).toContain('value="2:30 PM"');
  });

  it('native 日期段提交：保留已选时间并合并为 ISO 值', async () => {
    const wrapper = mount(DateTimeInput, {
      props: {
        label: 'Meeting',
        value: dt('2026-01-15T14:30'),
        presentation: 'native',
      } as never,
      attachTo: document.body,
    });
    const dateInput = wrapper.element.querySelector(
      'input[type="date"]',
    ) as HTMLInputElement;
    dateInput.value = '2026-01-20';
    dateInput.dispatchEvent(new Event('change', {bubbles: true}));
    await nextTick();
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual([
      '2026-01-20T14:30',
    ]);
    wrapper.unmount();
  });

  it('native 时间段提交：保留已选日期并合并为 ISO 值', async () => {
    const wrapper = mount(DateTimeInput, {
      props: {
        label: 'Meeting',
        value: dt('2026-01-15T14:30'),
        presentation: 'native',
      } as never,
      attachTo: document.body,
    });
    const timeInput = wrapper.element.querySelector(
      'input[type="time"]',
    ) as HTMLInputElement;
    timeInput.value = '09:05';
    timeInput.dispatchEvent(new Event('change', {bubbles: true}));
    await nextTick();
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual([
      '2026-01-15T09:05',
    ]);
    wrapper.unmount();
  });

  it('native 时间超范围被拒绝：不提交值 + 拒绝态', async () => {
    const wrapper = mount(DateTimeInput, {
      props: {
        label: 'Meeting',
        value: dt('2026-01-15T09:00'),
        min: dt('2026-01-15T08:00'),
        max: dt('2026-01-15T10:00'),
        presentation: 'native',
      } as never,
      attachTo: document.body,
    });
    const timeInput = wrapper.element.querySelector(
      'input[type="time"]',
    ) as HTMLInputElement;
    timeInput.value = '11:30';
    timeInput.dispatchEvent(new Event('change', {bubbles: true}));
    await nextTick();
    expect(wrapper.emitted('update:value')).toBeUndefined();
    wrapper.unmount();
  });

  it('bottom-sheet 关闭态输入只读、不接受键入', async () => {
    const wrapper = mount(DateTimeInput, {
      props: {
        label: 'Meeting',
        value: dt('2026-01-15T14:30'),
        presentation: 'bottom-sheet',
      } as never,
      attachTo: document.body,
    });
    const inputs = wrapper.element.querySelectorAll(
      '.astryx-date-time-input__touch-input',
    ) as NodeListOf<HTMLInputElement>;
    expect(inputs.length).toBe(2);
    inputs.forEach((input: HTMLInputElement) => {
      expect(input.readOnly).toBe(true);
    });
    wrapper.unmount();
  });
});

describe('DateTimeInput — sheet 表面交互（最小可用）', () => {
  it('点击日期段打开 BottomSheet，Date/Time 面板切换 + 时间选择提交', async () => {
    const wrapper = mount(DateTimeInput, {
      props: {
        label: 'Meeting',
        value: dt('2026-01-15T14:30'),
        presentation: 'bottom-sheet',
      } as never,
      attachTo: document.body,
    });
    const dateInput = wrapper.element.querySelector(
      '.astryx-date-time-input__touch-input',
    ) as HTMLInputElement;
    dateInput.dispatchEvent(new Event('click', {bubbles: true}));
    await nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    await nextTick();
    expect(
      wrapper.element.querySelector('.astryx-date-time-input__touch-surface'),
    ).not.toBeNull();
    // 切到 Time 面板
    const radios = wrapper.element.querySelectorAll('[role="radio"]');
    expect(radios.length).toBe(2);
    (radios[1] as HTMLElement).click();
    await nextTick();
    const timePanel = wrapper.element.querySelector(
      '[data-panel="time"]',
    ) as HTMLElement;
    expect(timePanel.getAttribute('aria-hidden')).toBeNull();
    // 官方滚轮不是 select：useWheelListbox 的 row 是 role="option"，点击 row 提交。
    // 12h 轮盘 hour=11 保留当前 PM → 23:30（官方 composeWheelTime 同语义）。
    const hourOption = Array.from(
      timePanel.querySelectorAll('[role="listbox"][aria-label="Hour"] [role="option"]'),
    ).find(option => option.textContent?.trim() === '11') as HTMLElement | undefined;
    expect(hourOption).toBeDefined();
    hourOption!.click();
    await nextTick();
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual([
      '2026-01-15T23:30',
    ]);
    wrapper.unmount();
  });
});

describe('DateTimeInput — 非 Gregorian 历法显示', () => {
  it.each<[string, string]>([
    ['persian', 'Farvardin 1, 1403 AP'],
    ['hebrew', '10 Adar II 5784 AM'],
    ['islamic-umalqura', 'Ramadan 10, 1445 AH'],
    ['japanese', 'March 20, 6 Reiwa'],
    ['chinese', 'Second Month 11, 2024(jia-chen)'],
  ])('calendar="%s" 的日期段文本按历法格式化', async (calendar, expected) => {
    const html = await renderSsr({
      label: 'D',
      defaultValue: '2024-03-20T12:00',
      calendar,
    });
    const input = /<input[^>]*class="astryx-date-time-input__input[^"]*"[^>]*>/.exec(
      html,
    );
    expect(input?.[0]).toContain(`value="${expected}"`);
  });

  it('calendar="persian"：键入 "1/1/1403" 提交为 2024-03-20 并保留时间', async () => {
    const wrapper = mount(DateTimeInput, {
      props: {
        label: 'D',
        calendar: 'persian',
        // 官方 useTypedDate 的 report() 会抑制已等于当前值的日期；用前一天
        // 才能验证 Persian 键入提交并保留时间。
        defaultValue: '2024-03-19T12:00',
      } as never,
      attachTo: document.body,
    });
    const dateInput = wrapper.find('input[role="combobox"]');
    await dateInput.setValue('1/1/1403');
    await dateInput.trigger('keydown', {key: 'Enter'});
    const emitted = wrapper.emitted('update:value') ?? [];
    expect(emitted.at(-1)).toEqual(['2024-03-20T12:00']);
    wrapper.unmount();
  });

  it('calendar="persian"：不存在的 12/30/1402 被拒绝（aria-invalid + 播报）', async () => {
    const wrapper = mount(DateTimeInput, {
      props: {
        label: 'D',
        calendar: 'persian',
        defaultValue: '2024-03-20T12:00',
      } as never,
      attachTo: document.body,
    });
    const dateInput = wrapper.find('input[role="combobox"]');
    await dateInput.setValue('12/30/1402');
    await dateInput.trigger('keydown', {key: 'Enter'});
    expect((wrapper.emitted('update:value') ?? []).length).toBe(0);
    expect(dateInput.attributes('aria-invalid')).toBe('true');
    wrapper.unmount();
  });
});


describe('DateTimeInput — Provider calendar', () => {
  it('无自身 calendar prop 时按 Provider calendar 显示日期段', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(
            InternationalizationProvider,
            {locale: 'en', calendar: 'persian'},
            {
              default: () =>
                h(DateTimeInput, {
                  label: 'D',
                  defaultValue: '2024-03-20T12:00',
                } as never),
            },
          ),
      }),
    );
    expect(html).toContain('value="Farvardin 1, 1403 AP"');
  });
});

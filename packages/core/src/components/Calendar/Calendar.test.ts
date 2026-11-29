// Copyright (c) Meta Platforms, Inc. and affiliates.

/** @file Calendar.test.ts — SSR 结构 + 受控/非受控 + 键盘导航 + 范围选择 + 焦点保持。 */

import {afterEach, describe, expect, it, vi} from 'vitest';
import {mount, type VueWrapper} from '@vue/test-utils';
import {createSSRApp, h, nextTick} from 'vue';
import {renderToString} from '@vue/server-renderer';
import Calendar from './Calendar.vue';
import {InternationalizationProvider} from '../InternationalizationProvider';
import {getInitialFocusDate} from './Calendar.getInitialFocusDate';
import {computeDayCellState} from './Calendar.dayCellUtils';
import {
  plainDateAddDays,
  plainDateFromISO,
  plainDateToISO,
  plainDateGetWeekNumber,
} from './Calendar.utils';
import type {PlainDate} from './Calendar.types';
import {
  calendarAddMonths,
  calendarMonthOf,
  isGregorianAligned,
} from '../../i18n/calendarSystem';
import type {CalendarSystem} from '../../i18n/calendarTypes';
import {CALENDAR_SYSTEMS} from '../../i18n/calendarTypes';

async function ssr(props: Record<string, unknown>) {
  return renderToString(createSSRApp({render: () => h(Calendar, props as never)}));
}

const wrappers: VueWrapper[] = [];

function mountCalendar(props: Record<string, unknown> = {}) {
  const wrapper = mount(Calendar, {
    props: props as never,
    attachTo: document.body,
  });
  wrappers.push(wrapper as VueWrapper);
  return wrapper;
}

function dateButton(wrapper: VueWrapper, iso: string) {
  const el = wrapper.find(`button[data-date="${iso}"]`);
  expect(el.exists(), `button[data-date="${iso}"]`).toBe(true);
  return el;
}

function activeDate(): string | null {
  return document.activeElement?.getAttribute('data-date') ?? null;
}

/** jsdom 里 trigger('focus') 不会设置 document.activeElement，必须真的 focus()。 */
async function focusDay(wrapper: VueWrapper, iso: string) {
  const el = dateButton(wrapper, iso).element as HTMLElement;
  el.focus();
  await nextTick();
  await nextTick();
}

async function press(target: Element | VueWrapper, key: string, extra: KeyboardEventInit = {}) {
  const el = target instanceof Element ? target : (target.element as Element);
  el.dispatchEvent(
    new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true, ...extra}),
  );
  await nextTick();
  await nextTick();
}

afterEach(() => {
  while (wrappers.length > 0) wrappers.pop()!.unmount();
  document.body.innerHTML = '';
  vi.useRealTimers();
});

// ─────────────────────────────────────────────────────────────
describe('Calendar SSR', () => {
  it('渲染 root.astryx-calendar + data-mode + role=grid 结构', async () => {
    const html = await ssr({focusDate: '2026-03-15'});
    expect(html).toContain('class="astryx-calendar"');
    expect(html).toContain('data-mode="single"');
    expect(html).toContain('role="grid"');
    expect(html).toContain('aria-label="March 2026"');
    expect(html).not.toContain('aria-multiselectable');
    expect(html).toContain('aria-label="Previous month"');
    expect(html).toContain('aria-label="Next month"');
    // 7 个 columnheader + 42 个 gridcell
    expect((html.match(/role="columnheader"/g) ?? []).length).toBe(7);
    expect((html.match(/role="gridcell"/g) ?? []).length).toBe(42);
    expect((html.match(/role="row"/g) ?? []).length).toBe(7);
    expect((html.match(/data-date=/g) ?? []).length).toBe(42);
  });

  it('月份未知（SSR 无 today/value/focusDate）→ 网格 hidden + inert + 空标签', async () => {
    const html = await ssr({});
    expect(html).toContain('aria-hidden="true"');
    expect(html).toMatch(/inert(="")?/);
    expect(html).not.toContain('March');
    // stand-in 月份网格照常渲染（1970-01）
    expect(html).toContain('aria-label="January 1970"');
  });

  it('range 模式 → aria-multiselectable，选中单元格 aria-selected', async () => {
    const html = await ssr({
      mode: 'range',
      value: {start: '2026-03-10', end: '2026-03-15'},
    });
    expect(html).toContain('aria-multiselectable="true"');
    expect((html.match(/aria-selected="true"/g) ?? []).length).toBe(6);
    expect(html).toContain('astryx-calendar-range');
    expect(html).toContain('data-start="start"');
    expect(html).toContain('data-end="end"');
    expect(html).toContain('range start');
    expect(html).toContain('range end');
    expect(html).toContain('in range');
  });

  it('single 选中 → aria-selected + data-selected + aria-label 后缀', async () => {
    const html = await ssr({value: '2026-03-15'});
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('data-selected="selected"');
    expect(html).toContain('Sunday, March 15, 2026, selected');
  });

  it('hasWeekNumbers → 周数列头 + rowheader', async () => {
    const html = await ssr({focusDate: '2026-03-10', hasWeekNumbers: true});
    expect((html.match(/role="columnheader"/g) ?? []).length).toBe(8);
    expect((html.match(/role="rowheader"/g) ?? []).length).toBe(6);
    expect(html).toContain('>week<');
  });

  it('numberOfMonths → 渲染两个网格（clamp 到 2）', async () => {
    const two = await ssr({focusDate: '2026-03-10', numberOfMonths: 2});
    expect((two.match(/role="grid"/g) ?? []).length).toBe(2);
    expect(two).toContain('March 2026 – April 2026');
    // 官方 numberOfMonths 只接受 1|2，其它值 clamp 到 1（不是 2）
    const clamped = await ssr({focusDate: '2026-03-10', numberOfMonths: 5});
    expect((clamped.match(/role="grid"/g) ?? []).length).toBe(1);
  });

  it('min/max → 越界日 aria-disabled，月份边界禁用导航按钮', async () => {
    const html = await ssr({
      focusDate: '2026-03-10',
      min: '2026-03-05',
      max: '2026-03-25',
    });
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('data-disabled="disabled"');
  });

  it('日格组合共享 interaction overlay：可用日 backgroundImage，禁用日只保留 pressedAlpha', async () => {
    const html = await ssr({focusDate: '2026-03-10', min: '2026-03-05', max: '2026-03-25'});
    const classOf = (date: string) =>
      new RegExp(`<button[^>]*data-date="2026-03-${date}"[^>]*>`).exec(html)?.[0].match(/class="([^"]*)"/)?.[1] ?? '';
    expect(classOf('10')).toContain('astryx-interaction-overlay--background-image');
    expect(classOf('10')).not.toContain('astryx-interaction-overlay--pressed-alpha');
    expect(classOf('02')).toContain('astryx-calendar__day--disabled');
    expect(classOf('02')).toContain('astryx-interaction-overlay--pressed-alpha');
    expect(classOf('02')).not.toContain('astryx-interaction-overlay--background-image');
  });

  it('weekStartsOn=mon → 表头从 Mon 开始', async () => {
    const html = await ssr({focusDate: '2026-03-10', weekStartsOn: 'mon'});
    const headers = Array.from(html.matchAll(/role="columnheader"[^>]*>([^<]+)</g)).map(
      m => m[1],
    );
    expect(headers).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  });

  it('buddhist 历法（Gregorian-aligned）→ 月份标签用 BE 年份', async () => {
    const html = await ssr({focusDate: '2026-03-10', calendar: 'buddhist'});
    expect(html).toContain('2569');
  });
});

// ─────────────────────────────────────────────────────────────
describe('Calendar 受控 / 非受控', () => {
  it('非受控 defaultValue：点击后内部选中并发 change/update:value', async () => {
    const changes: unknown[] = [];
    const updates: unknown[] = [];
    const wrapper = mountCalendar({
      defaultValue: '2026-03-10',
      onChange: (value: unknown) => changes.push(value),
      'onUpdate:value': (value: unknown) => updates.push(value),
    });
    await nextTick();

    expect(wrapper.find('button[data-date="2026-03-10"]').attributes('data-selected')).toBe(
      'selected',
    );

    await dateButton(wrapper, '2026-03-12').trigger('click');
    expect(changes).toEqual(['2026-03-12']);
    expect(updates).toEqual(['2026-03-12']);
    expect(
      wrapper.find('button[data-date="2026-03-12"]').attributes('data-selected'),
    ).toBe('selected');
  });

  it('受控 value：点击只回调，父级不改值则选中不变；改值后跟随', async () => {
    const changes: unknown[] = [];
    const wrapper = mountCalendar({
      value: '2026-03-10',
      onChange: (value: unknown) => changes.push(value),
    });
    await nextTick();

    await dateButton(wrapper, '2026-03-12').trigger('click');
    expect(changes).toEqual(['2026-03-12']);
    expect(wrapper.find('button[data-date="2026-03-10"]').attributes('data-selected')).toBe(
      'selected',
    );
    expect(
      wrapper.find('button[data-date="2026-03-12"]').attributes('data-selected'),
    ).toBeUndefined();

    await wrapper.setProps({value: '2026-03-12'});
    expect(
      wrapper.find('button[data-date="2026-03-12"]').attributes('data-selected'),
    ).toBe('selected');
  });

  it('受控 value=null → 无选中，仍显示 focusDate 月份', async () => {
    const wrapper = mountCalendar({value: null, focusDate: '2026-03-10'});
    await nextTick();
    expect(wrapper.findAll('[aria-selected="true"]').length).toBe(0);
    expect(wrapper.find('[role="grid"]').attributes('aria-label')).toBe('March 2026');
  });

  it('受控 focusDate + onFocusDateChange：点 next 只回调不切月', async () => {
    const focusChanges: unknown[] = [];
    const wrapper = mountCalendar({
      focusDate: '2026-03-10',
      onFocusDateChange: (iso: unknown) => focusChanges.push(iso),
    });
    await nextTick();
    const next = wrapper
      .findAll('button')
      .find(btn => btn.attributes('aria-label') === 'Next month')!;
    await next.trigger('click');
    expect(focusChanges).toEqual(['2026-04-01']);
    expect(wrapper.find('[role="grid"]').attributes('aria-label')).toBe('March 2026');

    await wrapper.setProps({focusDate: '2026-04-01'});
    expect(wrapper.find('[role="grid"]').attributes('aria-label')).toBe('April 2026');
  });

  it('非受控 focusDate（无回调）→ 点 next 内部切月并 emit update:focusDate', async () => {
    const wrapper = mountCalendar({focusDate: '2026-03-10'});
    await nextTick();
    const next = wrapper
      .findAll('button')
      .find(btn => btn.attributes('aria-label') === 'Next month')!;
    await next.trigger('click');
    expect(wrapper.emitted('update:focusDate')).toEqual([['2026-04-01']]);
    expect(wrapper.find('[role="grid"]').attributes('aria-label')).toBe('April 2026');
  });

  it('范围模式：两次点击提交范围（start<=end，反向点击也归一）', async () => {
    const changes: unknown[] = [];
    const wrapper = mountCalendar({
      mode: 'range',
      focusDate: '2026-03-10',
      onChange: (value: unknown) => changes.push(value),
    });
    await nextTick();

    await dateButton(wrapper, '2026-03-15').trigger('click');
    // 第一次点击只开始选择，不回调
    expect(changes).toEqual([]);
    expect(
      wrapper.find('button[data-date="2026-03-15"]').attributes('aria-label'),
    ).toContain('range start');

    // 反向点击（较早日期）→ 归一为 {start: 3/12, end: 3/15}
    await dateButton(wrapper, '2026-03-12').trigger('click');
    expect(changes).toEqual([{start: '2026-03-12', end: '2026-03-15'}]);
  });

  it('范围模式：Escape 取消进行中的选择', async () => {
    const changes: unknown[] = [];
    const wrapper = mountCalendar({
      mode: 'range',
      focusDate: '2026-03-10',
      onChange: (value: unknown) => changes.push(value),
    });
    await nextTick();
    await dateButton(wrapper, '2026-03-15').trigger('click');
    await press(wrapper.element as Element, 'Escape');
    // 取消后再点一天 → 应重新开始（不提交范围）
    await dateButton(wrapper, '2026-03-20').trigger('click');
    expect(changes).toEqual([]);
  });

  it('navigateTo 句柄：切到目标日期所在月份', async () => {
    const wrapper = mountCalendar({focusDate: '2026-03-10'});
    await nextTick();
    (wrapper.vm as unknown as {navigateTo: (iso: string) => void}).navigateTo(
      '2026-07-04',
    );
    await nextTick();
    expect(wrapper.find('[role="grid"]').attributes('aria-label')).toBe('July 2026');
  });
});

// ─────────────────────────────────────────────────────────────
describe('Calendar 键盘导航', () => {
  it('方向键：ArrowRight/ArrowLeft/ArrowDown/ArrowUp 在 7 列几何上移动焦点', async () => {
    const wrapper = mountCalendar({focusDate: '2026-03-10'});
    await nextTick();
    const grid = wrapper.find('[role="grid"]');
    await focusDay(wrapper, '2026-03-10');
    expect(activeDate()).toBe('2026-03-10');

    await press(grid.element, 'ArrowRight');
    expect(activeDate()).toBe('2026-03-11');

    await press(grid.element, 'ArrowLeft');
    expect(activeDate()).toBe('2026-03-10');

    await press(grid.element, 'ArrowDown');
    expect(activeDate()).toBe('2026-03-17');

    await press(grid.element, 'ArrowUp');
    expect(activeDate()).toBe('2026-03-10');
  });

  it('Home/End：行内首末可聚焦日；Ctrl+Home/Ctrl+End：网格首末', async () => {
    const wrapper = mountCalendar({focusDate: '2026-03-10'});
    await nextTick();
    const grid = wrapper.find('[role="grid"]');
    await focusDay(wrapper, '2026-03-10');

    await press(grid.element, 'Home');
    expect(activeDate()).toBe('2026-03-08');
    await press(grid.element, 'End');
    expect(activeDate()).toBe('2026-03-14');
    await press(grid.element, 'Home', {ctrlKey: true});
    expect(activeDate()).toBe('2026-03-01');
    await press(grid.element, 'End', {ctrlKey: true});
    expect(activeDate()).toBe('2026-03-31');
  });

  it('跨月方向键：ArrowLeft 从 3/1 到 2/28 并保持焦点（pendingFocus）', async () => {
    const wrapper = mountCalendar({focusDate: '2026-03-10'});
    await nextTick();
    const grid = wrapper.find('[role="grid"]');
    await focusDay(wrapper, '2026-03-01');

    await press(grid.element, 'ArrowLeft');
    expect(wrapper.find('[role="grid"]').attributes('aria-label')).toBe('February 2026');
    expect(activeDate()).toBe('2026-02-28');
  });

  it('PageDown/PageUp 按月导航并保持同一天焦点（Shift 按年）', async () => {
    const wrapper = mountCalendar({focusDate: '2026-03-10'});
    await nextTick();
    let grid = wrapper.find('[role="grid"]');
    await focusDay(wrapper, '2026-03-10');

    await press(grid.element, 'PageDown');
    expect(wrapper.find('[role="grid"]').attributes('aria-label')).toBe('April 2026');
    expect(activeDate()).toBe('2026-04-10');

    // Shift+PageUp 从 2026-04-10 按「年」回退 → 2025-04-10（保持日）
    grid = wrapper.find('[role="grid"]');
    await press(grid.element, 'PageUp', {shiftKey: true});
    expect(wrapper.find('[role="grid"]').attributes('aria-label')).toBe('April 2025');
    expect(activeDate()).toBe('2025-04-10');
  });

  it('禁用日不可聚焦：方向键跳过 aria-disabled 的日', async () => {
    const wrapper = mountCalendar({
      focusDate: '2026-03-10',
      dateConstraints: [(date: Date) => date.getDate() !== 11],
    });
    await nextTick();
    const grid = wrapper.find('[role="grid"]');
    await focusDay(wrapper, '2026-03-10');

    await press(grid.element, 'ArrowRight');
    expect(activeDate()).toBe('2026-03-12');
  });

  it('月份边界 + min：方向键越界且不在范围时不动', async () => {
    const wrapper = mountCalendar({focusDate: '2026-03-01', min: '2026-03-01'});
    await nextTick();
    const grid = wrapper.find('[role="grid"]');
    await focusDay(wrapper, '2026-03-01');
    await press(grid.element, 'ArrowUp');
    expect(wrapper.find('[role="grid"]').attributes('aria-label')).toBe('March 2026');
    expect(activeDate()).toBe('2026-03-01');
  });
});

// ─────────────────────────────────────────────────────────────
describe('Calendar 今日标记 / 日期约束', () => {
  it('客户端已知 today → aria-current=date + data-today', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 2, 10, 12, 0, 0));
    const wrapper = mountCalendar({focusDate: '2026-03-10'});
    await nextTick();
    await nextTick();
    const today = wrapper.find('button[data-date="2026-03-10"]');
    expect(today.attributes('aria-current')).toBe('date');
    expect(today.attributes('data-today')).toBe('today');
    expect(today.attributes('data-marker')).toBe('today-only');
  });

  it('dateConstraints 返回 false 的日期 aria-disabled', async () => {
    const wrapper = mountCalendar({
      focusDate: '2026-03-10',
      dateConstraints: [(date: Date) => date.getDay() !== 0],
    });
    await nextTick();
    expect(
      wrapper.find('button[data-date="2026-03-15"]').attributes('aria-disabled'),
    ).toBe('true');
    expect(
      wrapper.find('button[data-date="2026-03-16"]').attributes('aria-disabled'),
    ).toBeUndefined();
  });
});

// ─────────────────────────────────────────────────────────────
describe('Calendar 纯函数', () => {
  it('getInitialFocusDate：focusDate 优先 > value > today 钳制', () => {
    expect(
      plainDateToISO(
        getInitialFocusDate({
          focusDate: '2026-03-15',
          value: '2026-06-01',
          numberOfMonths: 1,
          today: plainDateFromISO('2026-07-01') as PlainDate,
        })!,
      ),
    ).toBe('2026-03-15');
    expect(
      plainDateToISO(
        getInitialFocusDate({
          value: '2026-06-01',
          numberOfMonths: 1,
          today: null,
        })!,
      ),
    ).toBe('2026-06-01');
    expect(
      getInitialFocusDate({numberOfMonths: 1, today: null}),
    ).toBeNull();
    expect(
      plainDateToISO(
        getInitialFocusDate({
          min: '2026-05-01',
          numberOfMonths: 1,
          today: plainDateFromISO('2026-01-01') as PlainDate,
        })!,
      ),
    ).toBe('2026-05-01');
  });

  it('computeDayCellState：outside 日不参与选中/范围', () => {
    const state = computeDayCellState({
      date: plainDateFromISO('2026-02-28') as PlainDate,
      dayIndex: 0,
      mode: 'range',
      selectedDate: null,
      rangeStart: plainDateFromISO('2026-02-25') as PlainDate,
      rangeEnd: plainDateFromISO('2026-03-05') as PlainDate,
      previewStart: null,
      previewEnd: null,
      today: null,
      isDisabled: false,
      isOutside: true,
    });
    expect(state.isInRange).toBe(false);
    expect(state.effectivelyDisabled).toBe(true);
  });

  it('ISO 周数', () => {
    expect(plainDateGetWeekNumber(plainDateFromISO('2026-03-10') as PlainDate)).toBe(11);
  });
});

// ---------------------------------------------------------------------------
// 非 Gregorian 历法（i18n/calendarSystem 的原生实现，不依赖 Temporal）
// ---------------------------------------------------------------------------

/** Intl 写出的月份标签，作为官方 ICU 行为的独立对照。 */
function intlMonthLabel(calendar: CalendarSystem, date: PlainDate): string {
  const labelCalendar = calendar === 'iso8601' ? 'gregory' : calendar;
  const js = new Date(0);
  js.setUTCFullYear(date.year, date.month - 1, date.day);
  js.setUTCHours(0, 0, 0, 0);
  return new Intl.DateTimeFormat('en', {
    calendar: labelCalendar,
    timeZone: 'UTC',
    year: 'numeric',
    month: 'long',
  }).format(js);
}

function htmlText(html: string, className: string): string | null {
  const match = new RegExp(`class="${className}"[^>]*>([^<]*)<`).exec(html);
  return match == null ? null : match[1]!.trim();
}

function gridDates(html: string): string[] {
  return [...html.matchAll(/data-date="(\d{4}-\d{2}-\d{2})"/g)].map(
    match => match[1]!,
  );
}

function outsideDates(html: string): string[] {
  const out: string[] = [];
  for (const match of html.matchAll(/<button[^>]*>/g)) {
    const tag = match[0];
    const date = /data-date="(\d{4}-\d{2}-\d{2})"/.exec(tag);
    if (date != null && tag.includes('astryx-calendar__day--outside')) {
      out.push(date[1]!);
    }
  }
  return out;
}

describe('Calendar — 非 Gregorian 历法渲染', () => {
  const tests = CALENDAR_SYSTEMS;
  const focus = plainDateFromISO('2026-03-10');

  it.each(tests)('%s：月头/月长/日数/月份名与 Intl 一致', async calendar => {
    const html = await ssr({focusDate: '2026-03-10', calendar});
    const month = calendarMonthOf(calendar, focus);
    const labelDate = plainDateAddDays(month.start, Math.floor(month.length / 2));
    // 1) 月份标签 = 日历月中间日在 Intl 里的独立月（month/year）格式
    expect(htmlText(html, 'astryx-calendar__month-label')).toBe(
      intlMonthLabel(calendar, labelDate),
    );
    // 2) 网格固定 6 行 × 7 列
    const dates = gridDates(html);
    expect(dates).toHaveLength(42);
    // 3) 月首/月末都在网格里，月末次日是 outside
    const startIso = plainDateToISO(month.start);
    const endIso = plainDateToISO(month.end);
    expect(dates).toContain(startIso);
    expect(dates).toContain(endIso);
    expect(outsideDates(html)).toContain(
      plainDateToISO(plainDateAddDays(month.end, 1)),
    );
    // 4) 本月格数 = 日历月长度（含闰月/闰年）
    const inMonth = dates.filter(
      date =>
        date >= startIso &&
        date <= endIso &&
        !outsideDates(html).includes(date),
    );
    expect(inMonth).toHaveLength(month.length);
    // 5) 星期的起点正确：首个格子 = 月首按 weekStartsOn=0 回退
    const firstWeekday = new Date(
      Date.UTC(month.start.year, month.start.month - 1, month.start.day),
    ).getUTCDay();
    const lead = (firstWeekday - 0 + 7) % 7;
    expect(dates[0]).toBe(
      plainDateToISO(plainDateAddDays(month.start, -lead)),
    );
    // Gregorian-aligned 的日号就是 Gregorian day；其余历法 dayNumber 从 1 递增。
    const dayNumberMatches = [...html.matchAll(
      /<button[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*>[\s\S]*?class="astryx-calendar__day-number"[^>]*>(\d+)</g,
    )];
    if (dayNumberMatches.length > 0) {
      const first = dayNumberMatches.find(([, iso]) => iso === startIso);
      expect(first?.[2]).toBe('1');
    }
  });

  it('persian 的下一月导航使用历法月份（Esfand → Farvardin 1405）', async () => {
    const wrapper = mountCalendar({focusDate: '2026-03-10', calendar: 'persian'});
    await nextTick();
    const month = calendarMonthOf('persian' as CalendarSystem, focus);
    const next = calendarAddMonths('persian' as CalendarSystem, month, 1);
    const nextLabelDate = plainDateAddDays(
      next.start,
      Math.floor(next.length / 2),
    );
    const nav = wrapper
      .findAll('button.astryx-calendar-nav')
      .find(button => button.attributes('aria-label') === 'Next month');
    // Calendar nav 的稳定类名是 astryx-calendar-nav；找不到时回退到 data-nav。
    const nextButton =
      nav ??
      wrapper
        .findAll('button')
        .find(button => button.attributes('aria-label') === 'Next month');
    expect(nextButton).toBeTruthy();
    await nextButton!.trigger('click');
    await nextTick();
    const label = wrapper.find('.astryx-calendar__month-label').text();
    expect(label).toBe(
      intlMonthLabel('persian' as CalendarSystem, nextLabelDate),
    );
  });

  it('iso8601 按 Gregorian 标签渲染（官方 labelCalendar 映射）', async () => {
    const html = await ssr({focusDate: '2026-03-10', calendar: 'iso8601'});
    expect(htmlText(html, 'astryx-calendar__month-label')).toBe('March 2026');
    expect(isGregorianAligned('iso8601')).toBe(true);
  });
});


describe('Calendar — Provider calendar 解析（官方 useCalendarSystem）', () => {
  it('Provider calendar=persian + 无自身 calendar prop 时按 Provider 历法渲染', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(
            InternationalizationProvider,
            {locale: 'en', calendar: 'persian'},
            {default: () => h(Calendar, {focusDate: '2026-03-10'})},
          ),
      }),
    );
    expect(htmlText(html, 'astryx-calendar__month-label')).toBe(
      'Esfand 1404 AP',
    );
  });

  it('自身 calendar prop 优先于 Provider calendar', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(
            InternationalizationProvider,
            {locale: 'en', calendar: 'persian'},
            {
              default: () =>
                h(Calendar, {focusDate: '2026-03-10', calendar: 'hebrew'}),
            },
          ),
      }),
    );
    expect(htmlText(html, 'astryx-calendar__month-label')).toBe(
      'Adar 5786',
    );
  });
});

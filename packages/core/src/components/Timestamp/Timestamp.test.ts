// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Timestamp.test.ts
 * @output Timestamp 的 SSR 冒烟 + 全部格式 + 客户端时钟行为 + 可访问性名
 * @position 契约 §7：SSR 不抛错、每个枚举值、关键交互。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Timestamp`
 */

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, nextTick} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import Timestamp from './Timestamp.vue';
import {InternationalizationProvider} from '../InternationalizationProvider';

const ISO = '2026-02-19T17:00:00.000Z';

async function renderSsr(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({render: () => h(Timestamp, props as never)});
  return renderToString(app);
}

/** 在 InternationalizationProvider 的 persian 历法上下文中 SSR Timestamp。 */
async function renderPersianSsr(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(
        InternationalizationProvider,
        {locale: 'en', calendar: 'persian'},
        {default: () => h(Timestamp, props as never)},
      ),
  });
  return renderToString(app);
}

describe('Timestamp — SSR', () => {
  it('makes the link the only automatic tab stop, securing blank targets', async () => {
    const html = await renderSsr({value: ISO, href: '/history', target: '_blank', rel: 'author', tooltipEntries: [{}]});
    expect(html).toContain('href="/history"');
    expect(html).toContain('rel="author noopener noreferrer"');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toMatch(/<a [^>]*><time [^>]*>/);
    expect(html).not.toContain('tabindex="0"');
  });

  it('keeps a rejected destination unlinked and restores the plain time trigger', async () => {
    const wrapper = mount(Timestamp, {props: {value: ISO, href: '/a', tooltipEntries: [{}]}});
    expect(wrapper.get('a').attributes('href')).toBe('/a');
    await wrapper.setProps({href: 'javascript:alert(1)'});
    expect(wrapper.find('a').exists()).toBe(false);
    expect(wrapper.get('time').attributes('tabindex')).toBe('0');
    wrapper.unmount();
  });

  it('SSR 在 Text 内渲染语义 <time datetime>，根带 astryx-timestamp 与 data-format', async () => {
    const html = await renderSsr({value: ISO, format: 'date', timezoneID: 'UTC'});
    expect(html).toMatch(/class="[^"]*astryx-timestamp/);
    expect(html).toContain('data-format="date"');
    expect(html).toMatch(/<time[^>]*datetime="2026-02-19T17:00:00\.000Z"/);
    expect(html).toContain('Feb 19, 2026');
    expect(html).toContain('data-type="supporting"');
    expect(html).toContain('data-color="secondary"');
  });

  it('相对格式的 SSR 占位按官方规则渲染为 UTC 全量 date_time', async () => {
    const html = await renderSsr({value: ISO, format: 'relative'});
    expect(html).toContain('data-format="date_time"');
    expect(html).toContain('Feb 19, 2026');
    expect(html).toContain('UTC');
    // 占位阶段不是相对格式 → 不带 tab 停止位（官方同样如此）
    expect(html).not.toContain('tabindex');
  });

  it('Provider calendar=persian 时，date-bearing 可见文本按 persian 历法渲染', async () => {
    const html = await renderPersianSsr({
      value: ISO,
      format: 'date',
      timezoneID: 'UTC',
    });
    expect(html).toContain('Bahman 30, 1404 AP');
    expect(html).not.toContain('Feb 19, 2026');
  });

  it('Provider calendar=persian 时，相对格式的 SSR 占位仍固定 Gregorian/UTC', async () => {
    const html = await renderPersianSsr({value: ISO, format: 'relative'});
    expect(html).toContain('data-format="date_time"');
    expect(html).toContain('Feb 19, 2026');
    expect(html).toContain('UTC');
    expect(html).not.toContain('1404 AP');
  });

  it.each<[string, unknown]>([
    ['unix_seconds', ISO],
    ['system_date', ISO],
    ['system_date_time', ISO],
    ['system_time', ISO],
    ['date', ISO],
    ['date_long', ISO],
    ['date_weekday', ISO],
    ['date_time', ISO],
    ['time', ISO],
  ])('format="%s" SSR 渲染稳定', async (format, value) => {
    const html = await renderSsr({value, format, timezoneID: 'UTC'});
    expect(html).toContain(`data-format="${format}"`);
    expect(html).toContain('<time');
  });

  it('unix_seconds / system_* 是机器可读格式', async () => {
    await expect(
      renderSsr({value: ISO, format: 'unix_seconds'}),
    ).resolves.toContain('1771520400');
    await expect(
      renderSsr({value: ISO, format: 'system_date_time', timezoneID: 'UTC'}),
    ).resolves.toContain('2026-02-19 17:00:00');
  });

  it('value 支持 Unix 秒与毫秒两种单位', async () => {
    const seconds = await renderSsr({value: 1_740_000_000, format: 'unix_seconds'});
    expect(seconds).toContain('1740000000');
    const milliseconds = await renderSsr({value: 1_740_000_000_000, format: 'unix_seconds'});
    expect(milliseconds).toContain('1740000000');
  });

  it('不可解析的 value 不渲染任何 DOM（官方 return null）', async () => {
    const html = await renderSsr({value: 'not-a-date'});
    expect(html).not.toContain('<time');
    expect(html).not.toContain('astryx-timestamp');
  });

  it('type / size / color / weight 透传到 Text', async () => {
    const html = await renderSsr({
      value: ISO,
      format: 'date',
      type: 'body',
      size: 'lg',
      color: 'primary',
      weight: 'semibold',
    });
    expect(html).toContain('data-type="body"');
    expect(html).toContain('data-size="lg"');
    expect(html).toContain('data-color="primary"');
    expect(html).toContain('astryx-text--weight-semibold');
  });

  it('isTimezoneShown 给 date_time / time 附加时区缩写', async () => {
    const html = await renderSsr({
      value: ISO,
      format: 'time',
      timezoneID: 'UTC',
      isTimezoneShown: true,
    });
    expect(html).toContain('UTC');
  });

  it('data-testid 落在 <time> 上', async () => {
    const html = await renderSsr({value: ISO, format: 'date', 'data-testid': 'saved-at'});
    expect(html).toMatch(/<time[^>]*data-testid="saved-at"/);
  });
});

describe('Timestamp — 客户端时钟行为', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('挂载后相对格式切换为 "x ago"，并给 <time> 加 tab 停止位', async () => {
    const wrapper = mount(Timestamp, {
      props: {value: Date.now() - 2 * 3600 * 1000, format: 'relative'},
    });
    await wrapper.vm.$nextTick();
    const time = wrapper.find('time');
    expect(time.text()).toBe('2 hours ago');
    expect(time.attributes('tabindex')).toBe('0');
    expect(wrapper.find('span').attributes('data-format')).toBe('relative');
    wrapper.unmount();
  });

  it('相对格式的可访问名 = "{relative}, {完整日期}"（调用方 aria-label 优先）', async () => {
    const wrapper = mount(Timestamp, {
      props: {value: Date.now() - 2 * 3600 * 1000, format: 'relative'},
    });
    await wrapper.vm.$nextTick();
    expect(wrapper.find('time').attributes('aria-label')).toMatch(
      /^2 hours ago, .*2026.*(?:AM|PM).*/,
    );
    wrapper.unmount();

    const withLabel = mount(Timestamp, {
      props: {
        value: Date.now() - 2 * 3600 * 1000,
        format: 'relative',
        'aria-label': 'custom',
      },
    });
    await withLabel.vm.$nextTick();
    expect(withLabel.find('time').attributes('aria-label')).toBe('custom');
    withLabel.unmount();
  });

  it('Provider calendar=persian 时，相对格式 aria-label 的 full date 用 persian', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-02-19T18:00:00.000Z'));
    const wrapper = await mountPersianClient({value: ISO, format: 'relative'});
    const expectedFullDate = formatInstant(new Date(ISO), 'full', 'en', {
      timeZoneNameStyle: 'long',
      calendar: 'persian',
    });
    expect(expectedFullDate).toContain('1404');
    expect(wrapper.find('time').text()).toBe('1 hour ago');
    expect(wrapper.find('time').attributes('aria-label')).toBe(
      `1 hour ago, ${expectedFullDate}`,
    );
    wrapper.unmount();
  });

  it('hasTooltip=false 时没有 tab 停止位', async () => {
    const wrapper = mount(Timestamp, {
      props: {value: Date.now() - 3600 * 1000, format: 'relative', hasTooltip: false},
    });
    await wrapper.vm.$nextTick();
    expect(wrapper.find('time').attributes('tabindex')).toBeUndefined();
    wrapper.unmount();
  });

  it('isLive 按官方区间刷新相对文本', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-02-19T17:00:00.000Z'));
    const wrapper = mount(Timestamp, {
      props: {value: '2026-02-19T16:59:30.000Z', format: 'relative', isLive: true},
    });
    await wrapper.vm.$nextTick();
    expect(wrapper.find('time').text()).toBe('30 seconds ago');
    vi.advanceTimersByTime(2000);
    await wrapper.vm.$nextTick();
    expect(wrapper.find('time').text()).toBe('32 seconds ago');
    wrapper.unmount();
  });

  it('format 从绝对切到相对后重新读取时钟', async () => {
    const value = Date.now() - 3600 * 1000;
    const wrapper = mount(Timestamp, {props: {value, format: 'date'}});
    await wrapper.vm.$nextTick();
    expect(wrapper.find('time').attributes('aria-label')).toBeUndefined();
    await wrapper.setProps({format: 'relative'});
    await wrapper.vm.$nextTick();
    expect(wrapper.find('time').text()).toBe('1 hour ago');
    wrapper.unmount();
  });
});

// =============================================================================
// hover 卡片（TimestampHoverCard：多时区行 + 复制）
// =============================================================================

import {formatInstant, formatTooltipLines} from './Timestamp.format';
import type {TimestampTooltipEntry} from './Timestamp.types';

const HOVER_DELAY = 300;
const HIDE_DELAY = 200;

function cardEl(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>('.astryx-hover-card');
}

async function mountClient(props: Record<string, unknown>) {
  const wrapper = mount(Timestamp, {props: props as never, attachTo: document.body});
  // 官方 lazy 卡片在客户端挂载后才渲染：等 onMounted → isCardMounted → 子组件。
  await wrapper.vm.$nextTick();
  await wrapper.vm.$nextTick();
  return wrapper;
}

/** 在 InternationalizationProvider 的 persian 历法上下文中挂载 Timestamp。 */
async function mountPersianClient(props: Record<string, unknown>) {
  const wrapper = mount(InternationalizationProvider, {
    props: {locale: 'en', calendar: 'persian'},
    slots: {default: () => h(Timestamp, props as never)},
    attachTo: document.body,
  });
  // 与 mountClient 相同：等 Timestamp 的 onMounted → isCardMounted → 子组件。
  await wrapper.vm.$nextTick();
  await wrapper.vm.$nextTick();
  return wrapper;
}

async function hoverOpen(time: Element): Promise<void> {
  time.dispatchEvent(new MouseEvent('mouseenter'));
  await vi.advanceTimersByTimeAsync(HOVER_DELAY + 1);
  await nextTick();
}

describe('Timestamp — hover 卡片', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  it('SSR 不渲染卡片（官方 Suspense fallback=null）：关闭态 DOM 只有 Text/<time>', async () => {
    const html = await renderSsr({value: ISO, format: 'relative'});
    expect(html).not.toContain('astryx-hover-card');
    expect(html).not.toContain('<dl');
    // 客户端挂载后才出现的惰性 `<template>` 哨兵也不在 SSR 输出里。
    expect(html).not.toContain('<template');
  });

  it('默认卡片：hover 打开单行可复制卡片，<time> 用 aria-controls 指向打开卡片', async () => {
    vi.useFakeTimers();
    const wrapper = await mountClient({
      value: ISO,
      format: 'relative',
      timezoneID: 'UTC',
    });
    const time = wrapper.find('time').element;
    expect(cardEl()).toBeNull();

    await hoverOpen(time);
    const card = cardEl();
    expect(card).not.toBeNull();
    expect(card?.getAttribute('role')).toBe('dialog');
    expect(card?.getAttribute('aria-label')).toBe('Timestamp details');

    const dl = card?.querySelector('dl');
    expect(dl?.classList.contains('astryx-timestamp__hover-card')).toBe(true);
    // 单行、带 label 列？默认行没有 label，但有复制按钮 → value+action 模板。
    expect(
      dl?.classList.contains('astryx-timestamp__hover-card--value-action'),
    ).toBe(true);
    expect(card?.querySelectorAll('.astryx-timestamp__hover-card-row').length).toBe(1);
    // 无 label 的行由时区长名（视觉隐藏）命名。
    const hiddenName = card?.querySelector('dt');
    expect(hiddenName?.textContent?.trim().length).toBeGreaterThan(0);
    // 值 = 宿主时区完整绝对时间（含 2026 + 秒级时间）。
    const valueText =
      card?.querySelector('.astryx-timestamp__hover-card-value')?.textContent ?? '';
    expect(valueText).toContain('2026');
    expect(valueText).toMatch(/\d{1,2}:\d{2}:\d{2}/);
    // 默认行可复制：有复制按钮，且没有只读行的空动作列。
    expect(card?.querySelectorAll('.astryx-timestamp-copy-button').length).toBe(1);
    expect(card?.querySelectorAll('.astryx-timestamp__hover-card-action').length).toBe(1);

    // 打开期间 <time> 用 aria-controls 指向卡片 id（role-less，不输出 popup 属性）。
    expect(time.getAttribute('aria-controls')).toBe(card?.id);
    expect(time.hasAttribute('aria-haspopup')).toBe(false);
    expect(time.hasAttribute('aria-expanded')).toBe(false);

    // 离开后按 hideDelay 关闭，aria-controls 清零。
    time.dispatchEvent(new MouseEvent('mouseleave'));
    await vi.advanceTimersByTimeAsync(HIDE_DELAY + 1);
    await nextTick();
    expect(cardEl()).toBeNull();
    expect(time.getAttribute('aria-controls')).toBeNull();
    wrapper.unmount();
  });

  it('Provider calendar=persian 时，默认 hover 行的 full date 用 persian', async () => {
    vi.useFakeTimers();
    const wrapper = await mountPersianClient({value: ISO, format: 'relative'});
    const time = wrapper.find('time').element;
    await hoverOpen(time);

    const expectedFullDate = formatInstant(new Date(ISO), 'full', 'en', {
      calendar: 'persian',
    });
    const valueText =
      cardEl()?.querySelector('.astryx-timestamp__hover-card-value')?.textContent ?? '';
    expect(expectedFullDate).toContain('1404');
    expect(valueText).toContain(expectedFullDate);
    expect(valueText).not.toContain(
      formatInstant(new Date(ISO), 'full', 'en', {calendar: 'gregory'}),
    );
    wrapper.unmount();
  });

  it('键盘焦点立即打开卡片（focusTrigger=always）', async () => {
    vi.useFakeTimers();
    const wrapper = await mountClient({value: ISO, format: 'relative'});
    const time = wrapper.find('time').element;
    time.dispatchEvent(new FocusEvent('focusin', {bubbles: true}));
    await nextTick();
    expect(cardEl()).not.toBeNull();
    wrapper.unmount();
  });

  it('tooltipEntries：多时区行 + label 列 + 仅可复制行有按钮', async () => {
    vi.useFakeTimers();
    const entries: TimestampTooltipEntry[] = [
      {label: 'Your time'},
      {timezoneID: 'UTC', label: 'UTC'},
      {timezoneID: 'UTC', format: 'system_date_time', label: 'ISO', isCopyable: true},
    ];
    const wrapper = await mountClient({
      value: ISO,
      format: 'system_date_time',
      timezoneID: 'UTC',
      tooltipEntries: entries,
    });
    const time = wrapper.find('time').element;
    // 绝对格式 + tooltipEntries：仍挂卡片（官方 showTooltip 条件）。
    expect(time.getAttribute('tabindex')).toBe('0');

    await hoverOpen(time);
    const card = cardEl();
    expect(card).not.toBeNull();
    const dl = card?.querySelector('dl');
    expect(
      dl?.classList.contains('astryx-timestamp__hover-card--label-value-action'),
    ).toBe(true);
    const rows = card?.querySelectorAll('.astryx-timestamp__hover-card-row');
    expect(rows?.length).toBe(3);
    const labels = [...(card?.querySelectorAll('.astryx-timestamp__hover-card-label') ?? [])];
    expect(labels.map(el => el.textContent?.trim())).toEqual([
      'Your time',
      'UTC',
      'ISO',
    ]);
    // ISO 行使用 system_date_time 的机器形状（无时区缩写）。
    expect(rows?.[2]?.textContent).toContain('2026-02-19 17:00:00');
    // 只有 ISO 行可复制；其余行保留动作列单元格但不含按钮。
    expect(card?.querySelectorAll('.astryx-timestamp-copy-button').length).toBe(1);
    expect(card?.querySelectorAll('.astryx-timestamp__hover-card-action').length).toBe(3);
    wrapper.unmount();
  });

  it('Provider calendar=persian 时，tooltipEntries 的 date-bearing 行用 persian，system 行保持机器形状', async () => {
    vi.useFakeTimers();
    const wrapper = await mountPersianClient({
      value: ISO,
      format: 'system_date',
      timezoneID: 'UTC',
      tooltipEntries: [
        {timezoneID: 'UTC', format: 'date', label: 'UTC date'},
        {timezoneID: 'UTC', format: 'system_date_time', label: 'ISO', isCopyable: true},
      ],
    });
    // system_* 可见文本不随历法变化（官方 formatInstant 的固定机器形状）。
    expect(wrapper.find('time').text()).toBe('2026-02-19');

    const time = wrapper.find('time').element;
    await hoverOpen(time);
    const rows = cardEl()?.querySelectorAll('.astryx-timestamp__hover-card-row');
    expect(rows).toHaveLength(2);
    expect(rows?.[0]?.textContent).toContain('Bahman 30, 1404 AP');
    expect(rows?.[1]?.textContent).toContain('2026-02-19 17:00:00');
    expect(rows?.[1]?.textContent).not.toContain('1404 AP');
    wrapper.unmount();
  });

  it('无 label 的 entry 用 zoneName 作视觉隐藏的可访问名', async () => {
    vi.useFakeTimers();
    const wrapper = await mountClient({
      value: ISO,
      format: 'date',
      tooltipEntries: [{timezoneID: 'UTC'}],
    });
    const time = wrapper.find('time').element;
    await hoverOpen(time);
    const card = cardEl();
    expect(card).not.toBeNull();
    expect(card?.querySelector('dt')?.textContent).toBe(
      'Coordinated Universal Time',
    );
    expect(
      card
        ?.querySelector('dl')
        ?.classList.contains('astryx-timestamp__hover-card--value'),
    ).toBe(true);
    wrapper.unmount();
  });

  it('复制按钮把该行的值写入剪贴板并回显 Copied', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {writeText},
    });
    const wrapper = await mountClient({
      value: ISO,
      format: 'date',
      timezoneID: 'UTC',
      tooltipEntries: [
        {timezoneID: 'UTC', format: 'system_date_time', isCopyable: true},
      ],
    });
    const time = wrapper.find('time').element;
    await hoverOpen(time);
    const button = cardEl()?.querySelector<HTMLButtonElement>(
      '.astryx-timestamp-copy-button',
    );
    expect(button).not.toBeNull();
    button?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await vi.advanceTimersByTimeAsync(0);
    await nextTick();
    await nextTick();
    expect(writeText).toHaveBeenCalledWith('2026-02-19 17:00:00');
    // 复制成功后 label 切到 Copied（Button 的 aria-label 来源）。
    const copiedButton = cardEl()?.querySelector<HTMLButtonElement>(
      '.astryx-timestamp-copy-button',
    );
    expect(copiedButton?.getAttribute('aria-label')).toMatch(/Copied/);
    wrapper.unmount();
  });

  it('hasTooltip=false 时完全不挂卡片', async () => {
    const wrapper = await mountClient({
      value: ISO,
      format: 'relative',
      hasTooltip: false,
    });
    expect(cardEl()).toBeNull();
    expect(wrapper.find('time').attributes('tabindex')).toBeUndefined();
    wrapper.unmount();
  });
});

describe('Timestamp — formatTooltipLines', () => {
  const date = new Date(ISO);

  it('默认行：full 格式总是带时区缩写，zoneName 是宿主时区长名', () => {
    const lines = formatTooltipLines(date, [{}], 'en');
    expect(lines).toHaveLength(1);
    expect(lines[0]!.isCopyable).toBe(false);
    expect(lines[0]!.value).toMatch(/2026/);
    expect(lines[0]!.value).toMatch(/(UTC|GMT|Standard Time)/);
    expect(lines[0]!.zoneName.length).toBeGreaterThan(0);
    expect('label' in lines[0]!).toBe(false);
  });

  it('label / isCopyable 透传，system_* 永不带时区缩写', () => {
    const lines = formatTooltipLines(
      date,
      [
        {label: 'ISO', timezoneID: 'UTC', format: 'system_date_time', isCopyable: true},
        {timezoneID: 'UTC', format: 'system_time'},
      ],
      'en',
    );
    expect(lines[0]!.label).toBe('ISO');
    expect(lines[0]!.isCopyable).toBe(true);
    expect(lines[0]!.value).toBe('2026-02-19 17:00:00');
    expect(lines[1]!.value).toBe('17:00:00');
    expect(lines[1]!.isCopyable).toBe(false);
  });

  it('非 gregory 历法不改变 time / system_* / unix_seconds 的官方输出形状', () => {
    const lines = formatTooltipLines(
      date,
      [
        {timezoneID: 'UTC', format: 'time'},
        {timezoneID: 'UTC', format: 'system_date'},
        {timezoneID: 'UTC', format: 'unix_seconds'},
      ],
      'en',
      'persian',
    );
    expect(lines.map(line => line.value)).toEqual([
      '5:00 PM UTC',
      '2026-02-19',
      '1771520400',
    ]);
  });

  it('date_time / time 在多时区或显式命名时区时带缩写', () => {
    // 单行、未命名时区（跟随宿主）：不附加。
    const localOnly = formatTooltipLines(date, [{format: 'time'}], 'en');
    expect(localOnly[0]!.value).not.toMatch(/UTC|GMT/);

    // 显式命名时区：即使只有一行也附加。
    const named = formatTooltipLines(date, [{timezoneID: 'UTC', format: 'time'}], 'en');
    expect(named[0]!.value).toMatch(/UTC|GMT/);

    // 多时区：两行都附加。
    const multi = formatTooltipLines(
      date,
      [
        {timezoneID: 'UTC', format: 'time'},
        {timezoneID: 'America/Los_Angeles', format: 'time'},
      ],
      'en',
    );
    expect(multi[0]!.value).toMatch(/UTC|GMT/);
    expect(multi[1]!.value).toMatch(/PST|PDT|GMT/);
  });

  it('entry 省略 timezoneID 时继承 defaultTimezoneID，显式 local 仍固定宿主时区', () => {
    const inherited = formatTooltipLines(
      date,
      [{format: 'system_time'}, {timezoneID: 'local', format: 'system_time'}],
      'en',
      'gregory',
      'UTC',
    );
    // 继承 UTC 的那行是 17:00:00；显式 'local' 那行是宿主时区（与默认格式器一致）。
    expect(inherited[0]!.value).toBe('17:00:00');
    expect(inherited[1]!.value).toBe(formatInstant(date, 'system_time', 'en'));
  });

  it('unix_seconds 与 zone 无关，未知时区回退宿主时区且只警告一次', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const [line] = formatTooltipLines(
      date,
      [{timezoneID: 'Not/AZone', format: 'unix_seconds'}],
      'en',
    );
    expect(line!.value).toBe('1771520400');
    formatTooltipLines(date, [{timezoneID: 'Not/AZone', format: 'unix_seconds'}], 'en');
    expect(
      spy.mock.calls.filter(call => String(call[0]).includes('Not/AZone')),
    ).toHaveLength(1);
    spy.mockRestore();
  });
});

// 卡片打开期间 lines 变化（locale/props）必须随父级重渲染同步。
describe('Timestamp — hover 卡片内容更新', () => {
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('tooltipEntries 变化时，打开中的卡片行随之更新', async () => {
    vi.useFakeTimers();
    const wrapper = await mountClient({
      value: ISO,
      format: 'date',
      tooltipEntries: [{timezoneID: 'UTC', label: 'UTC'}],
    });
    const time = wrapper.find('time').element;
    await hoverOpen(time);
    expect(cardEl()?.textContent).toContain('UTC');

    await wrapper.setProps({
      tooltipEntries: [{timezoneID: 'America/Los_Angeles', label: 'Pacific'}],
    });
    await nextTick();
    await nextTick();
    expect(cardEl()?.textContent).toContain('Pacific');
    expect(cardEl()?.textContent).not.toContain('Your time');
    wrapper.unmount();
  });
});

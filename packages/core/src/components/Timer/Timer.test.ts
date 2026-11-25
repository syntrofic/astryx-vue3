// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Timer.test.ts
 * @output Timer 的 SSR 冒烟 + Text 包裹/稳定类/data-* 断言 + 运行期 DOM 时长更新（fake timers）
 * @position 契约 §7：SSR 不抛错、每个枚举值、关键交互。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Timer`
 */

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import Timer from './Timer.vue';

async function renderSsr(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({render: () => h(Timer, props)});
  return renderToString(app);
}

describe('Timer — SSR', () => {
  it('SSR 渲染 Text 包裹的 <time datetime="PT0S">，稳定类 astryx-timer 在根上', async () => {
    const html = await renderSsr();
    expect(html).toMatch(/class="[^"]*astryx-timer"/);
    expect(html).toMatch(/class="[^"]*astryx-text/);
    expect(html).toContain('<time datetime="PT0S"');
    expect(html).toContain('>0s</time>');
    expect(html).toContain('data-type="supporting"');
    expect(html).toContain('data-color="secondary"');
  });

  it('format="clock" 的初始读数为 0:00', async () => {
    const html = await renderSsr({format: 'clock'});
    expect(html).toContain('>0:00</time>');
  });

  it.each<[string, string]>([
    ['body', 'data-type="body"'],
    ['large', 'data-type="large"'],
    ['label', 'data-type="label"'],
    ['supporting', 'data-type="supporting"'],
    ['code', 'data-type="code"'],
    ['inherit', 'data-type="inherit"'],
  ])('type="%s" → %s', async (type, expected) => {
    const html = await renderSsr({type});
    expect(html).toContain(expected);
  });

  it('size / color / weight 透传到 Text 的 data-* 与内部修饰类', async () => {
    const html = await renderSsr({
      type: 'body',
      size: 'lg',
      color: 'primary',
      weight: 'semibold',
    });
    expect(html).toContain('data-size="lg"');
    expect(html).toContain('data-color="primary"');
    expect(html).toContain('astryx-text--weight-semibold');
  });

  it('调用方 attrs 落在 <time> 上（官方 {...rest}），className 落在 Text 根', async () => {
    const app = createSSRApp({
      render: () =>
        h(Timer, {'data-testid': 'elapsed', className: 'custom-timer'}),
    });
    const html = await renderToString(app);
    // className → Text 根元素 class
    expect(html).toMatch(/class="[^"]*astryx-timer[^"]*custom-timer/);
    // 其余 rest props → <time>
    expect(html).toMatch(/<time[^>]*data-testid="elapsed"/);
  });
});

describe('Timer — 运行期更新（fake timers）', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('elapsed：1s / 61s 的文本与 datetime 由 effect 直接写入 <time>', async () => {
    const wrapper = mount(Timer);
    const time = wrapper.find('time');
    expect(time.text()).toBe('0s');
    expect(time.attributes('datetime')).toBe('PT0S');

    vi.advanceTimersByTime(1000);
    await Promise.resolve();
    expect(time.text()).toBe('1s');
    expect(time.attributes('datetime')).toBe('PT1S');

    vi.advanceTimersByTime(60_000);
    await Promise.resolve();
    expect(time.text()).toBe('1m 01s');
    expect(time.attributes('datetime')).toBe('PT61S');
    wrapper.unmount();
  });

  it('clock：65s → 1:05', async () => {
    const wrapper = mount(Timer, {props: {format: 'clock'}});
    vi.advanceTimersByTime(65_000);
    await Promise.resolve();
    expect(wrapper.find('time').text()).toBe('1:05');
    wrapper.unmount();
  });

  it('超过一小时后 elapsed 按分钟刷新（官方 precision=minute）', async () => {
    const wrapper = mount(Timer, {props: {startTime: Date.now() - 3_661_000}});
    await Promise.resolve();
    // 一次性 tick 已把文本写成 1h 01m（3,661s → 61m 1s → 按整分钟表示 1h 01m）
    expect(wrapper.find('time').text()).toBe('1h 01m');
    wrapper.unmount();
  });
});

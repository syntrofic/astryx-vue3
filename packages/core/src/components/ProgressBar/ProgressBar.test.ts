// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ProgressBar.test.ts
 * @output ProgressBar 的 SSR 冒烟 + aria 值属性 + 不确定模式 + 标记 + attrs + 样式契约
 * @position 契约 §7；重点锁定官方 aria-valuenow/min/max/valuetext 与 indeterminate 语义。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/ProgressBar/ProgressBar.test.ts`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import ProgressBar from './ProgressBar.vue';
import type {ProgressBarVariant} from './ProgressBar.types';
import {PROGRESS_BAR_VARIANTS} from './ProgressBar.fixtures';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/ProgressBar/ProgressBar.vue'),
  'utf8',
);

/** 去掉 Vue SSR 的插槽/片段注释标记，便于断言。 */
function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({render: () => h(ProgressBar, props as never)});
  return stripComments(await renderToString(app));
}

describe('ProgressBar — SSR 与 aria 值属性', () => {
  it('默认：稳定类 + data-variant + progressbar role + aria-valuenow/min/max/valuetext', async () => {
    const html = await renderSsr({value: 75, label: 'Upload'});
    expect(html).toContain('class="astryx-progress-bar"');
    expect(html).toContain('data-variant="accent"');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="75"');
    expect(html).toContain('aria-valuemin="0"');
    expect(html).toContain('aria-valuemax="100"');
    expect(html).toContain('aria-valuetext="75%"');
    expect(html).toContain('aria-labelledby=');
    expect(html).toContain('>Upload</span>');
  });

  it('value 夹紧到 0..max；max=0 时百分比为 0 且 aria-valuemax=0', async () => {
    const over = await renderSsr({value: 250, label: 'Over'});
    expect(over).toContain('aria-valuenow="100"');
    const under = await renderSsr({value: -10, label: 'Under'});
    expect(under).toContain('aria-valuenow="0"');
    const zeroMax = await renderSsr({value: 5, max: 0, label: 'Zero max'});
    expect(zeroMax).toContain('aria-valuemax="0"');
    expect(zeroMax).toContain('aria-valuetext="0%"');
  });

  it('非有限 value/max 归一化为 0（官方 Number.isFinite 守卫）', async () => {
    const html = await renderSsr({value: Number.NaN, max: Number.POSITIVE_INFINITY, label: 'NaN'});
    expect(html).toContain('aria-valuenow="0"');
    expect(html).toContain('aria-valuemax="0"');
  });

  it.each(PROGRESS_BAR_VARIANTS)('variant="%s" → data-variant 逐字符反射', async (variant: ProgressBarVariant) => {
    const html = await renderSsr({value: 60, label: 'V', variant});
    expect(html).toContain(`data-variant="${variant}"`);
  });

  it('确定模式填充：内联 --_progress-bar-fill + touch 变量（官方 SSR 初值）', async () => {
    const html = await renderSsr({value: 75, label: 'Upload'});
    for (const declaration of [
      '--_progress-bar-fill:75%',
      '--_progress-bar-move:0ms',
      '--_progress-bar-curve:cubic-bezier(0, 0, 1, 1)',
      '--_progress-bar-flip:0',
      '--_progress-bar-min:16px',
    ]) {
      expect(html).toContain(declaration);
    }
    // 填充不直接内联 width（transform 滑动）
    expect(html).not.toContain('width:75%');
  });

  it('不确定模式：无 aria-valuenow/min/max/valuetext，只有 pulse 变量', async () => {
    const html = await renderSsr({label: 'Loading', isIndeterminate: true});
    expect(html).not.toContain('aria-valuenow');
    expect(html).not.toContain('aria-valuemin');
    expect(html).not.toContain('aria-valuemax');
    expect(html).not.toContain('aria-valuetext');
    expect(html).toContain('--_progress-bar-pulse:2000ms');
    expect(html).toContain('--_progress-bar-pulse-curve:cubic-bezier(0.42, 0, 0.58, 1)');
    expect(html).toContain('--_progress-bar-pulse-floor:0.84');
    expect(html).toContain('aria-labelledby=');
  });

  it('hasValueLabel 默认格式化 + 自定义 formatValueLabel', async () => {
    const html = await renderSsr({value: 3.2, max: 5, label: 'Disk', hasValueLabel: true});
    expect(html).toContain('>64%</span>');
    const app = createSSRApp({
      render: () =>
        h(ProgressBar, {
          value: 3.2,
          max: 5,
          label: 'Disk',
          hasValueLabel: true,
          formatValueLabel: (value: number, max: number) => `${value} GB / ${max} GB`,
        }),
    });
    const custom = stripComments(await renderToString(app));
    expect(custom).toContain('3.2 GB / 5 GB');
    expect(custom).toContain('aria-valuetext="3.2 GB / 5 GB"');
  });

  it('isLabelHidden：VisuallyHidden 渲染标签，id 与 aria-labelledby 连线', async () => {
    const html = await renderSsr({value: 40, label: 'Hidden', isLabelHidden: true});
    expect(html).not.toContain('astryx-progress-bar__header');
    const labelledBy = html.match(/aria-labelledby="([^"]+)"/)?.[1];
    expect(labelledBy).toBeTruthy();
    expect(html).toContain(`id="${labelledBy}"`);
    expect(html).toContain('Hidden');
  });

  it('isLabelHidden + hasValueLabel：仍渲染 header（仅数值可见，标签视觉隐藏）', async () => {
    const html = await renderSsr({
      value: 40,
      label: 'Hidden but value',
      isLabelHidden: true,
      hasValueLabel: true,
    });
    expect(html).toContain('astryx-progress-bar__header');
    expect(html).toContain('astryx-progress-bar__label--visually-hidden');
    expect(html).toContain('>40%</span>');
  });

  it('isDisabled：填充 data-variant="disabled"，轨道/文字/标记降档', async () => {
    const html = await renderSsr({value: 30, label: 'Disabled', isDisabled: true, hasValueLabel: true});
    expect(html).toContain('data-variant="disabled"');
    expect(html).toContain('astryx-progress-bar__fill');
    expect(html).toContain('astryx-progress-bar__track--disabled');
    expect(html).toContain('astryx-progress-bar__label--disabled');
    expect(html).toContain('astryx-progress-bar__value--disabled');
  });
});

describe('ProgressBar — marks', () => {
  it('标记：role=img + aria-label + tabindex=0 + inset-inline-start 位置 + data-placement', async () => {
    const html = await renderSsr({
      value: 45,
      label: 'Fundraiser',
      marks: [
        {value: 25, label: 'Q1'},
        {value: 80, label: 'Goal'},
        {value: 100, label: 'Max'},
      ],
    });
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Q1"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('data-placement="fill"');
    expect(html).toContain('data-placement="track"');
    expect(html).toContain('inset-inline-start:25%');
    expect(html).toContain('inset-inline-start:80%');
    expect(html).toContain('inset-inline-start:100%');
  });

  it('进度为 0 时所有标记都在裸轨道；非有限值被过滤', async () => {
    const html = await renderSsr({
      value: 0,
      label: 'Zero',
      marks: [
        {value: 0, label: 'Start'},
        {value: Number.NaN, label: 'Filtered'},
      ],
    });
    expect(html).toContain('aria-label="Start"');
    expect(html).not.toContain('Filtered');
    expect(html).not.toContain('data-placement="fill"');
  });

  it('不确定模式忽略 marks', async () => {
    const html = await renderSsr({
      label: 'Busy',
      isIndeterminate: true,
      marks: [{value: 50, label: 'Half'}],
    });
    expect(html).not.toContain('astryx-progress-bar-mark');
  });
});

describe('ProgressBar — attrs / xstyle / 响应式', () => {
  it('class / data-testid / 原生事件透传并合并', async () => {
    const onClick = vi.fn();
    const wrapper = mount(ProgressBar, {
      props: {value: 20, label: 'Meta'},
      attrs: {class: 'consumer', 'data-testid': 'progress', onClick},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.classList.contains('astryx-progress-bar')).toBe(true);
    expect(root.classList.contains('consumer')).toBe(true);
    expect(root.getAttribute('data-testid')).toBe('progress');
    await wrapper.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('xstyle 合并进根元素内联样式', () => {
    const wrapper = mount(ProgressBar, {
      props: {value: 20, label: 'X', xstyle: {marginTop: '4px'}},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.style.getPropertyValue('margin-top')).toBe('4px');
  });

  it('value 响应式更新：填充变量与 move 时长同步', async () => {
    const wrapper = mount(ProgressBar, {props: {value: 20, label: 'X'}});
    const fill = wrapper.find('.astryx-progress-bar__fill').element as HTMLElement;
    expect(fill.style.getPropertyValue('--_progress-bar-fill')).toBe('20%');
    expect(fill.style.getPropertyValue('--_progress-bar-move')).toBe('0ms');
    await wrapper.setProps({value: 80});
    expect(fill.style.getPropertyValue('--_progress-bar-fill')).toBe('80%');
    // 0.6 × 1000ms × 1000 / 1000 = 600ms
    expect(fill.style.getPropertyValue('--_progress-bar-move')).toBe('600ms');
    expect(fill.style.getPropertyValue('--_progress-bar-flip')).toBe('1');
  });
});

describe('ProgressBar — 样式契约（SFC <style> 字符串）', () => {
  it('官方 container/track/fill/mark 声明逐条复刻', () => {
    for (const declaration of [
      'display: flex;',
      'flex-direction: column;',
      'gap: var(--spacing-1);',
      'min-width: 48px;',
      'height: 8px;',
      'background-color: var(--color-background-muted);',
      'border-radius: var(--radius-full);',
      'overflow: hidden;',
      'transform: translateX(calc(var(--_progress-bar-fill, 0%) - 100%));',
      'will-change: transform;',
      'transition-property: transform;',
      'transition-timing-function: var(--ease-standard);',
      'width: var(--_progressbar-mark-width, 2px);',
      'height: var(--_progressbar-mark-height, 8px);',
      'transform: translate(-50%, -50%);',
      'opacity: 0.5;',
    ]) {
      expect(SFC_SOURCE).toContain(declaration);
    }
  });

  it('RTL / pointer:coarse / forced-colors / reduced-motion 分支保留官方值', () => {
    expect(SFC_SOURCE).toContain('transform: translateX(calc(100% - var(--_progress-bar-fill, 0%)));');
    expect(SFC_SOURCE).toContain('@media (pointer: coarse)');
    expect(SFC_SOURCE).toContain('@media (forced-colors: active)');
    expect(SFC_SOURCE).toContain('@media (prefers-reduced-motion: reduce)');
    expect(SFC_SOURCE).toContain('--_progress-bar-move, 0ms');
    expect(SFC_SOURCE).toContain(
      'transition-duration: calc(var(--_progress-bar-move, 0ms) * var(--_astryx-motion-tempo, 1));',
    );
    expect(SFC_SOURCE).toContain('outline-color: GrayText;');
  });

  it('不确定动画 keyframes 逐帧照抄官方（slide / slide-rtl / pulse）', () => {
    for (const keyframe of [
      '@keyframes progress-bar-indeterminate-slide',
      '@keyframes progress-bar-indeterminate-slide-rtl',
      '@keyframes progress-bar-indeterminate-pulse',
    ]) {
      expect(SFC_SOURCE).toContain(keyframe);
    }
    expect(SFC_SOURCE).toContain('transform: translateX(-100%);');
    expect(SFC_SOURCE).toContain('transform: translateX(250%);');
    expect(SFC_SOURCE).toContain('transform: translateX(100%);');
    expect(SFC_SOURCE).toContain('transform: translateX(-250%);');
    expect(SFC_SOURCE).toContain('opacity: var(--_progress-bar-pulse-floor);');
  });

  it('样式包裹在 @layer astryx-base、非 scoped、无 !important', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base {');
    expect(SFC_SOURCE).not.toMatch(/<style[^>]*\bscoped\b/);
    expect(SFC_SOURCE).not.toContain('!important');
  });
});

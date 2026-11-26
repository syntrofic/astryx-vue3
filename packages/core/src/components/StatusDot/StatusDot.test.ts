// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file StatusDot.test.ts
 * @output StatusDot 的 SSR 冒烟 + 全变体 data-* + 脉冲/reduced-motion +
 *   tooltip 锚点结构 + 图标 + attrs/xstyle + 样式契约
 * @position 契约 §7：SSR 不抛错、稳定类/data-*、每个枚举值、关键 a11y。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/StatusDot/StatusDot.test.ts`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import StatusDot from './StatusDot.vue';
import type {StatusDotVariant} from './StatusDot.types';
import {STATUS_DOT_VARIANTS} from './StatusDot.fixtures';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/StatusDot/StatusDot.vue'),
  'utf8',
);

async function renderSsr(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({render: () => h(StatusDot, props as never)});
  return renderToString(app);
}

describe('StatusDot — SSR 结构与 a11y', () => {
  it('默认渲染：role="img" + aria-label + 稳定类 + data-variant，无 tooltip 包裹', async () => {
    const html = await renderSsr({variant: 'success', label: 'Online'});
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Online"');
    expect(html).toContain('class="astryx-status-dot"');
    expect(html).toContain('data-variant="success"');
    expect(html).not.toContain('astryx-status-dot__tooltip-anchor');
  });

  it.each(STATUS_DOT_VARIANTS)('variant="%s" → data-variant 逐字符反射', async (variant: StatusDotVariant) => {
    const html = await renderSsr({variant, label: 'S'});
    expect(html).toContain(`data-variant="${variant}"`);
  });

  it('isPulsing → 内部修饰类；reduced-motion 在样式里关闭动画', async () => {
    const html = await renderSsr({variant: 'warning', label: 'Away', isPulsing: true});
    expect(html).toContain('astryx-status-dot--pulsing');
    expect(SFC_SOURCE).toContain('@media (prefers-reduced-motion: reduce)');
    expect(SFC_SOURCE).toContain('animation-name: none;');
    expect(SFC_SOURCE).toContain('animation-duration: 2s;');
    expect(SFC_SOURCE).toContain('animation-timing-function: ease-in-out;');
    expect(SFC_SOURCE).toContain('animation-iteration-count: infinite;');
  });

  it('字符串 icon 渲染在 aria-hidden 的内部包裹中（官方 styles.icon）', async () => {
    const html = await renderSsr({variant: 'success', label: 'Verified', icon: '✓'});
    const dom = new DOMParser().parseFromString(html, 'text/html');
    const icon = dom.querySelector('.astryx-status-dot__icon');
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
    expect(icon?.textContent).toBe('✓');
  });

  it('tooltip 分支：复用 Tooltip 的元素触发器包裹（display:contents 锚点），点仍带 a11y 名', async () => {
    const html = await renderSsr({variant: 'accent', label: 'Live', tooltip: 'Live now'});
    expect(html).toContain('astryx-tooltip__wrapper');
    expect(html).toContain('aria-label="Live"');
    // Tooltip 的浮层在 SSR 不展开
    expect(html).not.toContain('role="tooltip"');
  });
});

describe('StatusDot — attrs / xstyle / 响应式', () => {
  it('class / aria-* / data-* / 原生事件透传并合并', async () => {
    const onClick = vi.fn();
    const wrapper = mount(StatusDot, {
      props: {variant: 'success', label: 'Online'},
      attrs: {
        class: 'consumer',
        'data-testid': 'dot',
        'aria-describedby': 'help',
        onClick,
      },
    });
    const root = wrapper.element as HTMLElement;
    expect(root.classList.contains('astryx-status-dot')).toBe(true);
    expect(root.classList.contains('consumer')).toBe(true);
    expect(root.getAttribute('data-testid')).toBe('dot');
    expect(root.getAttribute('aria-describedby')).toBe('help');
    await wrapper.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('xstyle 合并进根元素内联样式', () => {
    const wrapper = mount(StatusDot, {
      props: {variant: 'neutral', label: 'Idle', xstyle: {marginInlineEnd: '4px'}},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.style.getPropertyValue('margin-inline-end')).toBe('4px');
  });

  it('variant / isPulsing 响应式更新', async () => {
    const wrapper = mount(StatusDot, {props: {variant: 'success', label: 'S'}});
    await wrapper.setProps({variant: 'error', isPulsing: true});
    expect(wrapper.attributes('data-variant')).toBe('error');
    expect(wrapper.classes()).toContain('astryx-status-dot--pulsing');
  });
});

describe('StatusDot — 样式契约（SFC <style> 字符串）', () => {
  it('官方 base/icon/5 变体声明逐条复刻', () => {
    for (const declaration of [
      'display: inline-flex;',
      'align-items: center;',
      'justify-content: center;',
      'border-radius: 50%;',
      'flex-shrink: 0;',
      'width: 8px;',
      'height: 8px;',
      'line-height: 0;',
      'background-color: var(--color-icon-success);',
      'background-color: var(--color-icon-warning);',
      'background-color: var(--color-icon-error);',
      'background-color: var(--color-accent);',
      'background-color: var(--color-icon-secondary);',
      'color: var(--color-background-surface);',
      'color: var(--color-on-accent);',
    ]) {
      expect(SFC_SOURCE).toContain(declaration);
    }
  });

  it('pulse keyframes 逐帧照抄官方（1 → 0.5 → 1）', () => {
    expect(SFC_SOURCE).toContain('@keyframes status-dot-pulse {');
    expect(SFC_SOURCE).toContain('opacity: 0.5;');
  });

  it('样式包裹在 @layer astryx-base、非 scoped、无 !important', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base {');
    expect(SFC_SOURCE).not.toMatch(/<style[^>]*\bscoped\b/);
    expect(SFC_SOURCE).not.toContain('!important');
  });
});

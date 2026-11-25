// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file FieldStatus.test.ts
 * @output FieldStatus 的 SSR 冒烟 + type/variant 枚举 + detached 图标结构 +
 *   live region 播报 + attrs 透传 + 样式契约断言
 * @position 契约 §7：SSR 不抛错、稳定类/data-*、每个枚举值、关键交互。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/FieldStatus/FieldStatus.test.ts`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import FieldStatus from './FieldStatus.vue';
import type {FieldStatusVariant} from './FieldStatus.types';
import type {InputStatusType} from '../Field/types';
import {__resetLiveRegionsForTest} from '../../composables';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/FieldStatus/FieldStatus.vue'),
  'utf8',
);
const ANIMATION_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/FieldStatus/entryAnimation.css'),
  'utf8',
);

async function renderSsr(props: {
  type: InputStatusType;
  message: string;
  variant?: FieldStatusVariant;
  id?: string;
}): Promise<string> {
  const app = createSSRApp({render: () => h(FieldStatus, props)});
  return renderToString(app);
}

afterEach(() => {
  __resetLiveRegionsForTest();
});

describe('FieldStatus — SSR 结构与 data 属性', () => {
  it('默认 attached：astryx-field-status + data-type + data-variant，且无图标', async () => {
    const html = await renderSsr({type: 'error', message: 'This field is required'});
    expect(html).toContain('class="astryx-field-status"');
    expect(html).toContain('data-type="error"');
    expect(html).toContain('data-variant="attached"');
    expect(html).toContain('This field is required');
    // attached 不渲染图标（状态图形在上方输入框上）
    expect(html).not.toContain('astryx-icon');
    expect(html).not.toContain('astryx-field-status-icon');
  });

  it.each<[InputStatusType]>([['warning'], ['error'], ['success']])(
    'type=%s → data-type 逐字符一致',
    async type => {
      const html = await renderSsr({type, message: 'msg'});
      expect(html).toContain(`data-type="${type}"`);
    },
  );

  it('detached：content/icon 包裹 + 状态图标带 data-type 与稳定 target 类', async () => {
    const html = await renderSsr({
      type: 'warning',
      message: 'warn',
      variant: 'detached',
    });
    expect(html).toContain('data-variant="detached"');
    expect(html).toContain('astryx-field-status__content');
    expect(html).toContain('astryx-field-status__icon');
    expect(html).toContain('astryx-field-status-icon');
    // Icon 组件本体：稳定类 astryx-icon + aria-hidden（无 label）
    expect(html).toContain('astryx-icon');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('data-size="sm"');
    expect(html).toContain('data-color="inherit"');
    expect(html).toContain('warn');
  });

  it('id 透传到根元素（Field 的 status.messageID 连线用）', async () => {
    const html = await renderSsr({
      type: 'error',
      message: 'bad',
      id: 'email-status',
    });
    expect(html).toContain('id="email-status"');
  });

  it('deprecated tooltip variant 仍渲染普通消息框（官方同行为）', async () => {
    const html = await renderSsr({
      type: 'error',
      message: 'deprecated',
      variant: 'tooltip',
    });
    expect(html).toContain('data-variant="tooltip"');
    expect(html).not.toContain('astryx-field-status-icon');
  });
});

describe('FieldStatus — 播报（常驻 live region）', () => {
  it('error 挂载时写入 assertive live region', async () => {
    const wrapper = mount(FieldStatus, {
      props: {type: 'error', message: 'This field is required'},
      attachTo: document.body,
    });
    await vi.waitFor(() => {
      const region = document.querySelector(
        '[data-astryx-live-region="assertive"]',
      );
      expect(region?.textContent).toContain('This field is required');
    });
    wrapper.unmount();
  });

  it('warning 挂载时写入 polite live region', async () => {
    const wrapper = mount(FieldStatus, {
      props: {type: 'warning', message: 'Careful'},
      attachTo: document.body,
    });
    await vi.waitFor(() => {
      const region = document.querySelector(
        '[data-astryx-live-region="polite"]',
      );
      expect(region?.textContent).toContain('Careful');
    });
    wrapper.unmount();
  });

  it('消息变化后重新播报', async () => {
    const wrapper = mount(FieldStatus, {
      props: {type: 'error', message: 'first'},
      attachTo: document.body,
    });
    await wrapper.setProps({message: 'second'});
    await vi.waitFor(() => {
      const region = document.querySelector(
        '[data-astryx-live-region="assertive"]',
      );
      expect(region?.textContent).toContain('second');
    });
    wrapper.unmount();
  });
});

describe('FieldStatus — attrs 透传', () => {
  it('aria-* / data-* / 原生事件透传到根元素并与稳定类合并', async () => {
    const onClick = vi.fn();
    const wrapper = mount(FieldStatus, {
      props: {type: 'error', message: 'bad'},
      attrs: {
        'aria-live': 'polite',
        'data-testid': 'status',
        onClick,
      },
    });
    const root = wrapper.element as HTMLElement;
    expect(root.classList.contains('astryx-field-status')).toBe(true);
    expect(root.getAttribute('aria-live')).toBe('polite');
    expect(root.getAttribute('data-testid')).toBe('status');
    await wrapper.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('xstyle 合并进根元素内联样式', async () => {
    const wrapper = mount(FieldStatus, {
      props: {type: 'error', message: 'bad', xstyle: {marginTop: '4px'}},
    });
    expect((wrapper.element as HTMLElement).style.marginTop).toBe('4px');
  });
});

describe('FieldStatus — 样式契约（SFC <style> 字符串）', () => {
  it('逐条复刻官方声明（base/attached/detached/detachedContent/detachedIcon/colorStyles）', () => {
    for (const declaration of [
      'font-family: var(--font-family-body);',
      'font-size: var(--text-supporting-size);',
      'line-height: var(--text-supporting-leading);',
      'overflow-wrap: anywhere;',
      '--_astryx-text-overflow-wrap: anywhere;',
      'outline-width: 1px;',
      'outline-style: solid;',
      'outline-color: CanvasText;',
      'outline-offset: -1px;',
      'margin-top: calc(-1 * var(--_field-status-overlap, var(--spacing-1-5)));',
      'pointer-events: none;',
      'margin-top: var(--spacing-1);',
      'border-radius: var(--radius-element);',
      'display: inline-flex;',
      'flex-shrink: 0;',
      "background-color: var(--color-warning-muted);",
      "background-color: var(--color-error-muted);",
      "background-color: var(--color-success-muted);",
    ]) {
      expect(SFC_SOURCE).toContain(declaration);
    }
  });

  it('入场动画：slideDown keyframes + reduced-motion 关闭（useEntryAnimation）', () => {
    // 动画声明来自独立 hero hook（不属 FieldStatus.tsx 的 stylex.create），单独成表
    // 并由 SFC 的 `@import` 引入：L3 不计为多余属性，Vite 构建时仍内联生效。
    expect(SFC_SOURCE).toContain("@import './entryAnimation.css';");
    expect(ANIMATION_SOURCE).toContain('@keyframes astryx-field-status-slide-down');
    expect(ANIMATION_SOURCE).toContain('animation-fill-mode: backwards;');
    expect(ANIMATION_SOURCE).toContain('@media (prefers-reduced-motion: reduce)');
    expect(ANIMATION_SOURCE).toContain('animation-name: none;');
    expect(ANIMATION_SOURCE).toContain('var(--duration-fast-max)');
    expect(ANIMATION_SOURCE).toContain('@layer astryx-base {');
  });

  it('样式包裹在 @layer astryx-base、非 scoped、无 !important', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base {');
    expect(SFC_SOURCE).not.toMatch(/<style[^>]*\bscoped\b/);
    expect(SFC_SOURCE).not.toContain('!important');
  });
});

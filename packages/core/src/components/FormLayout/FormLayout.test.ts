// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file FormLayout.test.ts
 * @output FormLayout 的 SSR 冒烟 + 方向变体 + attrs 透传 + 响应式断点/样式契约断言
 * @position 契约 §7：SSR 不抛错、稳定类/data-*、每个枚举值、样式字符串。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/FormLayout/FormLayout.test.ts`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import FormLayout from './FormLayout.vue';
import type {FormLayoutDirection} from './FormLayoutContext';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/FormLayout/FormLayout.vue'),
  'utf8',
);

async function renderSsr(
  props: {
    direction?: FormLayoutDirection;
    defaultOptionality?: 'optional' | 'required';
  } = {},
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(FormLayout, props, {
        default: () => [h('div', {key: 'a'}, 'First'), h('div', {key: 'b'}, 'Second')],
      }),
  });
  return renderToString(app);
}

describe('FormLayout — SSR 结构与 data 属性', () => {
  it('默认渲染：astryx-form-layout + data-direction=vertical（默认值也输出）', async () => {
    const html = await renderSsr();
    expect(html).toContain('class="astryx-form-layout"');
    expect(html).toContain('data-direction="vertical"');
    expect(html).toContain('First');
    expect(html).toContain('Second');
  });

  it.each<[FormLayoutDirection]>([
    ['vertical'],
    ['horizontal'],
    ['horizontal-labels'],
  ])('direction=%s → data-direction 逐字符一致', async direction => {
    const html = await renderSsr({direction});
    expect(html).toContain(`data-direction="${direction}"`);
  });

  it('渲染 <div> 而非 <form>（官方注释：表单提交是另一件事）', async () => {
    const html = await renderSsr();
    expect(html.startsWith('<div')).toBe(true);
    expect(html).not.toContain('<form');
  });

  it('defaultOptionality 不反射为 DOM 属性（只进 context）', async () => {
    const html = await renderSsr({defaultOptionality: 'required'});
    expect(html).not.toContain('default-optionality');
    expect(html).not.toContain('data-optionality');
  });

  it('空 children 渲染空容器', async () => {
    const app = createSSRApp({render: () => h(FormLayout)});
    const html = await renderToString(app);
    expect(html).toContain('astryx-form-layout');
  });
});

describe('FormLayout — attrs 透传（inheritAttrs 默认 true）', () => {
  it('class / style / id / aria-* / data-* 透传到根元素并与组件 class 合并', async () => {
    const wrapper = mount(FormLayout, {
      props: {},
      attrs: {
        class: 'consumer-form',
        style: 'margin-top: 4px',
        id: 'settings-form',
        'aria-label': 'Settings',
        'data-testid': 'form-layout',
      },
      slots: {default: () => h('div', 'field')},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.classList.contains('astryx-form-layout')).toBe(true);
    expect(root.classList.contains('consumer-form')).toBe(true);
    expect(root.id).toBe('settings-form');
    expect(root.getAttribute('aria-label')).toBe('Settings');
    expect(root.getAttribute('data-testid')).toBe('form-layout');
    expect(root.getAttribute('data-direction')).toBe('vertical');
    expect(root.style.marginTop).toBe('4px');
  });

  it('xstyle 合并进根元素内联样式', async () => {
    const wrapper = mount(FormLayout, {
      props: {xstyle: {padding: '8px'}},
    });
    expect((wrapper.element as HTMLElement).style.padding).toBe('8px');
  });

  it('direction 响应式更新时 data-direction 同步变化', async () => {
    const wrapper = mount(FormLayout, {props: {direction: 'vertical'}});
    const root = wrapper.element as HTMLElement;
    expect(root.getAttribute('data-direction')).toBe('vertical');
    await wrapper.setProps({direction: 'horizontal-labels'});
    expect(root.getAttribute('data-direction')).toBe('horizontal-labels');
  });
});

describe('FormLayout — 样式契约（SFC <style> 字符串）', () => {
  it('逐条复刻官方 StyleX 声明（base/horizontal/horizontalLabels）', () => {
    expect(SFC_SOURCE).toContain('display: flex;');
    expect(SFC_SOURCE).toContain('flex-direction: column;');
    expect(SFC_SOURCE).toContain('gap: var(--spacing-4);');
    expect(SFC_SOURCE).toContain('grid-auto-flow: column;');
    expect(SFC_SOURCE).toContain('grid-auto-columns: 1fr;');
    expect(SFC_SOURCE).toContain('grid-template-columns: auto 1fr;');
    expect(SFC_SOURCE).toContain('gap: var(--spacing-3) var(--spacing-4);');
    expect(SFC_SOURCE).toContain('align-items: start;');
    expect(SFC_SOURCE).toContain('align-items: stretch;');
  });

  it('官方断点 max-width: 480px 原样保留（HORIZONTAL_LABELS_COLLAPSE）', () => {
    expect(SFC_SOURCE).toContain('@media (max-width: 480px)');
  });

  it('样式包裹在 @layer astryx-base、非 scoped、无 !important', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base {');
    expect(SFC_SOURCE).not.toMatch(/<style[^>]*\bscoped\b/);
    expect(SFC_SOURCE).not.toContain('!important');
  });
});

// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Badge.test.ts
 * @output Badge 的 SSR 冒烟 + 全变体 data-* + title/dir + 插槽 + attrs 透传 + 样式契约
 * @position 契约 §7：SSR 不抛错、稳定类/data-*、每个枚举值、关键 DOM 契约。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Badge/Badge.test.ts`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import type {VNodeChild} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import Badge from './Badge.vue';
import type {BadgeVariant} from './Badge.types';
import {BADGE_VARIANTS} from './Badge.fixtures';

// vitest 的 import.meta.url 不是 file: scheme，这里按仓库根解析 SFC 路径
const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/Badge/Badge.vue'),
  'utf8',
);

/** 去掉 Vue SSR 的插槽/片段注释标记，便于做逐字符断言。 */
function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(
  props: Record<string, unknown>,
  slotContent?: VNodeChild,
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(
        Badge,
        props,
        slotContent === undefined ? undefined : {default: () => slotContent},
      ),
  });
  return stripComments(await renderToString(app));
}

describe('Badge — SSR 结构与 data 属性', () => {
  it('默认渲染：稳定类 + data-variant="neutral" + title + dir="ltr" 标签', async () => {
    const html = await renderSsr({label: 'Active'});
    expect(html).toContain('class="astryx-badge astryx-badge--has-label"');
    expect(html).toContain('data-variant="neutral"');
    expect(html).toContain('title="Active"');
    expect(html).toContain('dir="ltr">Active</span>');
  });

  it.each(BADGE_VARIANTS)('variant="%s" → data-variant 逐字符反射', async (variant: BadgeVariant) => {
    const html = await renderSsr({label: 'Label', variant});
    expect(html).toContain(`data-variant="${variant}"`);
  });

  it('数字标签：title 为字符串，内容按文本渲染', async () => {
    const html = await renderSsr({label: 3, variant: 'error'});
    expect(html).toContain('title="3"');
    expect(html).toMatch(/astryx-badge__label[^>]*>3<\/span>/);
  });

  it('空标签：不输出 title、不加撑高修饰类', async () => {
    const html = await renderSsr({label: '', variant: 'info'});
    expect(html).not.toContain('title=');
    expect(html).not.toContain('astryx-badge--has-label');
  });

  it('按单向标签设置方向，双向混排继承容器方向', async () => {
    expect(await renderSsr({label: '+3'})).toContain('dir="ltr"');
    expect(await renderSsr({label: '@alice'})).toContain('dir="ltr"');
    const rtl = await renderSsr({label: 'مرحبا'});
    expect(rtl).toContain('dir="rtl"');
    expect(await renderSsr({label: 'Report שלום'})).not.toContain('dir=');
    expect(rtl).toContain('>مرحبا</span>');
  });

  it('icon 渲染在标签之前（官方无包裹元素）', async () => {
    const html = await renderSsr({label: 'Done', icon: '✓'});
    const iconIndex = html.indexOf('✓');
    const labelIndex = html.indexOf('astryx-badge__label');
    expect(iconIndex).toBeGreaterThan(-1);
    expect(labelIndex).toBeGreaterThan(iconIndex);
  });

  it('null 标签视为空（官方 isRenderable）', async () => {
    const html = await renderSsr({label: null});
    expect(html).not.toContain('title=');
    expect(html).not.toContain('astryx-badge--has-label');
  });

  it('hydrates a text badge whose optional icon is absent', async () => {
    const render = () => h(Badge, {label: 'Active'});
    const host = document.createElement('div');
    host.innerHTML = await renderToString(createSSRApp({render}));
    const label = host.querySelector('.astryx-badge__label');
    const app = createSSRApp({render});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      app.mount(host);
      expect(host.querySelector('.astryx-badge__label')).toBe(label);
      expect(label?.textContent).toBe('Active');
      expect(warn.mock.calls.flat().join(' ')).not.toMatch(/hydration.*mismatch/iu);
    } finally {
      app.unmount();
      warn.mockRestore();
    }
  });
});

describe('Badge — 插槽与 attrs 透传', () => {
  it('默认插槽作为富标签：不写 title / dir（官方只处理标量标签）', async () => {
    const html = await renderSsr({variant: 'purple'}, 'Engineering');
    expect(html).toContain('>Engineering</span>');
    expect(html).not.toContain('title=');
    expect(html).not.toContain('dir=');
  });

  it('icon 命名插槽优先于 icon prop', async () => {
    const app = createSSRApp({
      render: () =>
        h(
          Badge,
          {label: 'Both', icon: 'prop-icon'},
          {icon: () => h('i', {class: 'consumer-icon'}, 'slot-icon')},
        ),
    });
    const html = stripComments(await renderToString(app));
    expect(html).toContain('slot-icon');
    expect(html).not.toContain('prop-icon');
  });

  it('class / style / aria-* / data-* / 原生事件透传到根元素并与组件 class 合并', async () => {
    const onClick = vi.fn();
    const wrapper = mount(Badge, {
      props: {label: 'X'},
      attrs: {
        class: 'consumer-class',
        style: 'margin-bottom: 8px',
        'aria-label': 'badge',
        'data-testid': 'badge',
        onClick,
      },
    });
    const root = wrapper.element as HTMLElement;
    expect(root.classList.contains('astryx-badge')).toBe(true);
    expect(root.classList.contains('consumer-class')).toBe(true);
    expect(root.getAttribute('aria-label')).toBe('badge');
    expect(root.getAttribute('data-testid')).toBe('badge');
    expect(root.style.getPropertyValue('margin-bottom')).toBe('8px');
    await wrapper.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('xstyle 合并进根元素内联样式（后者覆盖前者）', () => {
    const wrapper = mount(Badge, {
      props: {label: 'X', xstyle: [{marginTop: '4px'}, {marginTop: '6px'}]},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.style.getPropertyValue('margin-top')).toBe('6px');
  });

  it('variant 响应式更新时 data-variant 同步变化', async () => {
    const wrapper = mount(Badge, {props: {label: 'X'}});
    expect(wrapper.attributes('data-variant')).toBe('neutral');
    await wrapper.setProps({variant: 'success'});
    expect(wrapper.attributes('data-variant')).toBe('success');
  });
});

describe('Badge — 样式契约（SFC <style> 字符串）', () => {
  it('14 个内置变体的 data-variant 选择器逐项存在', () => {
    for (const variant of BADGE_VARIANTS) {
      expect(SFC_SOURCE).toContain(`.astryx-badge[data-variant='${variant}']`);
    }
  });

  it('官方 base / grows / label 声明逐条复刻', () => {
    for (const declaration of [
      'display: inline-flex;',
      'align-items: center;',
      'justify-content: center;',
      'gap: var(--spacing-1);',
      'height: var(--spacing-5);',
      'padding-block: 0;',
      'padding-inline: var(--spacing-2);',
      'border-radius: var(--radius-full);',
      'font-family: inherit;',
      'font-size: var(--text-supporting-size);',
      'line-height: var(--text-supporting-leading);',
      'font-weight: var(--font-weight-medium);',
      'white-space: nowrap;',
      'width: fit-content;',
      'max-width: 100%;',
      'min-width: 0;',
      'min-height: 1lh;',
      'overflow: hidden;',
      'text-overflow: ellipsis;',
      'unicode-bidi: isolate;',
    ]) {
      expect(SFC_SOURCE).toContain(declaration);
    }
  });

  it('样式包裹在 @layer astryx-base、非 scoped、无 !important', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base {');
    expect(SFC_SOURCE).not.toMatch(/<style[^>]*\bscoped\b/);
    expect(SFC_SOURCE).not.toContain('!important');
  });
});

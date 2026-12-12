// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file InputGroupText.test.ts
 * @output InputGroupText 的 SSR 结构（成员标记 / 稳定类 / dir=ltr 分支）+
 *   xstyle 合并 + 样式契约断言
 * @position 契约 §7：SSR 不抛错、运行时属性逐字符一致、方向判定分支。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/InputGroup/InputGroupText.test.ts`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import type {VNodeChild} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import InputGroupText from './InputGroupText.vue';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/InputGroup/InputGroupText.vue'),
  'utf8',
);

async function renderSsr(slotContent: VNodeChild): Promise<string> {
  const app = createSSRApp({
    render: () => h(InputGroupText, null, {default: () => slotContent}),
  });
  const html = await renderToString(app);
  // 去掉 Vue 的片段/注释标记，便于断言元素结构
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

describe('InputGroupText — SSR 结构与方向判定', () => {
  it('运行时属性 data-astryx-input-group-item="" 与稳定类逐字符一致', async () => {
    const html = await renderSsr('$');
    // Vue SSR 对空字符串 attribute 输出无值形态；DOM 语义与官方 `=""` 相同
    expect(html).toMatch(/data-astryx-input-group-item(="")?/);
    expect(html).toContain('class="astryx-input-group-text"');
  });

  it('纯文本无 RTL → <span dir="ltr"> 包裹（unicode-bidi isolate 语义）', async () => {
    const html = await renderSsr('https://');
    expect(html).toContain('<span dir="ltr" class="astryx-text__page-align">https://</span>');
  });

  it('纯文本含 RTL → 不加 dir（保留页面方向）', async () => {
    const html = await renderSsr('مرحبا');
    expect(html).not.toContain('dir=');
    expect(html).toContain('مرحبا');
  });

  it('纯数字文本 → dir=ltr', async () => {
    const html = await renderSsr('123');
    expect(html).toContain('<span dir="ltr" class="astryx-text__page-align">123</span>');
  });

  it('富节点（元素）→ 不加 dir（方向由调用方标注）', async () => {
    const html = await renderSsr(h('span', null, 'rich'));
    expect(html).not.toContain('dir=');
    expect(html).toContain('<span>rich</span>');
  });
});

describe('InputGroupText — attrs / xstyle', () => {
  it('class / data-* 透传到单元格，xstyle 合并进内联样式', () => {
    const wrapper = mount(InputGroupText, {
      props: {xstyle: {paddingLeft: '4px'}},
      attrs: {class: 'consumer-addon', 'data-testid': 'addon'},
      slots: {default: () => '$'},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.classList.contains('astryx-input-group-text')).toBe(true);
    expect(root.classList.contains('consumer-addon')).toBe(true);
    expect(root.getAttribute('data-astryx-input-group-item')).toBe('');
    expect(root.getAttribute('data-testid')).toBe('addon');
    expect(root.style.paddingLeft).toBe('4px');
  });
});

describe('InputGroupText — 样式契约', () => {
  it('官方 styles.text 声明齐全，样式包裹在 @layer astryx-base、非 scoped', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base {');
    expect(SFC_SOURCE).not.toMatch(/<style[^>]*\bscoped\b/);
    expect(SFC_SOURCE).not.toContain('!important');
    for (const declaration of [
      'padding-inline: var(--spacing-2);',
      'background-color: var(--color-background-muted);',
      'unicode-bidi: isolate;',
      'white-space: nowrap;',
      'border-style: solid;',
      'border-color: var(--color-border-control);',
      'margin-inline-start: calc(-1 * var(--border-width));',
      'border-start-start-radius: var(--radius-element);',
      'border-start-end-radius: var(--radius-element);',
    ]) {
      expect(SFC_SOURCE).toContain(declaration);
    }
  });
});

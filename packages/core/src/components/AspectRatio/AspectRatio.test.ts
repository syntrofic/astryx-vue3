// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file AspectRatio.test.ts
 * @output AspectRatio 的 SSR 冒烟 + 变体 + attrs 透传 + 样式契约断言
 * @position 契约 §7：SSR 不抛错、稳定类/data-*、每个枚举值、样式字符串。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/AspectRatio/AspectRatio.test.ts`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import type {VNodeChild} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import AspectRatio from './AspectRatio.vue';
import type {AspectRatioFit, AspectRatioShape} from './AspectRatio.types';

// vitest 的 import.meta.url 不是 file: scheme，这里按仓库根解析 SFC 路径
const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/AspectRatio/AspectRatio.vue'),
  'utf8',
);

async function renderSsr(
  props: {ratio: number; shape?: AspectRatioShape; fit?: AspectRatioFit},
  slotContent: VNodeChild = 'content',
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(AspectRatio, props, {
        default: () => slotContent,
      }),
  });
  return renderToString(app);
}

describe('AspectRatio — SSR 结构与 data 属性', () => {
  it('默认渲染：稳定类 + data-shape=rectangle + CSS 变量比值，且 ratio 不泄漏为 DOM 属性', async () => {
    const html = await renderSsr({ratio: 16 / 9});
    expect(html).toContain('class="astryx-aspect-ratio"');
    expect(html).toContain('data-shape="rectangle"');
    expect(html).toContain('--astryx-aspect-ratio:1.7777777777777777');
    expect(html).not.toContain('ratio=');
    expect(html).toContain('astryx-aspect-ratio__child');
    // 未传 fit 时子元素不输出 override 属性（官方一致）
    expect(html).not.toContain('data-astryx-aspect-ratio-override');
    expect(html).toContain('content');
  });

  it('shape="ellipse" → data-shape="ellipse"（主题面由 data 属性驱动）', async () => {
    const html = await renderSsr({ratio: 1, shape: 'ellipse'});
    expect(html).toContain('data-shape="ellipse"');
    expect(html).toContain('--astryx-aspect-ratio:1');
  });

  it.each<[AspectRatioFit]>([['cover'], ['contain'], ['center']])(
    'fit=%s → 子元素 data-astryx-aspect-ratio-override 逐字符一致',
    async fit => {
      const html = await renderSsr({ratio: 16 / 9, fit});
      expect(html).toContain(`data-astryx-aspect-ratio-override="${fit}"`);
    },
  );

  it('ratio 变化写入 CSS 变量（不是内联 aspect-ratio，消费者可覆写）', async () => {
    const html = await renderSsr({ratio: 3 / 2});
    const styleAttr = html.match(/style="([^"]*)"/)?.[1] ?? '';
    expect(styleAttr).toContain('--astryx-aspect-ratio:1.5');
    // 只允许作为自定义属性（--astryx-aspect-ratio）出现，不允许裸的 aspect-ratio 内联声明
    expect(styleAttr).not.toMatch(/(^|;)\s*aspect-ratio\s*:/);
  });

  it('插槽内容渲染在内层子元素中（位置与官方 DOM 一致）', async () => {
    const html = await renderSsr({ratio: 1}, 'slot text');
    const childIndex = html.indexOf('astryx-aspect-ratio__child');
    const textIndex = html.indexOf('slot text');
    expect(childIndex).toBeGreaterThan(-1);
    expect(textIndex).toBeGreaterThan(childIndex);
  });
});

describe('AspectRatio — attrs 透传（inheritAttrs 默认 true）', () => {
  it('class / style / aria-* / data-* / 原生事件透传到根元素并与组件 class 合并', async () => {
    const onClick = vi.fn();
    const wrapper = mount(AspectRatio, {
      props: {ratio: 1},
      attrs: {
        class: 'consumer-class',
        style: 'margin-bottom: 8px',
        'aria-label': 'avatar ratio box',
        'data-testid': 'aspect-ratio',
        onClick,
      },
      slots: {default: 'content'},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.classList.contains('astryx-aspect-ratio')).toBe(true);
    expect(root.classList.contains('consumer-class')).toBe(true);
    expect(root.getAttribute('aria-label')).toBe('avatar ratio box');
    expect(root.getAttribute('data-testid')).toBe('aspect-ratio');
    expect(root.style.getPropertyValue('--astryx-aspect-ratio')).toBe('1');
    expect(root.style.getPropertyValue('margin-bottom')).toBe('8px');
    await wrapper.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('xstyle 合并进根元素内联样式（后者覆盖前者）', async () => {
    const wrapper = mount(AspectRatio, {
      props: {ratio: 1, xstyle: {marginTop: '4px'}},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.style.getPropertyValue('--astryx-aspect-ratio')).toBe('1');
    expect(root.style.getPropertyValue('margin-top')).toBe('4px');
  });

  it('ratio 响应式更新时 CSS 变量同步变化', async () => {
    const wrapper = mount(AspectRatio, {props: {ratio: 1}});
    const root = wrapper.element as HTMLElement;
    expect(root.style.getPropertyValue('--astryx-aspect-ratio')).toBe('1');
    await wrapper.setProps({ratio: 16 / 9});
    expect(root.style.getPropertyValue('--astryx-aspect-ratio')).toBe(
      String(16 / 9),
    );
  });
});

describe('AspectRatio — 样式契约（SFC <style> 字符串）', () => {
  it('声明按 ADR-4 使用 CSS 变量 + 类规则，且未被内联 aspect-ratio 顶掉', () => {
    expect(SFC_SOURCE).toContain('aspect-ratio: var(--astryx-aspect-ratio);');
    expect(SFC_SOURCE).not.toMatch(/style="aspect-ratio/);
  });

  it('样式包裹在 @layer astryx-base、非 scoped、无 !important', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base {');
    expect(SFC_SOURCE).not.toMatch(/<style[^>]*\bscoped\b/);
    expect(SFC_SOURCE).not.toContain('!important');
  });

  it('逐条复刻官方 StyleX 声明（container/ellipse/child/center/fill/cover/contain）', () => {
    for (const declaration of [
      'position: relative;',
      'width: 100%;',
      'overflow: clip;',
      'min-height: 0;',
      'flex-shrink: 0;',
      "[data-shape='ellipse']",
      'border-radius: 50%;',
      'position: absolute;',
      'inset-inline-start: 0;',
      'display: flex;',
      'align-items: center;',
      'justify-content: center;',
      'object-fit: cover;',
      'object-fit: contain;',
    ]) {
      expect(SFC_SOURCE).toContain(declaration);
    }
    // StyleX 的子选择器逃生舱 → 直接子元素（契约 §3.5）
    expect(SFC_SOURCE).toContain("data-astryx-aspect-ratio-override='cover'] > *");
    expect(SFC_SOURCE).toContain(
      "data-astryx-aspect-ratio-override='contain'] > :is(img, video)",
    );
  });
});

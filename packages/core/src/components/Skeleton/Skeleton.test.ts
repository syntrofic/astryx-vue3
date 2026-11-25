// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Skeleton.test.ts
 * @output Skeleton 的 SSR 冒烟 + 内联尺寸变量 + 圆角刻度 + attrs/xstyle + 样式契约
 * @position 契约 §7：SSR 不抛错、稳定类、动态值形态（ADR-4）、每个枚举值、动画 keyframes。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Skeleton/Skeleton.test.ts`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import Skeleton from './Skeleton.vue';
import type {SkeletonRadius} from './Skeleton.types';
import {SKELETON_RADII} from './Skeleton.fixtures';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/Skeleton/Skeleton.vue'),
  'utf8',
);

async function renderSsr(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({render: () => h(Skeleton, props)});
  return renderToString(app);
}

function styleOf(html: string): string {
  return html.match(/style="([^"]*)"/)?.[1] ?? '';
}

describe('Skeleton — SSR 结构与动态值形态', () => {
  it('默认渲染：稳定类 + aria-hidden + 三个内联 CSS 变量（100% / 100% / 1000ms）', async () => {
    const html = await renderSsr();
    expect(html).toContain('class="astryx-skeleton');
    expect(html).toContain('aria-hidden="true"');
    const style = styleOf(html);
    expect(style).toContain('--astryx-skeleton-width:100%');
    expect(style).toContain('--astryx-skeleton-height:100%');
    expect(style).toContain('--astryx-skeleton-animation-delay:1000ms');
    // 官方不反射 data-*
    expect(html).not.toContain('data-radius');
  });

  it('数字尺寸补 px，字符串尺寸原样；index 交错 = 1000 + 100 × index', async () => {
    const html = await renderSsr({width: 200, height: '1rem', index: 2});
    const style = styleOf(html);
    expect(style).toContain('--astryx-skeleton-width:200px');
    expect(style).toContain('--astryx-skeleton-height:1rem');
    expect(style).toContain('--astryx-skeleton-animation-delay:1200ms');
  });

  it.each(SKELETON_RADII)('radius=%s → 内部圆角修饰类', async (radius: SkeletonRadius) => {
    const html = await renderSsr({radius});
    expect(html).toContain(`astryx-skeleton--radius-${String(radius)}`);
  });

  it('默认 radius=3（官方 @default 3）', async () => {
    expect(await renderSsr()).toContain('astryx-skeleton--radius-3');
  });
});

describe('Skeleton — attrs / xstyle / 响应式', () => {
  it('data-testid / class / aria-* / 原生事件透传', async () => {
    const onClick = vi.fn();
    const wrapper = mount(Skeleton, {
      attrs: {
        class: 'consumer',
        'data-testid': 'skeleton',
        onClick,
      },
    });
    const root = wrapper.element as HTMLElement;
    expect(root.classList.contains('astryx-skeleton')).toBe(true);
    expect(root.classList.contains('consumer')).toBe(true);
    expect(root.getAttribute('data-testid')).toBe('skeleton');
    await wrapper.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('xstyle 合并进根元素内联样式（后者覆盖前者）', () => {
    const wrapper = mount(Skeleton, {
      props: {xstyle: [{marginTop: '4px'}, {marginTop: '6px'}]},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.style.getPropertyValue('--astryx-skeleton-width')).toBe('100%');
    expect(root.style.getPropertyValue('margin-top')).toBe('6px');
  });

  it('width/height/index 响应式更新时内联变量同步变化', async () => {
    const wrapper = mount(Skeleton, {props: {width: 100, height: 10}});
    const root = wrapper.element as HTMLElement;
    expect(root.style.getPropertyValue('--astryx-skeleton-width')).toBe('100px');
    await wrapper.setProps({width: 240, height: '2rem', index: 4});
    expect(root.style.getPropertyValue('--astryx-skeleton-width')).toBe('240px');
    expect(root.style.getPropertyValue('--astryx-skeleton-height')).toBe('2rem');
    expect(root.style.getPropertyValue('--astryx-skeleton-animation-delay')).toBe('1400ms');
  });
});

describe('Skeleton — 样式契约（SFC <style> 字符串）', () => {
  it('动态尺寸走「类规则 + 内联变量」形态（ADR-4）', () => {
    expect(SFC_SOURCE).toContain('width: var(--astryx-skeleton-width);');
    expect(SFC_SOURCE).toContain('height: var(--astryx-skeleton-height);');
    expect(SFC_SOURCE).toContain(
      'animation-delay: var(--astryx-skeleton-animation-delay);',
    );
  });

  it('官方 root/animate/radiusStyles 声明逐条复刻', () => {
    for (const declaration of [
      'background-color: var(--color-skeleton);',
      'opacity: 0.25;',
      'animation-direction: alternate;',
      'animation-duration: var(--_astryx-pre-tempo-duration-medium-max, var(--duration-medium-max));',
      'animation-iteration-count: infinite;',
      'animation-name: skeleton-fade;',
      'animation-timing-function: linear;',
      'border-radius: 0;',
      'border-radius: var(--radius-none);',
      'border-radius: var(--radius-inner);',
      'border-radius: var(--radius-element);',
      'border-radius: var(--radius-container);',
      'border-radius: var(--radius-full);',
      "background-color: color-mix(in srgb, var(--color-skeleton), var(--color-text-primary) 30%);",
      'background-color: GrayText;',
      'opacity: 1;',
      'animation-name: none;',
    ]) {
      expect(SFC_SOURCE).toContain(declaration);
    }
  });

  it('keyframes 逐帧照抄官方 skeletonFade（十级阶梯 + 0.01% 斜坡）', () => {
    expect(SFC_SOURCE).toContain('@keyframes skeleton-fade {');
    for (const stop of [
      '0%',
      '9.99%',
      '10%',
      '19.99%',
      '20%',
      '29.99%',
      '30%',
      '39.99%',
      '40%',
      '49.99%',
      '50%',
      '59.99%',
      '60%',
      '69.99%',
      '70%',
      '79.99%',
      '80%',
      '89.99%',
      '90%',
      '100%',
    ]) {
      expect(SFC_SOURCE).toContain(`    ${stop} {`);
    }
    for (const opacity of ['0.25', '0.325', '0.4', '0.475', '0.55', '0.625', '0.7', '0.775', '0.85', '0.925']) {
      expect(SFC_SOURCE).toContain(`opacity: ${opacity};`);
    }
  });

  it('样式包裹在 @layer astryx-base、非 scoped、无 !important', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base {');
    expect(SFC_SOURCE).not.toMatch(/<style[^>]*\bscoped\b/);
    expect(SFC_SOURCE).not.toContain('!important');
  });
});

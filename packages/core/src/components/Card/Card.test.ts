// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Card.test.ts
 * @output Card 的 SSR 冒烟 + 变体 + sizing + attrs/xstyle 透传 + 样式契约断言
 * @position 契约 §7：SSR 不抛错、稳定类/data-*、每个枚举值、条件分支、样式字符串。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Card`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import type {VNodeChild} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import Card from './Card.vue';
import LayoutHeader from '../Layout/LayoutHeader.vue';
import type {CardProps, CardVariant} from './Card.types';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/Card/Card.vue'),
  'utf8',
);
const CORNERS_CSS = readFileSync(
  join(process.cwd(), 'packages/core/src/components/Layout/containerCorners.css'),
  'utf8',
);
const CONTAINER_CSS = readFileSync(
  join(process.cwd(), 'packages/core/src/components/Card/container.css'),
  'utf8',
);

async function renderSsr(
  props: CardProps = {},
  slotContent: VNodeChild = 'content',
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(Card, props, {
        default: () => slotContent,
      }),
  });
  return renderToString(app);
}

describe('Card — SSR 结构与默认反射', () => {
  it('默认渲染：astryx-card + data-variant=default + data-elevation=none，主题默认 padding 类，无内联 style', async () => {
    const html = await renderSsr();
    expect(html).toContain('class="astryx-card astryx-card--padding-theme"');
    expect(html).toContain('data-variant="default"');
    expect(html).toContain('data-elevation="none"');
    expect(html).not.toContain('style=');
    expect(html).toContain('content');
  });

  it('publishes the card container to a nested layout header without an extra wrapper', async () => {
    const html = await renderSsr({}, h(LayoutHeader, {}, {default: () => 'Title'}));
    expect(html).toContain('data-container="card"');
    expect(html).toContain('Title');
  });

  it('插槽内容原样渲染在根元素内（官方 LayoutContainerScope 不渲染额外 DOM）', async () => {
    const html = await renderSsr({}, [
      h('span', {class: 'inner'}, 'A'),
      h('p', null, 'B'),
    ]);
    expect(html).toContain('<span class="inner">A</span><p>B</p>');
    // 官方 LayoutContainerScope 是 context provider，不渲染包裹元素
    expect(html.match(/<div/g)?.length).toBe(1);
  });
});

describe('Card — variant / elevation 反射', () => {
  const variants: CardVariant[] = [
    'default',
    'transparent',
    'muted',
    'blue',
    'cyan',
    'gray',
    'green',
    'orange',
    'pink',
    'purple',
    'red',
    'teal',
    'yellow',
  ];

  it.each(variants)('variant=%s → data-variant 逐字符一致', async variant => {
    const html = await renderSsr({variant});
    expect(html).toContain(`data-variant="${variant}"`);
  });

  it.each(['none', 'low', 'med', 'high'] as const)(
    'elevation=%s → data-elevation',
    async elevation => {
      const html = await renderSsr({elevation});
      expect(html).toContain(`data-elevation="${elevation}"`);
    },
  );
});

describe('Card — 内边距（主题默认 vs 显式 step）', () => {
  it.each([
    [0, 'astryx-card--padding-0'],
    [0.5, 'astryx-card--padding-0-5'],
    [1.5, 'astryx-card--padding-1-5'],
    [4, 'astryx-card--padding-4'],
    [10, 'astryx-card--padding-10'],
  ] as const)('padding=%s → %s', async (padding, className) => {
    const html = await renderSsr({padding});
    expect(html).toContain(`class="astryx-card ${className}"`);
    expect(html).not.toContain('astryx-card--padding-theme');
  });

  it('省略 padding → 主题默认变量集（不写 --spacing-* 令牌类）', async () => {
    const html = await renderSsr({});
    expect(html).toContain('astryx-card--padding-theme');
  });
});

describe('Card — sizing 动态样式（类 + 内联变量，ADR-4）', () => {
  it('width 数字 → 300px；字符串原样；height 固定高度附加 scrollable 类', async () => {
    const html = await renderSsr({width: 300, height: 'auto', maxWidth: '50%'});
    expect(html).toContain('astryx-card__width');
    expect(html).toContain('astryx-card__height');
    expect(html).toContain('astryx-card__max-width');
    expect(html).toContain('--astryx-card-width:300px');
    expect(html).toContain('--astryx-card-height:auto');
    expect(html).toContain('--astryx-card-max-width:50%');
    expect(html).not.toContain('astryx-card--scrollable');
    // sizing 不得作为普通 DOM 属性泄漏
    expect(html).not.toMatch(/\swidth="/);
  });

  it('height 为数字 → 固定高度，附加 scrollable 修饰类（overflow:auto）', async () => {
    const html = await renderSsr({height: 200});
    expect(html).toContain('astryx-card--scrollable');
    expect(html).toContain('--astryx-card-height:200px');
  });

  it('minHeight 数字 → px 变量', async () => {
    const html = await renderSsr({minHeight: 120});
    expect(html).toContain('--astryx-card-min-height:120px');
  });
});

describe('Card — attrs / xstyle 透传（ADR-5）', () => {
  it('class / id / style / aria-* / data-* / 原生事件透传到根元素', async () => {
    const onClick = vi.fn();
    const wrapper = mount(Card, {
      props: {variant: 'blue'},
      attrs: {
        class: 'consumer-class',
        id: 'my-card',
        style: 'margin-bottom: 8px',
        'aria-label': 'card',
        'data-testid': 'card',
        onClick,
      },
      slots: {default: 'content'},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.classList.contains('astryx-card')).toBe(true);
    expect(root.classList.contains('consumer-class')).toBe(true);
    expect(root.getAttribute('id')).toBe('my-card');
    expect(root.getAttribute('aria-label')).toBe('card');
    expect(root.getAttribute('data-testid')).toBe('card');
    expect(root.getAttribute('data-variant')).toBe('blue');
    expect(root.style.getPropertyValue('margin-bottom')).toBe('8px');
    await wrapper.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('xstyle 合并进根元素内联样式；调用方 style 覆盖 xstyle（官方顺序 xstyle → style）', async () => {
    const wrapper = mount(Card, {
      props: {xstyle: {marginTop: '4px', color: 'red'}},
      attrs: {style: 'color: blue'},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.style.getPropertyValue('margin-top')).toBe('4px');
    expect(root.style.getPropertyValue('color')).toBe('blue');
  });

  it('宽度变化时 CSS 变量同步更新', async () => {
    const wrapper = mount(Card, {props: {width: 100}});
    const root = wrapper.element as HTMLElement;
    expect(root.style.getPropertyValue('--astryx-card-width')).toBe('100px');
    await wrapper.setProps({width: '75%'});
    expect(root.style.getPropertyValue('--astryx-card-width')).toBe('75%');
  });

  it('ref 暴露根元素（defineExpose el）', () => {
    const wrapper = mount(Card, {slots: {default: 'x'}});
    const exposed = wrapper.vm as unknown as {el: HTMLElement};
    expect(exposed.el).toBe(wrapper.element);
  });
});

describe('Card — 样式契约（SFC <style> + container.css）', () => {
  it('样式包在 @layer astryx-base、非 scoped、无 !important', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base {');
    expect(SFC_SOURCE).not.toMatch(/<style[^>]*\bscoped\b/);
    expect(SFC_SOURCE).not.toContain('!important');
    expect(CONTAINER_CSS).toContain('@layer astryx-base {');
    expect(CONTAINER_CSS).not.toContain('!important');
  });

  it('官方 stylex.create 声明逐条存在（card/withBorder/corners/scrollable/variants/elevations）', () => {
    for (const declaration of [
      '--_card-radius: var(--radius-container);',
      'border-radius: var(--_card-radius);',
      'min-width: 0;',
      'overflow: clip;',
      'var(--_card-ring, 0 0 transparent), var(--_card-elevation, 0 0 transparent);',
      'border-width: var(--border-width);',
      'border-style: solid;',
      'border-color: var(--color-border);',
      'padding-inline-start: calc(var(--container-padding-inline-start) - var(--border-width));',
      'overflow: auto;',
      'background-color: var(--color-background-card);',
      'background-color: transparent;',
      'background-color: var(--color-background-muted);',
      'background-color: var(--color-background-blue);',
      'background-color: var(--color-background-yellow);',
      '--_card-elevation: var(--shadow-low);',
      '--_card-elevation: var(--shadow-med);',
      '--_card-elevation: var(--shadow-high);',
      'width: var(--astryx-card-width);',
      'height: var(--astryx-card-height);',
      'max-width: var(--astryx-card-max-width);',
      'min-height: var(--astryx-card-min-height);',
    ]) {
      expect(SFC_SOURCE).toContain(declaration);
    }
    // 圆角宿主变量（corners）
    expect(SFC_SOURCE).toContain(
      '--_container-radius: var(--_card-radius);',
    );
  });

  it('container.css 逐条复刻 Layout 共享模块的容器机制', () => {
    for (const declaration of [
      'box-sizing: border-box;',
      'padding-inline-start: var(--container-padding-inline-start);',
      '--layout-padding-own-outer-x: initial;',
      '--_container-bleed-block-start: 0px;',
      '--_container-bleed-block-start: var(--container-padding-block-start, 0px);',
    ]) {
      expect(CONTAINER_CSS).toContain(declaration);
    }
    expect(CORNERS_CSS).toContain('--container-corner-start-start: 0px;');
    expect(CORNERS_CSS).toContain('--_container-radius-top-left: initial;');
    expect(CORNERS_CSS).toContain('var(--_container-radius-start-start, var(--_container-radius-top-right, var(--_container-radius)))');
    expect(CORNERS_CSS).toContain(':has(> [data-container-corner]:first-child):not(:has(> * [data-container-corner]))');
    // 主题默认内边距链：--astryx-card-padding 逐级回退到 --spacing-4
    expect(CONTAINER_CSS).toContain(
      'var(--astryx-card-padding, var(--spacing-4))',
    );
    expect(CONTAINER_CSS).toContain('--astryx-card-padding-inline,');
    expect(CONTAINER_CSS).toContain('--astryx-card-padding-block-start,');
    // 显式 padding：11 个 spacing step 的变量集
    for (const suffix of ['0', '0-5', '1', '1-5', '2', '3', '4', '5', '6', '8', '10']) {
      expect(CONTAINER_CSS).toContain(`astryx-card--padding-${suffix} {`);
    }
    // 圆角 / 出血的 :has 子选择器
    expect(CONTAINER_CSS).toContain(':has(> [data-container-corner]:first-child)');
    expect(CONTAINER_CSS).toContain(':has(> [data-container-corner]:last-child)');
  });

  it('无硬编码颜色 / 无 CSS nesting 的 & 选择器', () => {
    expect(SFC_SOURCE).not.toMatch(
      /(?:^|\s)(?:color|background-color|border-color)\s*:\s*#[0-9a-fA-F]{3,8}/m,
    );
    expect(SFC_SOURCE).not.toMatch(/^\s*&/m);
  });
});

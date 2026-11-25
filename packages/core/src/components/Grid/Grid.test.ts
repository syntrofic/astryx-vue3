// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import Grid from './Grid.vue';
import GridSpan from './GridSpan.vue';

/** SSR 渲染辅助：返回 HTML 字符串。 */
async function ssr(props: Record<string, unknown> = {}, content = 'Content'): Promise<string> {
  const app = createSSRApp({
    render: () => h(Grid, props, {default: () => content}),
  });
  return renderToString(app);
}

/** 从 SSR HTML 中取根元素的 style 声明串（不做完整解析）。 */
function rootStyle(html: string): string {
  const match = /<div[^>]*\bstyle="([^"]*)"/.exec(html);
  return match?.[1] ?? '';
}

/** jsdom 的 style 序列化会在冒号后补空格；断言前归一化空白。 */
function styleOf(wrapper: {attributes: (name: string) => string | undefined}): string {
  return (wrapper.attributes('style') ?? '').replace(/:\s+/g, ':').trim();
}

describe('Grid', () => {
  it('SSR 冒烟：默认 div.astryx-grid + 动态列变量 1fr，无 data-*', async () => {
    const html = await ssr();
    expect(html).toContain('class="astryx-grid"');
    expect(html).toContain('Content');
    // 官方 SSR 实测：默认也输出 --x-gridTemplateColumns:1fr。
    expect(rootStyle(html)).toContain('--astryx-grid-template-columns:1fr');
    expect(html).not.toContain('data-columns');
    expect(html).not.toContain('data-gap');
    expect(html).not.toContain('data-align');
    expect(html).not.toContain('data-justify');
  });

  it('columns 数字 → data-columns + repeat(N, 1fr)；0/负数落默认 1fr 但 data-columns 仍反射', () => {
    const three = mount(Grid, {props: {columns: 3}});
    expect(three.attributes('data-columns')).toBe('3');
    expect(styleOf(three)).toContain(
      '--astryx-grid-template-columns:repeat(3, 1fr)',
    );

    const zero = mount(Grid, {props: {columns: 0}});
    expect(zero.attributes('data-columns')).toBe('0');
    expect(styleOf(zero)).toContain('--astryx-grid-template-columns:1fr');

    const negative = mount(Grid, {props: {columns: -2}});
    expect(negative.attributes('data-columns')).toBe('-2');
    expect(styleOf(negative)).toContain('--astryx-grid-template-columns:1fr');
  });

  it('columns 对象 → 响应式模板（minWidth / repeat / max 分行对齐官方）', () => {
    const minWidth = mount(Grid, {props: {columns: {minWidth: 280}}});
    expect(minWidth.attributes('data-columns')).toBeUndefined();
    expect(styleOf(minWidth)).toContain(
      '--astryx-grid-template-columns:repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
    );

    const fit = mount(Grid, {props: {columns: {minWidth: 240, repeat: 'fit'}}});
    expect(styleOf(fit)).toContain(
      '--astryx-grid-template-columns:repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
    );

    const capped = mount(Grid, {props: {columns: {minWidth: 280, max: 4}}});
    expect(styleOf(capped)).toContain(
      '--astryx-grid-template-columns:repeat(auto-fill, minmax(min(100%, max(280px, calc(100% / 4))), 1fr))',
    );

    // max + gap：perColumn 扣掉 (max-1) 个 gap 令牌。
    const cappedGap = mount(Grid, {props: {columns: {minWidth: 280, max: 4}, gap: 3}});
    expect(styleOf(cappedGap)).toContain(
      'calc((100% - 3 * var(--spacing-3)) / 4)',
    );

    // columnGap 优先于 gap 参与 perColumn 计算。
    const cappedColumnGap = mount(Grid, {
      props: {columns: {minWidth: 200, max: 3}, gap: 4, columnGap: 1.5},
    });
    expect(styleOf(cappedColumnGap)).toContain(
      'calc((100% - 2 * var(--spacing-1-5)) / 3)',
    );

    // max=0 落入 else 分支（minWidth only 形式）。
    const maxZero = mount(Grid, {props: {columns: {minWidth: 280, max: 0}}});
    expect(styleOf(maxZero)).toContain(
      'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
    );
  });

  it('gap 逐项反射为 data-gap（主题契约），0 与 0.5 也输出', () => {
    for (const [gap, expected] of [
      [0, '0'],
      [0.5, '0.5'],
      [1, '1'],
      [1.5, '1.5'],
      [2, '2'],
      [3, '3'],
      [4, '4'],
      [5, '5'],
      [6, '6'],
      [8, '8'],
      [10, '10'],
    ] as const) {
      expect(mount(Grid, {props: {gap}}).attributes('data-gap')).toBe(expected);
    }
  });

  it('rowGap / columnGap 用内部类（官方不反射 data-*）', () => {
    const row = mount(Grid, {props: {rowGap: 2}});
    expect(row.classes()).toContain('astryx-grid__row-gap-2');
    expect(row.attributes('data-row-gap')).toBeUndefined();

    const column = mount(Grid, {props: {columnGap: 1.5}});
    expect(column.classes()).toContain('astryx-grid__column-gap-1-5');
    expect(column.attributes('data-column-gap')).toBeUndefined();

    const both = mount(Grid, {props: {gap: 4, rowGap: 1, columnGap: 8}});
    expect(both.classes()).toEqual(
      expect.arrayContaining(['astryx-grid__row-gap-1', 'astryx-grid__column-gap-8']),
    );
  });

  it('align / justify 逐项反射为 data-*（主题契约）', () => {
    for (const value of ['start', 'center', 'end', 'stretch'] as const) {
      const aligned = mount(Grid, {props: {align: value}});
      expect(aligned.attributes('data-align')).toBe(value);
      const justified = mount(Grid, {props: {justify: value}});
      expect(justified.attributes('data-justify')).toBe(value);
    }
  });

  it('rowHeight → 条件类 + 内联 --astryx-grid-auto-rows', () => {
    const wrapper = mount(Grid, {props: {rowHeight: 80}});
    expect(wrapper.classes()).toContain('astryx-grid__auto-rows');
    expect(styleOf(wrapper)).toContain('--astryx-grid-auto-rows:80px');

    const none = mount(Grid);
    expect(none.classes()).not.toContain('astryx-grid__auto-rows');
    expect(styleOf(none)).not.toContain('grid-auto-rows');
  });

  it('sizing 为官方内联样式（数字 → px），且覆盖调用方 style 同值', () => {
    const numbers = mount(Grid, {
      props: {width: 500, height: 300, maxWidth: 800, minHeight: 100},
    });
    const style = styleOf(numbers);
    expect(style).toContain('width:500px');
    expect(style).toContain('height:300px');
    expect(style).toContain('max-width:800px');
    expect(style).toContain('min-height:100px');

    const strings = mount(Grid, {
      props: {width: '100%', height: '50vh', maxWidth: '80ch', minHeight: '12rem'},
    });
    expect(styleOf(strings)).toContain('width:100%');
    expect(styleOf(strings)).toContain('height:50vh');

    // 官方 `{...style, ...inlineStyle}`：sizing 最后，覆盖调用方同值。
    const override = mount(Grid, {props: {width: 300, style: {width: '10px'}}});
    const overrideStyle = styleOf(override);
    expect(overrideStyle).toContain('width:300px');
    expect(overrideStyle.indexOf('width:300px')).toBeGreaterThan(
      overrideStyle.indexOf('width:10px'),
    );
  });

  it('attrs 透传：id / data-* / aria-* 到根元素，class/style 合并', () => {
    const wrapper = mount(Grid, {
      props: {columns: 2},
      attrs: {
        id: 'grid-1',
        'data-testid': 'grid',
        'aria-label': 'Cards',
        class: 'consumer',
        style: {marginTop: '4px'},
      },
    });
    expect(wrapper.attributes('id')).toBe('grid-1');
    expect(wrapper.attributes('data-testid')).toBe('grid');
    expect(wrapper.attributes('aria-label')).toBe('Cards');
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['astryx-grid', 'consumer']));
    expect(styleOf(wrapper)).toContain('margin-top:4px');
    expect(styleOf(wrapper)).toContain('--astryx-grid-template-columns:repeat(2, 1fr)');
  });

  it('xstyle 合并进根元素内联样式，且在调用方 style 之前', () => {
    const wrapper = mount(Grid, {
      props: {xstyle: {margin: '0 auto', position: 'relative'}},
    });
    const style = styleOf(wrapper);
    expect(style).toContain('margin:0px auto');
    expect(style).toContain('position:relative');
  });

  it('ref 转发：defineExpose 暴露根元素', () => {
    const wrapper = mount(Grid);
    const exposed = wrapper.vm as unknown as {el: Element | null};
    expect(exposed.el).toBe(wrapper.element);
  });

  it('根元素是 div 且唯一', async () => {
    const html = await ssr({columns: 2});
    expect(html.match(/<div/g)?.length).toBe(1);
  });
});

describe('GridSpan', () => {
  it('SSR 冒烟：默认 div.astryx-grid-span，无内联样式', async () => {
    const app = createSSRApp({
      render: () => h(GridSpan, {}, {default: () => 'Span'}),
    });
    const html = await renderToString(app);
    expect(html).toContain('class="astryx-grid-span"');
    expect(html).toContain('Span');
    expect(html).not.toContain('style=');
  });

  it('columns → 内联 grid-column（数字 / full）', () => {
    const numeric = mount(GridSpan, {props: {columns: 2}});
    expect(styleOf(numeric)).toBe('grid-column:span 2;');
    // 官方 SSR：grid-column:1 / -1
    const full = mount(GridSpan, {props: {columns: 'full'}});
    expect(styleOf(full)).toBe('grid-column:1 / -1;');
  });

  it('rows → 内联 grid-row；columns + rows 同时输出', () => {
    const rows = mount(GridSpan, {props: {rows: 3}});
    expect(styleOf(rows)).toBe('grid-row:span 3;');

    // jsdom 会把 grid-column + grid-row 归一化成 grid-area shorthand；
    // SSR（parity-dom 比对的那层）仍逐条输出，官方 SSR 同样是两条声明。
    const both = mount(GridSpan, {props: {columns: 2, rows: 3}});
    const style = styleOf(both);
    expect(style).toMatch(/^grid-area:span 3 \/ span 2;$/);
  });

  it('调用方 attrs / class / style 透传，span 内联样式最后生效', () => {
    const wrapper = mount(GridSpan, {
      props: {columns: 2},
      attrs: {id: 'span-1', class: 'consumer', style: {gridColumn: 'span 3'}},
    });
    expect(wrapper.attributes('id')).toBe('span-1');
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(['astryx-grid-span', 'consumer']),
    );
    // 官方 `{...style, ...inlineStyle}`：columns 覆盖调用方 style 的同属性。
    expect(styleOf(wrapper)).toBe('grid-column:span 2;');
  });

  it('ref 转发：defineExpose 暴露根元素', () => {
    const wrapper = mount(GridSpan);
    const exposed = wrapper.vm as unknown as {el: Element | null};
    expect(exposed.el).toBe(wrapper.element);
  });
});

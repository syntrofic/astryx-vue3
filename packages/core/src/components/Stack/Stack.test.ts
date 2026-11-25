// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import Stack from './Stack.vue';

describe('Stack', () => {
  it('SSR 冒烟：默认渲染 div.astryx-stack + data-direction="vertical"', async () => {
    const app = createSSRApp({
      render: () => h(Stack, {}, {default: () => 'Content'}),
    });
    const html = await renderToString(app);
    expect(html).toContain('class="astryx-stack"');
    expect(html).toContain('data-direction="vertical"');
    expect(html).toContain('Content');
    // 官方 themeProps 只在传入时输出 gap / wrap。
    expect(html).not.toContain('data-gap');
    expect(html).not.toContain('data-wrap');
  });

  it('direction 反射为 data-direction', () => {
    const horizontal = mount(Stack, {props: {direction: 'horizontal'}});
    expect(horizontal.element.tagName).toBe('DIV');
    expect(horizontal.attributes('data-direction')).toBe('horizontal');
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
      const wrapper = mount(Stack, {props: {gap}});
      expect(wrapper.attributes('data-gap')).toBe(expected);
    }
  });

  it('wrap 反射为 data-wrap（三值）', () => {
    for (const wrap of ['nowrap', 'wrap', 'wrap-reverse'] as const) {
      expect(wrapperFor({wrap}).attributes('data-wrap')).toBe(wrap);
    }
  });

  it('horizontal：hAlign → justify-content，vAlign → align-items', () => {
    const main = mount(Stack, {props: {direction: 'horizontal', hAlign: 'between'}});
    expect(main.classes()).toContain('astryx-stack__justify-between');
    expect(main.classes()).not.toContain('astryx-stack__align-items-between');

    const cross = mount(Stack, {props: {direction: 'horizontal', vAlign: 'center'}});
    expect(cross.classes()).toContain('astryx-stack__align-items-center');
    expect(cross.classes()).not.toContain('astryx-stack__justify-center');
  });

  it('vertical：vAlign → justify-content，hAlign → align-items', () => {
    const main = mount(Stack, {props: {direction: 'vertical', vAlign: 'evenly'}});
    expect(main.classes()).toContain('astryx-stack__justify-evenly');

    const cross = mount(Stack, {props: {direction: 'vertical', hAlign: 'stretch'}});
    expect(cross.classes()).toContain('astryx-stack__align-items-stretch');
  });

  it('justify / align 别名按 direction 解析，显式 hAlign/vAlign 优先', () => {
    const h = mount(Stack, {props: {direction: 'horizontal', justify: 'end', align: 'start'}});
    expect(h.classes()).toContain('astryx-stack__justify-end');
    expect(h.classes()).toContain('astryx-stack__align-items-start');

    const v = mount(Stack, {props: {justify: 'around', align: 'end'}});
    expect(v.classes()).toContain('astryx-stack__justify-around');
    expect(v.classes()).toContain('astryx-stack__align-items-end');

    const explicit = mount(Stack, {
      props: {direction: 'horizontal', hAlign: 'center', justify: 'end'},
    });
    expect(explicit.classes()).toContain('astryx-stack__justify-center');
    expect(explicit.classes()).not.toContain('astryx-stack__justify-end');
  });

  it('非法轴值组合不输出样式类（官方同样查不到对应 style key）', () => {
    // vertical 时 hAlign 是交叉轴，'between' 不是合法交叉轴值。
    const wrapper = mount(Stack, {props: {direction: 'vertical', hAlign: 'between'}});
    expect(wrapper.classes().some((c) => c.startsWith('astryx-stack__align-items-'))).toBe(false);
  });

  it('padding 逐边解析：边 prop → 轴 prop → padding', () => {
    const all = mount(Stack, {props: {padding: 2}});
    expect(all.classes()).toEqual(
      expect.arrayContaining([
        'astryx-layout__padding-inline-start-2',
        'astryx-layout__padding-inline-end-2',
        'astryx-layout__padding-block-start-2',
        'astryx-layout__padding-block-end-2',
      ]),
    );

    const inline = mount(Stack, {props: {paddingInline: 3}});
    expect(inline.classes()).toEqual(
      expect.arrayContaining([
        'astryx-layout__padding-inline-start-3',
        'astryx-layout__padding-inline-end-3',
      ]),
    );
    expect(inline.classes()).not.toContain('astryx-layout__padding-block-start-3');

    const override = mount(Stack, {
      props: {padding: 2, paddingInlineStart: 1, paddingBlockEnd: 6},
    });
    expect(override.classes()).toEqual(
      expect.arrayContaining([
        'astryx-layout__padding-inline-start-1',
        'astryx-layout__padding-inline-end-2',
        'astryx-layout__padding-block-start-2',
        'astryx-layout__padding-block-end-6',
      ]),
    );

    // 0 是合法 step（`!= null` 判定），必须输出类。
    const zero = mount(Stack, {props: {padding: 0}});
    expect(zero.classes()).toContain('astryx-layout__padding-inline-start-0');
  });

  it('isScrollable → overflow:auto 内部类', () => {
    expect(mount(Stack, {props: {isScrollable: true}}).classes()).toContain(
      'astryx-stack__scrollable',
    );
    expect(mount(Stack).classes()).not.toContain('astryx-stack__scrollable');
  });

  it('width/height/maxWidth/minHeight：数字 → px，字符串原样；覆盖调用方 style', () => {
    const numeric = mount(Stack, {
      props: {width: 300, height: 120, maxWidth: 640, minHeight: 48},
    });
    const style = (numeric.element as HTMLElement).style;
    expect(style.width).toBe('300px');
    expect(style.height).toBe('120px');
    expect(style.maxWidth).toBe('640px');
    expect(style.minHeight).toBe('48px');

    const stringy = mount(Stack, {
      props: {width: '100%', height: '50vh', maxWidth: '80ch', minHeight: '12rem'},
    });
    const s2 = (stringy.element as HTMLElement).style;
    expect(s2.width).toBe('100%');
    expect(s2.height).toBe('50vh');
    expect(s2.maxWidth).toBe('80ch');
    expect(s2.minHeight).toBe('12rem');

    // 官方 `{...style, ...sizingStyle}`：sizing 覆盖调用方 style 的同值。
    const overriding = mount(Stack, {
      props: {width: 300},
      attrs: {style: {width: '50%', marginTop: '8px'}},
    });
    const s3 = (overriding.element as HTMLElement).style;
    expect(s3.width).toBe('300px');
    expect(s3.marginTop).toBe('8px');
    expect(overriding.attributes('style')).not.toContain('--');
  });

  it('xstyle 内联样式先于调用方 style（后者覆盖前者）', () => {
    const wrapper = mount(Stack, {
      props: {xstyle: {marginTop: '1px', marginLeft: '4px'}},
      attrs: {style: {marginTop: '2px'}},
    });
    const style = (wrapper.element as HTMLElement).style;
    expect(style.marginTop).toBe('2px');
    expect(style.marginLeft).toBe('4px');
  });

  it('as 多态渲染', () => {
    const section = mount(Stack, {props: {as: 'section'}});
    expect(section.element.tagName).toBe('SECTION');
    expect(section.classes()).toContain('astryx-stack');
    expect(section.attributes('data-direction')).toBe('vertical');

    const ul = mount(Stack, {props: {as: 'ul'}});
    expect(ul.element.tagName).toBe('UL');
  });

  it('attrs 透传：id / aria-* / data-* / 类名合并 / 事件', async () => {
    let clicks = 0;
    const wrapper = mount(Stack, {
      attrs: {
        id: 'root',
        'aria-label': 'stack',
        'data-testid': 'stack-root',
        class: 'consumer-class',
        onClick: () => {
          clicks += 1;
        },
      },
      slots: {default: 'Content'},
    });
    expect(wrapper.attributes('id')).toBe('root');
    expect(wrapper.attributes('aria-label')).toBe('stack');
    expect(wrapper.attributes('data-testid')).toBe('stack-root');
    expect(wrapper.classes()).toContain('astryx-stack');
    expect(wrapper.classes()).toContain('consumer-class');
    expect(wrapper.text()).toBe('Content');
    await wrapper.trigger('click');
    expect(clicks).toBe(1);
  });

  it('调用方 data-* 覆盖 themeProps 反射（官方 ...props 最后展开）', () => {
    const wrapper = mount(Stack, {attrs: {'data-direction': 'custom'}});
    expect(wrapper.attributes('data-direction')).toBe('custom');
  });

  it('ref 暴露根元素（对应官方 ref 转发）', () => {
    const wrapper = mount(Stack);
    expect((wrapper.vm as unknown as {el: Element}).el).toBe(wrapper.element);
  });
});

function wrapperFor(props: Record<string, unknown>) {
  return mount(Stack, {props});
}

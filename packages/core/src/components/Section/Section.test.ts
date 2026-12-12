// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import Section from './Section.vue';

/** jsdom 的 style 序列化会在冒号后补空格；断言前归一化空白。 */
function styleOf(wrapper: {attributes: (name: string) => string | undefined}): string {
  return (wrapper.attributes('style') ?? '').replace(/:\s+/g, ':').trim();
}

async function ssr(props: Record<string, unknown> = {}, content = 'Content'): Promise<string> {
  const app = createSSRApp({
    render: () => h(Section, props, {default: () => content}),
  });
  return renderToString(app);
}

describe('Section', () => {
  it('SSR 冒烟：外层 div > 内层 div.astryx-section[data-variant="section"]', async () => {
    const html = await ssr();
    // 官方：外层无稳定类、无 style（无 sizing 时）；内层稳定类 + data-variant 总是输出。
    expect(html).toContain('<div class="astryx-section__outer"><div ');
    expect(html).toMatch(/<div [^>]*class="astryx-section[^"]*"[^>]*data-variant="section"|<div data-variant="section"[^>]*class="astryx-section/);
    expect(html).toContain('Content');
  });

  it('variant 逐项反射为 data-variant（默认 section 也输出）', () => {
    for (const variant of ['section', 'transparent', 'muted'] as const) {
      const wrapper = mount(Section, {props: {variant}});
      // 根是外层 div；稳定类与 data-variant 在内层。
      expect(wrapper.attributes('data-variant')).toBeUndefined();
      const inner = wrapper.find('.astryx-section');
      expect(inner.attributes('data-variant')).toBe(variant);
    }
    // 默认值也反射。
    expect(mount(Section).find('.astryx-section').attributes('data-variant')).toBe('section');
  });

  it('DOM 结构：恰好两层，外层无 astryx-section 稳定类', () => {
    const wrapper = mount(Section);
    expect(wrapper.element.tagName).toBe('DIV');
    expect(wrapper.classes()).not.toContain('astryx-section');
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['astryx-section__outer']));
    expect(wrapper.element.children).toHaveLength(1);
    expect((Array.from(wrapper.element.children)[0] as HTMLElement | undefined)?.className).toContain('astryx-section');
  });

  it('sizing 是内联 CSS 变量（ADR-4），数字 → px、字符串原样；无 sizing 时无 style', () => {
    const numbers = mount(Section, {
      props: {width: 300, height: 200, maxWidth: 640, minHeight: 100},
    });
    const style = styleOf(numbers);
    expect(style).toContain('--astryx-section-width:300px');
    expect(style).toContain('--astryx-section-height:200px');
    expect(style).toContain('--astryx-section-max-width:640px');
    expect(style).toContain('--astryx-section-min-height:100px');
    expect(numbers.classes()).toEqual(
      expect.arrayContaining([
        'astryx-section__width',
        'astryx-section__height',
        'astryx-section__max-width',
        'astryx-section__min-height',
      ]),
    );

    const strings = mount(Section, {
      props: {width: '100%', height: '50vh', maxWidth: '80ch', minHeight: '12rem'},
    });
    expect(styleOf(strings)).toContain('--astryx-section-width:100%');
    expect(styleOf(strings)).toContain('--astryx-section-height:50vh');

    // 官方：无 sizing prop 时不输出 style（也不应用 sizing 类）。
    const none = mount(Section);
    expect(none.attributes('style')).toBeUndefined();
    expect(none.classes().some((c) => c.startsWith('astryx-section__width'))).toBe(false);
  });

  it('sizing 逐属性条件化（只给 width 时只输出 width 变量/规则）', () => {
    const wrapper = mount(Section, {props: {width: 300}});
    expect(styleOf(wrapper)).toBe('--astryx-section-width:300px;');
    expect(wrapper.classes()).toContain('astryx-section__width');
    expect(wrapper.classes()).not.toContain('astryx-section__height');
  });

  it('padding 缺省 → 主题默认容器类；显式 padding → 对应变量集 + 传播类', () => {
    const themed = mount(Section);
    const themedInner = themed.find('.astryx-section');
    expect(themedInner.classes()).toContain('astryx-section__container-theme-default');
    expect(themedInner.classes()).toContain('astryx-section__container');

    const explicit = mount(Section, {props: {padding: 2}});
    const explicitInner = explicit.find('.astryx-section');
    expect(explicitInner.classes()).toContain('astryx-section__var-padding-2');
    expect(explicitInner.classes()).not.toContain('astryx-section__container-theme-default');
    // 官方只在 step !== 4 时传播 padding 给嵌套 Section。
    expect(explicitInner.classes()).toContain('astryx-section__var-propagated-2');

    const four = mount(Section, {props: {padding: 4}});
    expect(four.find('.astryx-section').classes()).toContain(
      'astryx-section__var-padding-4',
    );
    expect(four.find('.astryx-section').classes()).not.toContain(
      'astryx-section__var-propagated-4',
    );

    const zero = mount(Section, {props: {padding: 0}});
    expect(zero.find('.astryx-section').classes()).toContain(
      'astryx-section__var-padding-0',
    );
    expect(zero.find('.astryx-section').classes()).toContain(
      'astryx-section__var-propagated-0',
    );
  });

  it('padding 轴 / 逐边覆盖 → 对应覆盖类（顺序与官方一致）', () => {
    const inline = mount(Section, {props: {paddingInline: 1.5}});
    expect(inline.find('.astryx-section').classes()).toContain(
      'astryx-section__override-inline-1-5',
    );

    const block = mount(Section, {props: {paddingBlock: 6}});
    expect(block.find('.astryx-section').classes()).toContain(
      'astryx-section__override-block-6',
    );

    const perEdge = mount(Section, {
      props: {
        paddingInlineStart: 1,
        paddingInlineEnd: 2,
        paddingBlockStart: 3,
        paddingBlockEnd: 4,
      },
    });
    expect(perEdge.find('.astryx-section').classes()).toEqual(
      expect.arrayContaining([
        'astryx-section__override-block-start-3',
        'astryx-section__override-block-end-4',
        'astryx-section__override-inline-start-1',
        'astryx-section__override-inline-end-2',
      ]),
    );
  });

  it('dividers 逐边映射为分隔线类；空数组不输出', () => {
    const top = mount(Section, {props: {dividers: ['top']}});
    expect(top.find('.astryx-section').classes()).toContain(
      'astryx-section__divider-top',
    );

    const all = mount(Section, {
      props: {dividers: ['top', 'bottom', 'start', 'end']},
    });
    expect(all.find('.astryx-section').classes()).toEqual(
      expect.arrayContaining([
        'astryx-section__divider-top',
        'astryx-section__divider-bottom',
        'astryx-section__divider-start',
        'astryx-section__divider-end',
      ]),
    );

    const empty = mount(Section, {props: {dividers: []}});
    expect(
      empty.find('.astryx-section').classes().some((c) => c.startsWith('astryx-section__divider-')),
    ).toBe(false);
  });

  it('attrs 透传到外层（id / data-* / aria-* / 事件），class/style 合并', () => {
    const onClick = () => undefined;
    const wrapper = mount(Section, {
      attrs: {
        id: 'section-1',
        'data-testid': 'section',
        'aria-label': 'Region',
        class: 'consumer',
        style: {marginTop: '5px'},
        onClick,
      },
    });
    expect(wrapper.attributes('id')).toBe('section-1');
    expect(wrapper.attributes('data-testid')).toBe('section');
    expect(wrapper.attributes('aria-label')).toBe('Region');
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(['astryx-section__outer', 'consumer']),
    );
    expect(styleOf(wrapper)).toContain('margin-top:5px');
    expect(wrapper.attributes('onClick')).toBeUndefined();
    // 内层不继承调用方 id/class。
    const inner = wrapper.find('.astryx-section');
    expect(inner.attributes('id')).toBeUndefined();
    expect(inner.classes()).not.toContain('consumer');
  });

  it('xstyle 合并进外层内联样式', () => {
    const wrapper = mount(Section, {
      props: {xstyle: {margin: '0 auto', position: 'relative'}},
    });
    const style = styleOf(wrapper);
    expect(style).toContain('margin:0px auto');
    expect(style).toContain('position:relative');
  });

  it('ref 转发：defineExpose 暴露外层根元素', () => {
    const wrapper = mount(Section);
    const exposed = wrapper.vm as unknown as {el: Element | null};
    expect(exposed.el).toBe(wrapper.element);
    expect(wrapper.element.className).toContain('astryx-section__outer');
  });
});

it('fills the painted container only when a minimum height is supplied, including zero', async () => {
  const wrapper = mount(Section);
  const inner = wrapper.get('.astryx-section');
  expect(inner.classes()).not.toContain('astryx-section__min-height-fill');
  await wrapper.setProps({minHeight: 0});
  expect(wrapper.classes()).toContain('astryx-section__min-height');
  expect(inner.classes()).toContain('astryx-section__min-height-fill');
  await wrapper.setProps({minHeight: undefined});
  expect(inner.classes()).not.toContain('astryx-section__min-height-fill');
  wrapper.unmount();
});

// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import Center from './Center.vue';

describe('Center', () => {
  it('SSR 冒烟：div.astryx-center + data-axis="both"', async () => {
    const app = createSSRApp({
      render: () => h(Center, {}, {default: () => 'Content'}),
    });
    const html = await renderToString(app);
    expect(html).toContain('class="astryx-center"');
    expect(html).toContain('data-axis="both"');
    expect(html).toContain('Content');
    // 无尺寸 prop 时不输出动态尺寸类与变量（官方 StyleX 动态样式为 null 时同样省略）。
    expect(html).not.toContain('astryx-center__width');
    expect(html).not.toContain('--astryx-center-');
  });

  it('axis 三值反射为 data-axis', () => {
    for (const axis of ['both', 'horizontal', 'vertical'] as const) {
      expect(mount(Center, {props: {axis}}).attributes('data-axis')).toBe(axis);
    }
  });

  it('isInline 切换 display 内部类', () => {
    expect(mount(Center, {props: {isInline: true}}).classes()).toContain(
      'astryx-center__inline',
    );
    expect(mount(Center).classes()).not.toContain('astryx-center__inline');
  });

  it('尺寸：数字 → px 内联变量，字符串原样；逐属性条件化类', () => {
    const numeric = mount(Center, {
      props: {width: 300, height: 200, maxWidth: 640, minHeight: 48},
    });
    const style = (numeric.element as HTMLElement).style;
    expect(style.getPropertyValue('--astryx-center-width')).toBe('300px');
    expect(style.getPropertyValue('--astryx-center-height')).toBe('200px');
    expect(style.getPropertyValue('--astryx-center-max-width')).toBe('640px');
    expect(style.getPropertyValue('--astryx-center-min-height')).toBe('48px');
    expect(numeric.classes()).toEqual(
      expect.arrayContaining([
        'astryx-center__width',
        'astryx-center__height',
        'astryx-center__max-width',
        'astryx-center__min-height',
      ]),
    );

    const stringy = mount(Center, {props: {width: '100%', maxWidth: '80ch'}});
    const s2 = (stringy.element as HTMLElement).style;
    expect(s2.getPropertyValue('--astryx-center-width')).toBe('100%');
    expect(s2.getPropertyValue('--astryx-center-max-width')).toBe('80ch');
    expect(stringy.classes()).not.toContain('astryx-center__height');
  });

  it('padding 逐边解析：边 prop → 轴 prop → padding', () => {
    const all = mount(Center, {props: {padding: 2}});
    expect(all.classes()).toEqual(
      expect.arrayContaining([
        'astryx-layout__padding-inline-start-2',
        'astryx-layout__padding-inline-end-2',
        'astryx-layout__padding-block-start-2',
        'astryx-layout__padding-block-end-2',
      ]),
    );

    const override = mount(Center, {
      props: {padding: 2, paddingInlineEnd: 1, paddingBlockStart: 6},
    });
    expect(override.classes()).toEqual(
      expect.arrayContaining([
        'astryx-layout__padding-inline-start-2',
        'astryx-layout__padding-inline-end-1',
        'astryx-layout__padding-block-start-6',
        'astryx-layout__padding-block-end-2',
      ]),
    );
  });

  it('内联样式顺序：动态变量 → xstyle → 调用方 style（后者覆盖前者）', () => {
    const wrapper = mount(Center, {
      props: {xstyle: {marginTop: '1px', marginLeft: '4px'}},
      attrs: {style: {marginTop: '2px'}},
    });
    const style = (wrapper.element as HTMLElement).style;
    expect(style.marginTop).toBe('2px');
    expect(style.marginLeft).toBe('4px');
  });

  it('attrs 透传：「class 合并 / id / role / data-*」', () => {
    const wrapper = mount(Center, {
      attrs: {
        id: 'center',
        role: 'group',
        'data-testid': 'center-root',
        class: 'consumer',
      },
      slots: {default: 'Content'},
    });
    expect(wrapper.attributes('id')).toBe('center');
    expect(wrapper.attributes('role')).toBe('group');
    expect(wrapper.attributes('data-testid')).toBe('center-root');
    expect(wrapper.classes()).toContain('astryx-center');
    expect(wrapper.classes()).toContain('consumer');
    expect(wrapper.text()).toBe('Content');
  });

  it('ref 暴露根元素', () => {
    const wrapper = mount(Center);
    expect((wrapper.vm as unknown as {el: Element}).el).toBe(wrapper.element);
  });
});

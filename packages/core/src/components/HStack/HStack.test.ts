// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import HStack from './HStack.vue';

describe('HStack', () => {
  it('SSR 冒烟：渲染 Stack 根元素（astryx-stack + data-direction="horizontal"）', async () => {
    const app = createSSRApp({
      render: () => h(HStack, {}, {default: () => 'Content'}),
    });
    const html = await renderToString(app);
    expect(html).toContain('class="astryx-stack"');
    expect(html).toContain('data-direction="horizontal"');
    // 官方 HStack 无自身稳定类。
    expect(html).not.toContain('astryx-hstack');
    expect(html).toContain('Content');
  });

  it('hAlign → 主轴（justify-content）', () => {
    expect(mount(HStack, {props: {hAlign: 'center'}}).classes()).toContain(
      'astryx-stack__justify-center',
    );
    expect(mount(HStack, {props: {hAlign: 'between'}}).classes()).toContain(
      'astryx-stack__justify-between',
    );
  });

  it('vAlign → 交叉轴（align-items）', () => {
    expect(mount(HStack, {props: {vAlign: 'center'}}).classes()).toContain(
      'astryx-stack__align-items-center',
    );
    expect(mount(HStack, {props: {vAlign: 'stretch'}}).classes()).toContain(
      'astryx-stack__align-items-stretch',
    );
  });

  it('justify / align 别名映射到 hAlign / vAlign，显式 hAlign 优先', () => {
    const aliases = mount(HStack, {props: {justify: 'end', align: 'start'}});
    expect(aliases.classes()).toContain('astryx-stack__justify-end');
    expect(aliases.classes()).toContain('astryx-stack__align-items-start');

    const explicit = mount(HStack, {props: {hAlign: 'center', justify: 'end'}});
    expect(explicit.classes()).toContain('astryx-stack__justify-center');
    expect(explicit.classes()).not.toContain('astryx-stack__justify-end');
  });

  it('gap / wrap 仍走官方 Stack 的 data 反射', () => {
    const wrapper = mount(HStack, {props: {gap: 2, wrap: 'wrap'}});
    expect(wrapper.attributes('data-gap')).toBe('2');
    expect(wrapper.attributes('data-wrap')).toBe('wrap');
  });

  it('padding 逐边解析（继承 Stack 语义）', () => {
    const wrapper = mount(HStack, {props: {padding: 2, paddingInlineStart: 1}});
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining([
        'astryx-layout__padding-inline-start-1',
        'astryx-layout__padding-inline-end-2',
        'astryx-layout__padding-block-start-2',
        'astryx-layout__padding-block-end-2',
      ]),
    );
  });

  it('isScrollable / 尺寸 / as 透传到 Stack', () => {
    const wrapper = mount(HStack, {
      props: {as: 'section', width: 320, isScrollable: true},
    });
    expect(wrapper.element.tagName).toBe('SECTION');
    expect(wrapper.classes()).toContain('astryx-stack__scrollable');
    expect((wrapper.element as HTMLElement).style.width).toBe('320px');
  });

  it('attrs 透传（class 合并 / id / data-*）', () => {
    const wrapper = mount(HStack, {
      attrs: {id: 'row', class: 'consumer', 'data-testid': 'row'},
    });
    expect(wrapper.attributes('id')).toBe('row');
    expect(wrapper.attributes('data-testid')).toBe('row');
    expect(wrapper.classes()).toContain('astryx-stack');
    expect(wrapper.classes()).toContain('consumer');
  });

  it('ref 暴露根元素', () => {
    const wrapper = mount(HStack);
    expect((wrapper.vm as unknown as {el: Element}).el).toBe(wrapper.element);
  });
});

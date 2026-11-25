// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import VStack from './VStack.vue';

describe('VStack', () => {
  it('SSR 冒烟：渲染 Stack 根元素（astryx-stack + data-direction="vertical"）', async () => {
    const app = createSSRApp({
      render: () => h(VStack, {}, {default: () => 'Content'}),
    });
    const html = await renderToString(app);
    expect(html).toContain('class="astryx-stack"');
    expect(html).toContain('data-direction="vertical"');
    expect(html).not.toContain('astryx-vstack');
    expect(html).toContain('Content');
  });

  it('hAlign → 交叉轴（align-items）', () => {
    expect(mount(VStack, {props: {hAlign: 'center'}}).classes()).toContain(
      'astryx-stack__align-items-center',
    );
    expect(mount(VStack, {props: {hAlign: 'stretch'}}).classes()).toContain(
      'astryx-stack__align-items-stretch',
    );
  });

  it('vAlign → 主轴（justify-content）', () => {
    expect(mount(VStack, {props: {vAlign: 'between'}}).classes()).toContain(
      'astryx-stack__justify-between',
    );
    expect(mount(VStack, {props: {vAlign: 'evenly'}}).classes()).toContain(
      'astryx-stack__justify-evenly',
    );
  });

  it('justify / align 别名映射到 vAlign / hAlign，显式 vAlign 优先', () => {
    const aliases = mount(VStack, {props: {justify: 'around', align: 'end'}});
    expect(aliases.classes()).toContain('astryx-stack__justify-around');
    expect(aliases.classes()).toContain('astryx-stack__align-items-end');

    const explicit = mount(VStack, {props: {vAlign: 'center', justify: 'end'}});
    expect(explicit.classes()).toContain('astryx-stack__justify-center');
    expect(explicit.classes()).not.toContain('astryx-stack__justify-end');
  });

  it('gap / wrap 仍走官方 Stack 的 data 反射', () => {
    const wrapper = mount(VStack, {props: {gap: 6, wrap: 'wrap-reverse'}});
    expect(wrapper.attributes('data-gap')).toBe('6');
    expect(wrapper.attributes('data-wrap')).toBe('wrap-reverse');
  });

  it('padding 逐边解析（继承 Stack 语义）', () => {
    const wrapper = mount(VStack, {props: {padding: 4, paddingBlockEnd: 6}});
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining([
        'astryx-layout__padding-inline-start-4',
        'astryx-layout__padding-inline-end-4',
        'astryx-layout__padding-block-start-4',
        'astryx-layout__padding-block-end-6',
      ]),
    );
  });

  it('isScrollable / 尺寸 / as 透传到 Stack', () => {
    const wrapper = mount(VStack, {
      props: {as: 'section', height: 320, isScrollable: true},
    });
    expect(wrapper.element.tagName).toBe('SECTION');
    expect(wrapper.classes()).toContain('astryx-stack__scrollable');
    expect((wrapper.element as HTMLElement).style.height).toBe('320px');
  });

  it('attrs 透传（class 合并 / id / data-*）', () => {
    const wrapper = mount(VStack, {
      attrs: {id: 'col', class: 'consumer', 'data-testid': 'col'},
    });
    expect(wrapper.attributes('id')).toBe('col');
    expect(wrapper.attributes('data-testid')).toBe('col');
    expect(wrapper.classes()).toContain('astryx-stack');
    expect(wrapper.classes()).toContain('consumer');
  });

  it('ref 暴露根元素', () => {
    const wrapper = mount(VStack);
    expect((wrapper.vm as unknown as {el: Element}).el).toBe(wrapper.element);
  });
});

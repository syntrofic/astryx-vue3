// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import StackItem from './StackItem.vue';

describe('StackItem', () => {
  it('SSR 冒烟：div.astryx-stack-item，默认无 data-size', async () => {
    const app = createSSRApp({
      render: () => h(StackItem, {}, {default: () => 'Item'}),
    });
    const html = await renderToString(app);
    expect(html).toContain('class="astryx-stack-item');
    expect(html).toContain('Item');
    expect(html).not.toContain('data-size');
    expect(html).not.toContain('style=');
  });

  it('size 反射为 data-size（fill / static）', () => {
    expect(mount(StackItem, {props: {size: 'fill'}}).attributes('data-size')).toBe('fill');
    expect(mount(StackItem, {props: {size: 'static'}}).attributes('data-size')).toBe(
      'static',
    );
  });

  it('flex min-size 重置总是应用；size 默认 static', () => {
    const wrapper = mount(StackItem);
    expect(wrapper.classes()).toContain('astryx-stack-item__reset');
    expect(wrapper.classes()).toContain('astryx-stack-item__size-static');
    expect(wrapper.classes()).not.toContain('astryx-stack-item__size-fill');

    const fill = mount(StackItem, {props: {size: 'fill'}});
    expect(fill.classes()).toContain('astryx-stack-item__size-fill');
    expect(fill.classes()).not.toContain('astryx-stack-item__size-static');
  });

  it('crossAlignSelf 四值映射到内部类', () => {
    for (const value of ['start', 'center', 'end', 'stretch'] as const) {
      const wrapper = mount(StackItem, {props: {crossAlignSelf: value}});
      expect(wrapper.classes()).toContain(
        `astryx-stack-item__cross-align-self-${value}`,
      );
    }
  });

  it('isScrollable → overflow:auto 内部类', () => {
    expect(mount(StackItem, {props: {isScrollable: true}}).classes()).toContain(
      'astryx-stack-item__scrollable',
    );
    expect(mount(StackItem).classes()).not.toContain('astryx-stack-item__scrollable');
  });

  it('as 多态渲染', () => {
    expect(mount(StackItem, {props: {as: 'span'}}).element.tagName).toBe('SPAN');
    expect(mount(StackItem, {props: {as: 'li'}}).element.tagName).toBe('LI');
  });

  it('attrs 透传（class 合并 / id / role / aria-* / data-*）', () => {
    const wrapper = mount(StackItem, {
      attrs: {
        id: 'item',
        role: 'group',
        'aria-label': 'label',
        'data-testid': 'item-root',
        class: 'consumer',
      },
      slots: {default: 'Item'},
    });
    expect(wrapper.attributes('id')).toBe('item');
    expect(wrapper.attributes('role')).toBe('group');
    expect(wrapper.attributes('aria-label')).toBe('label');
    expect(wrapper.attributes('data-testid')).toBe('item-root');
    expect(wrapper.classes()).toContain('astryx-stack-item');
    expect(wrapper.classes()).toContain('consumer');
  });

  it('内联样式：xstyle 先、调用方 style 后（后者覆盖）', () => {
    const wrapper = mount(StackItem, {
      props: {xstyle: {marginTop: '1px', marginLeft: '4px'}},
      attrs: {style: {marginTop: '2px'}},
    });
    const style = (wrapper.element as HTMLElement).style;
    expect(style.marginTop).toBe('2px');
    expect(style.marginLeft).toBe('4px');
  });

  it('ref 暴露根元素', () => {
    const wrapper = mount(StackItem);
    expect((wrapper.vm as unknown as {el: Element}).el).toBe(wrapper.element);
  });
});

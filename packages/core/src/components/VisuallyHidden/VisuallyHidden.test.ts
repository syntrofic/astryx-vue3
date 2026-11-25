// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import VisuallyHidden from './VisuallyHidden.vue';

describe('VisuallyHidden', () => {
  it('SSR 冒烟：默认 span + clip 内部类，无稳定 astryx 类', async () => {
    const app = createSSRApp({
      render: () => h(VisuallyHidden, {}, {default: () => 'Hidden text'}),
    });
    const html = await renderToString(app);
    expect(html).toContain('<span');
    expect(html).toContain('astryx-visually-hidden__clip');
    expect(html).toContain('Hidden text');
    // 官方刻意没有稳定类 / 主题面。
    expect(html).not.toContain('class="astryx-visually-hidden"');
    expect(html).not.toContain('astryx-visually-hidden ');
  });

  it('as 默认 span，可换 div 等结构元素', () => {
    const span = mount(VisuallyHidden, {slots: {default: 'x'}});
    expect(span.element.tagName).toBe('SPAN');
    expect(span.classes()).toContain('astryx-visually-hidden__clip');

    const div = mount(VisuallyHidden, {props: {as: 'div'}, slots: {default: 'x'}});
    expect(div.element.tagName).toBe('DIV');
  });

  it('调用方 class / style 被丢弃（官方保证节点不能被取消隐藏）', () => {
    const wrapper = mount(VisuallyHidden, {
      attrs: {class: 'oops', style: {position: 'static', width: 'auto'}},
      slots: {default: 'x'},
    });
    expect(wrapper.classes()).not.toContain('oops');
    expect(wrapper.attributes('style')).toBeUndefined();
  });

  it('xstyle 声明但被忽略', () => {
    const wrapper = mount(VisuallyHidden, {
      props: {xstyle: {position: 'static', width: 'auto'}},
      slots: {default: 'x'},
    });
    expect(wrapper.attributes('style')).toBeUndefined();
  });

  it('aria-* / role / id / data-* / 事件透传', async () => {
    let clicks = 0;
    const wrapper = mount(VisuallyHidden, {
      attrs: {
        'aria-live': 'polite',
        role: 'status',
        id: 'live',
        'data-testid': 'vh',
        onClick: () => {
          clicks += 1;
        },
      },
      slots: {default: 'Status'},
    });
    expect(wrapper.attributes('aria-live')).toBe('polite');
    expect(wrapper.attributes('role')).toBe('status');
    expect(wrapper.attributes('id')).toBe('live');
    expect(wrapper.attributes('data-testid')).toBe('vh');
    expect(wrapper.text()).toBe('Status');
    await wrapper.trigger('click');
    expect(clicks).toBe(1);
  });

  it('ref 暴露渲染元素', () => {
    const wrapper = mount(VisuallyHidden, {slots: {default: 'x'}});
    expect((wrapper.vm as unknown as {el: Element}).el).toBe(wrapper.element);
  });
});

// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import Divider from './Divider.vue';

describe('Divider', () => {
  it('SSR 冒烟：role=separator + astryx-divider + data 属性', async () => {
    const app = createSSRApp({render: () => h(Divider, {})});
    const html = await renderToString(app);
    expect(html).toContain('role="separator"');
    expect(html).toContain('aria-orientation="horizontal"');
    expect(html).toContain('class="astryx-divider');
    expect(html).toContain('data-variant="subtle"');
    expect(html).toContain('data-orientation="horizontal"');
    expect(html).not.toContain('aria-labelledby');
    // 无标签：只有一条线。
    expect(mount(Divider).findAll('.astryx-divider__line')).toHaveLength(1);
  });

  it('orientation 反射为 data-orientation / aria-orientation', () => {
    const wrapper = mount(Divider, {props: {orientation: 'vertical'}});
    expect(wrapper.attributes('data-orientation')).toBe('vertical');
    expect(wrapper.attributes('aria-orientation')).toBe('vertical');
  });

  it('variant 反射为 data-variant，并作用在线的内部类上', () => {
    const wrapper = mount(Divider, {props: {variant: 'strong'}});
    expect(wrapper.attributes('data-variant')).toBe('strong');
    expect(wrapper.find('.astryx-divider__line').classes()).toContain(
      'astryx-divider__line--strong',
    );
  });

  it('label：文本渲染 + aria-labelledby 指向 label id（WCAG 1.3.1）', () => {
    const wrapper = mount(Divider, {props: {label: 'or'}});
    const label = wrapper.find('.astryx-divider__label');
    expect(label.exists()).toBe(true);
    expect(label.text()).toBe('or');
    expect(label.attributes('id')).toBeTruthy();
    expect(wrapper.attributes('aria-labelledby')).toBe(label.attributes('id'));
    // 有标签：两条线。
    expect(wrapper.findAll('.astryx-divider__line')).toHaveLength(2);
  });

  it('label=0 保留；label="" 不渲染（官方 isRenderable 语义）', () => {
    const zero = mount(Divider, {props: {label: 0}});
    expect(zero.find('.astryx-divider__label').exists()).toBe(true);
    expect(zero.find('.astryx-divider__label').text()).toBe('0');

    const empty = mount(Divider, {props: {label: ''}});
    expect(empty.find('.astryx-divider__label').exists()).toBe(false);
    expect(empty.attributes('aria-labelledby')).toBeUndefined();
    expect(empty.findAll('.astryx-divider__line')).toHaveLength(1);
  });

  it('#label 插槽优先于 label prop，且支持任意节点', () => {
    const wrapper = mount(Divider, {
      props: {label: 'prop'},
      slots: {label: () => h('strong', {class: 'custom'}, 'slot')},
    });
    const label = wrapper.find('.astryx-divider__label');
    expect(label.find('strong.custom').exists()).toBe(true);
    expect(label.text()).toBe('slot');
    expect(wrapper.attributes('aria-labelledby')).toBe(label.attributes('id'));
  });

  it('空插槽不渲染标签', () => {
    const wrapper = mount(Divider, {slots: {label: () => []}});
    expect(wrapper.find('.astryx-divider__label').exists()).toBe(false);
  });

  it('调用方 aria-label 优先于自动 label 关联；aria-labelledby 亦然', () => {
    const withLabel = mount(Divider, {
      props: {label: 'or'},
      attrs: {'aria-label': 'section separator'},
    });
    expect(withLabel.attributes('aria-label')).toBe('section separator');
    expect(withLabel.attributes('aria-labelledby')).toBeUndefined();

    const explicit = mount(Divider, {
      props: {label: 'or'},
      attrs: {'aria-labelledby': 'external-id'},
    });
    expect(explicit.attributes('aria-labelledby')).toBe('external-id');
  });

  it('role 固定为 separator（覆盖调用方 role，与官方显式属性顺序一致）', () => {
    const wrapper = mount(Divider, {attrs: {role: 'presentation'}});
    expect(wrapper.attributes('role')).toBe('separator');
  });

  it('垂直方向：标签改为 block padding 的内部类', () => {
    const wrapper = mount(Divider, {props: {orientation: 'vertical', label: 'or'}});
    expect(wrapper.find('.astryx-divider__label').classes()).toContain(
      'astryx-divider__label--vertical',
    );
    expect(wrapper.find('.astryx-divider__line').classes()).toContain(
      'astryx-divider__line--vertical',
    );
  });

  it('isFullBleed 按方向输出内部类', () => {
    expect(mount(Divider, {props: {isFullBleed: true}}).classes()).toContain(
      'astryx-divider__full-bleed-horizontal',
    );
    expect(
      mount(Divider, {props: {orientation: 'vertical', isFullBleed: true}}).classes(),
    ).toContain('astryx-divider__full-bleed-vertical');
    expect(mount(Divider).classes().some((c) => c.includes('full-bleed'))).toBe(false);
  });

  it('attrs 透传（class 合并 / id / data-* / style / xstyle）', () => {
    const wrapper = mount(Divider, {
      attrs: {id: 'divider', 'data-testid': 'rule', class: 'consumer', style: {marginTop: '2px'}},
      props: {xstyle: {marginTop: '1px', marginLeft: '4px'}},
    });
    expect(wrapper.attributes('id')).toBe('divider');
    expect(wrapper.attributes('data-testid')).toBe('rule');
    expect(wrapper.classes()).toContain('astryx-divider');
    expect(wrapper.classes()).toContain('consumer');
    // xstyle 先、调用方 style 后（官方 mergeProps 顺序）。
    expect((wrapper.element as HTMLElement).style.marginTop).toBe('2px');
    expect((wrapper.element as HTMLElement).style.marginLeft).toBe('4px');
  });

  it('ref 暴露根元素', () => {
    const wrapper = mount(Divider);
    expect((wrapper.vm as unknown as {el: Element}).el).toBe(wrapper.element);
  });
});

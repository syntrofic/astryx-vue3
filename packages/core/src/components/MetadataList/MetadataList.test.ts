// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import MetadataList from './MetadataList.vue';
import MetadataListItem from './MetadataListItem.vue';

function ssr(node: ReturnType<typeof h>): Promise<string> {
  return renderToString(createSSRApp({render: () => node}));
}

async function renderList(props: Record<string, unknown> = {}): Promise<string> {
  return ssr(
    h(MetadataList, props, () => [
      h(MetadataListItem, {label: 'Name'}, () => 'Ada'),
      h(MetadataListItem, {label: 'Status'}, () => 'Active'),
    ]),
  );
}

describe('MetadataList', () => {
  it('SSR 冒烟：稳定类 + data-columns / data-orientation + 语义 dl', async () => {
    const html = await renderList();
    expect(html).toContain('class="astryx-metadata-list');
    expect(html).toContain('data-columns="single"');
    expect(html).toContain('data-orientation="vertical"');
    expect(html).toContain('<dl');
    expect(html).toContain('<dt');
    expect(html).toContain('<dd');
    expect(html).toContain('Name');
    expect(html).toContain('Ada');
  });

  it('columns 反射为 data-columns（数字以字符串输出）', () => {
    expect(mount(MetadataList, {props: {columns: 'multi'}}).attributes('data-columns')).toBe(
      'multi',
    );
    expect(mount(MetadataList, {props: {columns: 3}}).attributes('data-columns')).toBe('3');
  });

  it('单列 + 标签在 start：gridSingle（auto minmax(0,1fr) + baseline）', () => {
    const wrapper = mount(MetadataList);
    const dl = wrapper.find('.astryx-metadata-list__dl');
    expect(dl.classes()).toContain('astryx-metadata-list__dl--single');
    expect(dl.attributes('style')).toBeUndefined();
  });

  it('多列默认标签在 top：stacked 类；固定列数走内联 CSS 变量（ADR-4）', () => {
    const wrapper = mount(MetadataList, {props: {columns: 2}});
    const dl = wrapper.find('.astryx-metadata-list__dl');
    expect(dl.classes()).toContain('astryx-metadata-list__dl--stacked-multi');
    expect(dl.classes()).toContain('astryx-metadata-list__dl--template');
    expect(dl.attributes('style')).toContain(
      '--astryx-metadata-list-grid-template-columns: repeat(2, 1fr)',
    );
  });

  it('自定义 label 宽度只作用于 side-by-side 标签轨道', () => {
    const wrapper = mount(MetadataList, {props: {label: {width: 120}}});
    const dl = wrapper.find('.astryx-metadata-list__dl');
    expect(dl.classes()).toContain('astryx-metadata-list__dl--single');
    expect(dl.attributes('style')).toContain('120px minmax(0, 1fr)');

    const stacked = mount(MetadataList, {
      props: {label: {position: 'top', width: 120}},
    });
    EXPECT_STACKED: {
      const stackedDl = stacked.find('.astryx-metadata-list__dl');
      expect(stackedDl.classes()).toContain('astryx-metadata-list__dl--stacked-single');
      expect(stackedDl.attributes('style')).toBeUndefined();
    }
  });

  it('orientation=horizontal：flex 行 + label 强制 stacked（忽略 maxNumOfItems）', async () => {
    const html = await renderList({
      orientation: 'horizontal',
      maxNumOfItems: 1,
    });
    expect(html).toContain('data-orientation="horizontal"');
    expect(html).toContain('astryx-metadata-list__dl--horizontal');
    // 3 项也不折叠（horizontal 忽略 maxNumOfItems）。
    expect(html).not.toContain('aria-controls');
    expect(html).toContain('<div class="astryx-metadata-list-item');
  });

  it('title：文本渲染在 dl 之前；空字符串不渲染；0 渲染', async () => {
    const withTitle = await renderList({title: 'Details'});
    expect(withTitle).toContain('astryx-metadata-list__title');
    expect(withTitle).toContain('Details');

    const empty = await renderList({title: ''});
    expect(empty).not.toContain('astryx-metadata-list__title');

    const zero = mount(MetadataList, {props: {title: 0}});
    expect(zero.find('.astryx-metadata-list__title').text()).toBe('0');
  });

  it('maxNumOfItems：超出时折叠并渲染 Show more 按钮；点击展开为 Show less', async () => {
    const wrapper = mount(MetadataList, {
      props: {maxNumOfItems: 2},
      slots: {
        default: () => [
          h(MetadataListItem, {label: 'A'}, () => '1'),
          h(MetadataListItem, {label: 'B'}, () => '2'),
          h(MetadataListItem, {label: 'C'}, () => '3'),
        ],
      },
    });
    const button = wrapper.find('button');
    expect(button.text()).toBe('Show more');
    expect(button.attributes('type')).toBe('button');
    expect(button.attributes('aria-expanded')).toBe('false');
    const dl = wrapper.find('dl');
    expect(button.attributes('aria-controls')).toBe(dl.attributes('id'));
    expect(wrapper.text()).not.toContain('3');

    await button.trigger('click');
    expect(button.text()).toBe('Show less');
    expect(button.attributes('aria-expanded')).toBe('true');
    expect(wrapper.text()).toContain('3');
  });

  it('未超过 maxNumOfItems 时不渲染折叠按钮', () => {
    const wrapper = mount(MetadataList, {
      props: {maxNumOfItems: 5},
      slots: {default: () => [h(MetadataListItem, {label: 'A'}, () => '1')]},
    });
    expect(wrapper.find('button').exists()).toBe(false);
  });

  it('data-testid 落到根元素', () => {
    const wrapper = mount(MetadataList, {attrs: {'data-testid': 'meta'}});
    expect(wrapper.attributes('data-testid')).toBe('meta');
  });

  it('xstyle 合并进根元素内联样式', () => {
    const wrapper = mount(MetadataList, {props: {xstyle: {maxWidth: '40rem'}}});
    expect(wrapper.attributes('style')).toContain('max-width: 40rem');
  });
});

describe('MetadataListItem', () => {
  it('SSR：默认 side-by-side 输出 dt + dd（无稳定类的 dd）', async () => {
    const html = await ssr(h(MetadataListItem, {label: 'Name'}, () => 'Ada'));
    expect(html).toContain('<dt class="astryx-metadata-list-item');
    expect(html).toContain('Name');
    expect(html).toContain('<dd');
    expect(html).toContain('Ada');
  });

  it('data-testid：inline 分别为 -label / -value', () => {
    const wrapper = mount(MetadataListItem, {
      props: {label: 'Name'},
      attrs: {'data-testid': 'm'},
      slots: {default: () => 'Ada'},
    });
    expect(wrapper.find('dt').attributes('data-testid')).toBe('m-label');
    expect(wrapper.find('dd').attributes('data-testid')).toBe('m-value');
  });

  it('父级 label position=top 时 stack 成 div 包裹（官方 stacked 分支）', () => {
    const wrapper = mount(MetadataList, {
      props: {label: {position: 'top'}},
      slots: {
        default: () => h(MetadataListItem, {label: 'Name'}, () => 'Ada'),
      },
    });
    const item = wrapper.find('.astryx-metadata-list-item');
    expect(item.element.tagName).toBe('DIV');
    expect(item.classes()).toContain('astryx-metadata-list-item__stacked-wrapper');
    expect(item.find('dt').exists()).toBe(true);
    expect(item.find('dd').exists()).toBe(true);
  });

  it('父级 orientation=horizontal 时强制 stacked', () => {
    const wrapper = mount(MetadataList, {
      props: {orientation: 'horizontal'},
      slots: {
        default: () => h(MetadataListItem, {label: 'Name'}, () => 'Ada'),
      },
    });
    expect(wrapper.find('.astryx-metadata-list-item').element.tagName).toBe('DIV');
  });

  it('icon 插槽在标签文字之前渲染', () => {
    const wrapper = mount(MetadataListItem, {
      props: {label: 'Name'},
      slots: {default: () => 'Ada', icon: () => h('span', {class: 'icon'}, 'I')},
    });
    const dt = wrapper.find('dt');
    expect(dt.find('.astryx-metadata-list-item__icon').exists()).toBe(true);
    expect(dt.find('.icon').exists()).toBe(true);
  });

  it('xstyle 合并进 dt 内联样式', () => {
    const wrapper = mount(MetadataListItem, {
      props: {label: 'Name', xstyle: {color: 'red'}},
      slots: {default: () => 'Ada'},
    });
    expect(wrapper.find('dt').attributes('style')).toContain('color: red');
  });
});

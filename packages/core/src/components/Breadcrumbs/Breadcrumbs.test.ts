// Copyright (c) Meta Platforms, Inc. and affiliates.

/** @file Breadcrumbs.test.ts — SSR 结构 + 变体/分隔符上下文 + attrs 透传用例。 */

import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import Breadcrumbs from './Breadcrumbs.vue';
import BreadcrumbItem from './BreadcrumbItem.vue';

async function ssr(
  props: Record<string, unknown>,
  slots?: Record<string, unknown>,
) {
  return renderToString(
    createSSRApp({
      render: () => h(Breadcrumbs, props as never, slots as never),
    }),
  );
}

describe('Breadcrumbs SSR', () => {
  it('nav[aria-label] + ol 结构 + 稳定类名/data-variant', async () => {
    const html = await ssr(
      {},
      {default: () => [h('li', null, 'Home'), h('li', null, 'Page')]},
    );
    expect(html).toContain('<nav aria-label="Breadcrumb"');
    expect(html).toContain('astryx-breadcrumbs');
    expect(html).toContain('data-variant="default"');
    expect(html).toContain('<ol class="astryx-breadcrumbs__list">');
    expect(html).toContain('<li>Home</li>');
    expect(html).toContain('<li>Page</li>');
    // 只允许一层 ol（官方无额外包裹元素）。
    expect(html.match(/<ol/g)?.length).toBe(1);
  });

  it('variant=supporting 反射 data-variant', async () => {
    const html = await ssr({variant: 'supporting'}, {default: () => h('li', null, 'Home')});
    expect(html).toContain('data-variant="supporting"');
  });

  it('自定义 label 覆盖 aria-label', async () => {
    const html = await ssr({label: 'Trail'});
    expect(html).toContain('aria-label="Trail"');
  });

  it('空 trail 仍渲染 nav + 空 ol', async () => {
    const html = await ssr({});
    expect(html).toContain('<nav');
    expect(html).toMatch(/<ol class="astryx-breadcrumbs__list">(?:<!--.*?-->)*<\/ol>/);
    expect(html).not.toContain('<li');
  });

  it('className / data-testid 透传', async () => {
    const html = await ssr({'data-testid': 'trail', className: 'caller-class'});
    expect(html).toContain('data-testid="trail"');
    expect(html).toContain('caller-class');
  });
});

describe('Breadcrumbs 上下文 / 分隔符', () => {
  it('BreadcrumbItem 从上下文继承 variant 与分隔符', async () => {
    const wrapper = mount(Breadcrumbs, {
      props: {variant: 'supporting', separator: '›'},
      slots: {
        default: () => [
          h(BreadcrumbItem, {href: '/'}, {default: () => 'Home'}),
          h(BreadcrumbItem, {isCurrent: true}, {default: () => 'My'}),
        ],
      },
    });
    const lis = wrapper.findAll('li');
    expect(lis[0]!.attributes('data-variant')).toBe('supporting');
    expect(lis[1]!.attributes('data-variant')).toBe('supporting');
    // 每个 item 自带前导分隔符；自定义分隔符替换默认斜杠。
    expect(lis[0]!.find('.astryx-breadcrumb-item__separator').text()).toBe('›');
    expect(wrapper.html()).not.toContain('astryx-breadcrumb-item__separator-glyph');
    // 当前项 aria-current。
    expect(lis[1]!.find('[aria-current="page"]').exists()).toBe(true);
  });

  it('默认分隔符为包在镜像 span 中的 /', () => {
    const wrapper = mount(Breadcrumbs, {
      slots: {default: () => h(BreadcrumbItem, {href: '/'}, {default: () => 'Home'})},
    });
    const glyph = wrapper.find('.astryx-breadcrumb-item__separator-glyph');
    expect(glyph.exists()).toBe(true);
    expect(glyph.text()).toBe('/');
  });

  it('#separator 插槽渲染自定义元素分隔符（每个 item 重复）', () => {
    const wrapper = mount(Breadcrumbs, {
      slots: {
        separator: () => h('span', {class: 'custom-sep'}, '→'),
        default: () => [
          h(BreadcrumbItem, {href: '/'}, {default: () => 'Home'}),
          h(BreadcrumbItem, {isCurrent: true}, {default: () => 'My'}),
        ],
      },
    });
    const seps = wrapper.findAll('.custom-sep');
    expect(seps.length).toBe(2);
    expect(seps[0]!.text()).toBe('→');
    // 分隔符始终 aria-hidden。
    wrapper.findAll('.astryx-breadcrumb-item__separator').forEach(sep => {
      expect(sep.attributes('aria-hidden')).toBe('true');
    });
  });

  it('根元素 :ref 暴露 el，xstyle 落为内联样式', () => {
    const wrapper = mount(Breadcrumbs, {
      props: {xstyle: {marginBlockStart: '8px'}},
      slots: {default: () => h(BreadcrumbItem, {href: '/'}, {default: () => 'Home'})},
    });
    const nav = wrapper.find('nav');
    expect(nav.attributes('style')).toContain('margin-block-start: 8px');
    const exposed = wrapper.vm as unknown as {el: HTMLElement | null};
    expect(exposed.el).toBe(nav.element);
  });
});

// Copyright (c) Meta Platforms, Inc. and affiliates.
// ListItem 测试：SSR 结构 / 内容槽 / 交互（button/anchor）/ 禁用 / 选中 ARIA。

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import ListItem from './ListItem.vue';
import {createSwipe} from '../Swipe';

async function render(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({render: () => h(ListItem as Component, props)});
  return renderToString(app);
}
function mountItem(props: Record<string, unknown> = {}, slots: Record<string, () => unknown> = {}) {
  return mount(ListItem as Component, {props, slots});
}

describe('ListItem', () => {
  it('swipe：经 swipeWithItemKey 交给 Item，行渲染滑动面板', async () => {
    const swipe = createSwipe({
      swipeBehavior: 'commit',
      trailing: [{id: 'delete', label: 'Delete', onActivate: () => {}}],
    });
    const html = await render({label: 'Row', itemKey: 'row-1', swipe});
    expect(html).toContain('astryx-list-item');
    expect(html).toContain('astryx-item--swipe-host');
    expect(html).toContain('data-swipe-panel="trailing"');
    expect(html).toContain('Delete');
  });

  it('SSR 渲染 li：astryx-item + astryx-list-item + data-density / data-align', async () => {
    const html = await render({label: 'Hello'});
    expect(html).toContain('<li');
    expect(html).toContain('astryx-item');
    expect(html).toContain('astryx-list-item');
    expect(html).toContain('data-density="balanced"');
    expect(html).toContain('data-align="center"');
    expect(html).toContain('Hello');
  });

  it('string label / description 带单行截断类，description 有 id', async () => {
    const html = await render({label: 'Primary', description: 'Supporting'});
    expect(html).toContain('astryx-item__label--truncate');
    expect(html).toContain('astryx-item__description--truncate');
    expect(html).toMatch(/<span id="[^"]+" class="astryx-item__description/);
  });

  it('startContent / endContent 渲染为 start/end 槽', async () => {
    const html = await render({label: 'x', startContent: 'S', endContent: 'E'});
    expect(html).toMatch(/astryx-item__start[^>]*>S</);
    expect(html).toMatch(/astryx-item__end[^>]*>E</);
  });

  it('label / description / start / end 插槽优先于 props', () => {
    const wrapper = mountItem(
      {label: 'prop-label'},
      {
        label: () => 'slot-label',
        description: () => 'slot-desc',
        start: () => 'slot-start',
        end: () => 'slot-end',
      },
    );
    expect(wrapper.find('.astryx-item__label').text()).toBe('slot-label');
    expect(wrapper.find('.astryx-item__description').text()).toBe('slot-desc');
    expect(wrapper.find('.astryx-item__start').text()).toBe('slot-start');
    expect(wrapper.find('.astryx-item__end').text()).toBe('slot-end');
  });

  it('SSR：命名插槽经 Item 同名槽渲染（label/description/startContent/endContent）', async () => {
    const app = createSSRApp({
      render: () =>
        h(ListItem as Component, {}, {
          label: () => 'slot-label',
          description: () => 'slot-desc',
          start: () => 'slot-start',
          end: () => 'slot-end',
        }),
    });
    const html = await renderToString(app);
    expect(html).toMatch(/astryx-item__label[^>]*>.*?slot-label</);
    expect(html).toMatch(/astryx-item__description[^>]*>.*?slot-desc</);
    expect(html).toMatch(/astryx-item__start[^>]*>.*?slot-start</);
    expect(html).toMatch(/astryx-item__end[^>]*>.*?slot-end</);
  });

  it('xstyle / style 合并到根元素内联样式', () => {
    const wrapper = mountItem({label: 'x', xstyle: {'margin-top': '4px'}, style: {color: 'red'}});
    const style = (wrapper.find('li').element as HTMLElement).getAttribute('style') ?? '';
    expect(style).toContain('margin-top: 4px');
    expect(style).toContain('color: red');
  });

  it('ref → 暴露根元素 el（Item 的 el 转发）', () => {
    const wrapper = mountItem({label: 'x'});
    const exposed = wrapper.vm as unknown as {el: HTMLElement | null};
    expect(exposed.el).toBe(wrapper.element);
  });

  it('onClick 渲染隐形 button 并调用回调', async () => {
    const onClick = vi.fn();
    const wrapper = mountItem({label: 'x', onClick});
    const button = wrapper.find('button');
    expect(button.exists()).toBe(true);
    expect(button.attributes('type')).toBe('button');
    expect(wrapper.find('li').attributes('data-astryx-pressable')).toBe('');
    await button.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('href 渲染隐形 anchor，_blank 自动补 noopener noreferrer', async () => {
    const html = await render({label: 'Docs', href: '/docs', target: '_blank', rel: 'noreferrer'});
    expect(html).toContain('href="/docs"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noreferrer noopener"');
    expect(html).toContain('data-astryx-focus-owner');
  });

  it('href + isDisabled：anchor 改 role=link / tabindex=0 / 无 href', async () => {
    const html = await render({label: 'Docs', href: '/docs', isDisabled: true});
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('data-disabled="disabled"');
    expect(html).toContain('role="link"');
    expect(html).toContain('tabindex="0"');
    expect(html).not.toContain('href="/docs"');
  });

  it('isSelected 在 li 上回退为 aria-current="true"', async () => {
    const html = await render({label: 'Selected', isSelected: true});
    expect(html).toContain('aria-current="true"');
    expect(html).toContain('data-selected="selected"');
    expect(html).not.toContain('aria-selected');
  });

  it('role=option 且选中时写 aria-selected，不写 aria-current', async () => {
    const html = await render({label: 'Opt', isSelected: true, role: 'option'});
    expect(html).toContain('aria-selected="true"');
    expect(html).not.toContain('aria-current');
  });

  it('isDisabled 的 button 行拦下点击', async () => {
    const onClick = vi.fn();
    const wrapper = mountItem({label: 'x', onClick, isDisabled: true});
    const button = wrapper.find('button');
    expect(button.attributes('aria-disabled')).toBe('true');
    await button.trigger('click');
    expect(onClick).not.toHaveBeenCalled();
  });

  it('itemKey 反射 data-astryx-item-key', async () => {
    const html = await render({label: 'x', itemKey: 'row-a'});
    expect(html).toContain('data-astryx-item-key="row-a"');
  });

  it('align=start / first-line 反射 data-align 与修饰类', async () => {
    const start = await render({label: 'x', align: 'start'});
    expect(start).toContain('data-align="start"');
    expect(start).toContain('astryx-item--align-start');
    const firstLine = await render({label: 'x', align: 'first-line'});
    expect(firstLine).toContain('astryx-item--align-first-line');
  });

  it('interactiveEl（delegation）转发表面点击且不渲染第二个 tab stop', async () => {
    const control = document.createElement('button');
    const onControlClick = vi.fn();
    // 官方 Item 以 `dispatchEvent(new MouseEvent('click'))` 代理（不是调用
    // `.click()` 方法），所以这里监听事件而不是 spy 方法。
    control.addEventListener('click', onControlClick);
    const wrapper = mountItem({label: 'x', interactiveEl: control});
    expect(wrapper.find('button').exists()).toBe(false);
    expect(wrapper.find('li').attributes('data-pressable-container')).toBe('true');
    await wrapper.find('li').trigger('click');
    expect(onControlClick).toHaveBeenCalledTimes(1);
  });

  it('内部组合 Item（AstryxItem）：行布局 / 交互由 Item 承载', () => {
    const wrapper = mountItem({
      label: 'x',
      description: 'D',
      startContent: 'S',
      endContent: 'E',
    });
    // 子组件是 Item 本身（官方组合关系），不再是 ListItem 内联复刻的行布局。
    expect(wrapper.findComponent({name: 'AstryxItem'}).exists()).toBe(true);
    expect(wrapper.find('.astryx-item__start').text()).toBe('S');
    expect(wrapper.find('.astryx-item__content').exists()).toBe(true);
    expect(wrapper.find('.astryx-item__end').text()).toBe('E');
  });
});

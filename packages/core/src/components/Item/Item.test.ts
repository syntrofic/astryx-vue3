// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file Item.test.ts
 * @output Item 的 SSR 结构 + 行布局分支 + 交互（点击/键盘/委托）+ aria + 上下文
 * @position 契约 §7：SSR 不抛错、稳定类/data-*、每个枚举值、官方文档关键交互。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Item`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {afterEach, describe, expect, it, vi} from 'vitest';
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  provide,
  type Component,
} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import {Item} from './index';
import {createSwipe, swipeHostOf} from '../Swipe';
import {
  provideItemLabelNeeded,
  provideItemListRow,
  provideItemMarkerColumns,
  provideItemTrailing,
  useItemDescription,
} from './ItemContext';

async function render(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({render: () => h(Item as Component, props)});
  return renderToString(app);
}

function mountItem(
  props: Record<string, unknown> = {},
  slots: Record<string, () => unknown> = {},
  attrs: Record<string, unknown> = {},
) {
  return mount(Item as Component, {props, slots, attrs});
}

/** SSR 输出的第一个开始标签（属性顺序不参与断言）。 */
function rootTagOf(html: string): string {
  const end = html.indexOf('>');
  return end === -1 ? html : html.slice(0, end + 1);
}

afterEach(() => {
  vi.restoreAllMocks();
});

// ===========================================================================
// SSR 结构
// ===========================================================================
describe('Item — SSR 结构', () => {
  it('默认：稳定类 astryx-item + data-density / data-align（默认值也输出）', async () => {
    const html = await render({label: 'Item label'});
    const root = rootTagOf(html);
    expect(root).toMatch(/^<div /);
    expect(root).toContain('class="astryx-item"');
    expect(html).toContain('data-density="balanced"');
    expect(html).toContain('data-align="center"');
    expect(html).toContain('Item label');
    // 纯内容分支：没有隐形 button/anchor
    expect(html).not.toContain('<button');
    expect(html).not.toContain('<a ');
  });

  it('description：描述元素带 id，string 内容单行截断', async () => {
    const html = await render({label: 'Primary', description: 'Supporting'});
    expect(html).toContain('astryx-item__label--truncate');
    expect(html).toContain('astryx-item__description--truncate');
    expect(html).toMatch(/<span id="[^"]+" class="astryx-item__description/);
  });

  it('density 三个枚举值 → data-density', async () => {
    for (const density of ['compact', 'balanced', 'spacious']) {
      const html = await render({label: 'x', density});
      expect(html).toContain(`data-density="${density}"`);
    }
  });

  it('align 三个枚举值 → data-align + 对应内部修饰类；first-line 槽带 strut 类', async () => {
    const center = await render({label: 'x', align: 'center'});
    expect(center).toContain('data-align="center"');
    expect(center).not.toContain('astryx-item--align-center');

    const start = await render({label: 'x', align: 'start'});
    expect(start).toContain('data-align="start"');
    expect(start).toContain('astryx-item--align-start');

    const firstLine = await render({
      label: 'x',
      align: 'first-line',
      startContent: 'S',
      endContent: 'E',
    });
    expect(firstLine).toContain('data-align="first-line"');
    expect(firstLine).toContain('astryx-item--align-first-line');
    expect(firstLine).toContain('astryx-item__slot--first-line');
  });

  it('marker / startContent / endContent 按官方顺序渲染为直接 flex 子元素', async () => {
    const html = await render({
      label: 'L',
      marker: '1.',
      startContent: 'S',
      endContent: 'E',
    });
    const markerIndex = html.indexOf('>1.<');
    const startIndex = html.indexOf('astryx-item__start');
    const labelIndex = html.indexOf('astryx-item__label');
    const endIndex = html.indexOf('astryx-item__end');
    expect(markerIndex).toBeGreaterThan(-1);
    expect(markerIndex).toBeLessThan(startIndex);
    expect(startIndex).toBeLessThan(labelIndex);
    expect(labelIndex).toBeLessThan(endIndex);
  });

  it('layout=inline 且有描述：中央区域横向排列', async () => {
    const html = await render({label: 'L', description: 'D', layout: 'inline'});
    expect(html).toContain('astryx-item__content--inline');
    expect(html).toContain('astryx-item__label--inline');
    expect(html).toContain('astryx-item__description--inline');
  });

  it('layout=inline 但无描述：不出 inline 布局（官方 isInline 条件）', async () => {
    const html = await render({label: 'L', layout: 'inline'});
    expect(html).not.toContain('astryx-item__content--inline');
  });

  it('labelLines=1 单行截断；labelLines>1 多行 clamp + 内联行数变量', async () => {
    const one = await render({label: 'L', labelLines: 1});
    expect(one).toContain('astryx-item__label--truncate');
    expect(one).not.toContain('--astryx-item-label-lines');

    const two = await render({label: 'L', labelLines: 2});
    expect(two).toContain('astryx-item__label--clamp');
    expect(two).toContain('--astryx-item-label-lines:2');
  });

  it('descriptionLines>1 多行 clamp + 内联行数变量', async () => {
    const html = await render({label: 'L', description: 'D', descriptionLines: 3});
    expect(html).toContain('astryx-item__description--clamp');
    expect(html).toContain('--astryx-item-description-lines:3');
  });

  it('isSelected + 允许的 role → aria-selected；否则回退 aria-current', async () => {
    const option = await render({label: 'L', isSelected: true, role: 'option'});
    expect(option).toContain('aria-selected="true"');
    expect(option).not.toContain('aria-current');

    const plain = await render({label: 'L', isSelected: true});
    expect(plain).toContain('aria-current="true"');
    expect(plain).not.toContain('aria-selected');
    expect(plain).toContain('data-selected="selected"');
  });

  it('调用方 aria-current 优先于选中回退', async () => {
    const html = await render({label: 'L', 'aria-current': 'page'});
    expect(html).toContain('aria-current="page"');
  });

  it('isHighlighted / isDisabled 反射 data-*；禁用行 aria-disabled', async () => {
    const highlighted = await render({label: 'L', isHighlighted: true});
    expect(highlighted).toContain('data-highlighted="highlighted"');

    const disabled = await render({label: 'L', isDisabled: true});
    expect(disabled).toContain('data-disabled="disabled"');
    expect(disabled).toContain('aria-disabled="true"');
    expect(disabled).toContain('astryx-item--disabled');
  });

  it('禁用 + 父级 role：根元素不加 disabled 样式（内容仍变淡）', async () => {
    const html = await render({label: 'L', isDisabled: true, role: 'menuitem'});
    expect(html).toContain('aria-disabled="true"');
    expect(html).not.toContain('astryx-item--disabled');
    expect(html).toContain('astryx-item__content--disabled');
  });

  it('as 多态：li / span 改变根标签，attrs 保留', async () => {
    const li = await render({label: 'L', as: 'li'});
    expect(rootTagOf(li)).toMatch(/^<li /);
    expect(rootTagOf(li)).toContain('class="astryx-item"');
    const span = await render({label: 'L', as: 'span'});
    expect(rootTagOf(span)).toMatch(/^<span /);
    expect(rootTagOf(span)).toContain('class="astryx-item"');
  });

  it('调用方 attrs / style / xstyle 合并到根元素', async () => {
    const html = await render({
      label: 'L',
      id: 'item-id',
      'data-testid': 'item-x',
      style: {marginTop: '4px'},
    });
    expect(html).toContain('id="item-id"');
    expect(html).toContain('data-testid="item-x"');
    expect(html).toContain('margin-top:4px');

    const wrapper = mountItem(
      {label: 'L', xstyle: {backgroundColor: 'red'}},
      {},
      {class: 'consumer-item'},
    );
    const root = wrapper.element as HTMLElement;
    expect(root.classList.contains('astryx-item')).toBe(true);
    expect(root.classList.contains('consumer-item')).toBe(true);
    expect(root.style.backgroundColor).toBe('red');
  });

  it('swipe：行根接回 swipe 根样式与滑动层（官方 attach + SwipeActionsLayer）', async () => {
    const noop = () => {};
    const swipe = createSwipe({
      trailing: [{id: 'delete', label: 'Delete', onActivate: noop}],
    });
    expect(swipeHostOf(swipe)).not.toBeNull();
    const html = await render({label: 'L', swipe});
    expect(html).toContain('astryx-item');
    // 官方 swipeHostStyles.root 是静态样式 → 类；Vue 用 astryx-item--swipe-host。
    expect(html).toContain('astryx-item--swipe-host');
    // 面板是根的子节点（行不增加元素）。
    expect(html).toContain('data-swipe-panel="trailing"');
    expect(html).toContain('Delete');
  });

  it('swipe 不被服务（禁用 / option role）时不渲染面板', async () => {
    const swipe = createSwipe({
      trailing: [{id: 'delete', label: 'Delete', onActivate: () => {}}],
    });
    for (const props of [{isDisabled: true}, {role: 'option'}]) {
      const html = await render({label: 'L', swipe, ...props});
      expect(html).not.toContain('data-swipe-panel');
    }
  });

  it('deprecated swipeActions：SSR 不渲染懒加载层，行根带 swipe 根样式', async () => {
    const html = await render({
      label: 'L',
      swipeActions: {trailing: [{label: 'Delete', onActivate: () => {}}]},
      swipeBehavior: 'commit',
    });
    expect(html).toContain('astryx-item');
    expect(html).toContain('astryx-item--swipe-host');
    expect(html).not.toContain('data-swipe-panel');
  });
});

// ===========================================================================
// 交互：onClick / href
// ===========================================================================
describe('Item — 交互行', () => {
  it('onClick：渲染不可见 button，根元素展开 pressable；点击只调用一次', async () => {
    const onClick = vi.fn();
    const wrapper = mountItem({label: 'L', onClick});
    expect(wrapper.element.tagName).toBe('DIV');
    expect(
      (wrapper.element as HTMLElement).hasAttribute('data-astryx-pressable'),
    ).toBe(true);
    const button = wrapper.find('button');
    expect(button.exists()).toBe(true);
    expect(button.attributes('type')).toBe('button');
    expect(button.attributes('data-astryx-focus-owner')).toBe('');
    await button.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('点击根表面触发 onClick；点击嵌套交互元素不触发', async () => {
    const onClick = vi.fn();
    const innerClick = vi.fn();
    const wrapper = mountItem(
      {label: 'L', onClick},
      {
        startContent: () =>
          h('button', {class: 'inner', onClick: innerClick}, 'inner'),
      },
    );
    await wrapper.find('.inner').trigger('click');
    expect(innerClick).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();

    await wrapper.find('.astryx-item__label').trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('禁用行：点击不调用 onClick；Enter/Space 被拦截（aria-disabled 保持可达）', async () => {
    const onClick = vi.fn();
    const wrapper = mountItem({label: 'L', onClick, isDisabled: true});
    const button = wrapper.find('button');
    expect(button.attributes('aria-disabled')).toBe('true');

    await button.trigger('click');
    expect(onClick).not.toHaveBeenCalled();

    for (const key of ['Enter', ' ']) {
      const event = new KeyboardEvent('keydown', {key, cancelable: true});
      button.element.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    }
    // 其它按键不被拦截
    const other = new KeyboardEvent('keydown', {key: 'a', cancelable: true});
    button.element.dispatchEvent(other);
    expect(other.defaultPrevented).toBe(false);
  });

  it('href：渲染不可见 anchor（data-astryx-focus-owner）；target=_blank 自动补 rel', async () => {
    const html = await render({label: 'L', href: '/a', target: '_blank'});
    expect(html).toMatch(/<a [^>]*data-astryx-focus-owner(=""|\s|>)/);
    expect(html).toContain('href="/a"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');

    const withRel = await render({
      label: 'L',
      href: '/a',
      target: '_blank',
      rel: 'external',
    });
    expect(withRel).toContain('rel="external noopener noreferrer"');
  });

  it('href + isDisabled：anchor 改 role=link / tabindex=0 / 无 href', async () => {
    const html = await render({label: 'L', href: '/a', isDisabled: true});
    const anchor = html.match(/<a[^>]*>/)?.[0] ?? '';
    expect(anchor).toContain('role="link"');
    expect(anchor).toContain('aria-disabled="true"');
    expect(anchor).toContain('tabindex="0"');
    expect(anchor).not.toContain('href=');
  });

  it('as 传组件 + href：根元素即链接（地址落在根上，不渲染不可见 anchor）', async () => {
    const CustomLink = defineComponent({
      name: 'CustomLink',
      inheritAttrs: false,
      setup(_props, {attrs: linkAttrs, slots: linkSlots}) {
        return () => h('a', linkAttrs, linkSlots.default?.());
      },
    });
    const wrapper = mountItem({
      label: 'L',
      as: CustomLink,
      href: '/docs',
      target: '_blank',
      role: 'menuitem',
    });
    const anchor = wrapper.find('a');
    expect(anchor.exists()).toBe(true);
    expect(anchor.attributes('href')).toBe('/docs');
    expect(anchor.attributes('target')).toBe('_blank');
    expect(anchor.attributes('rel')).toBe('noopener noreferrer');
    expect(wrapper.find('.astryx-item__control').exists()).toBe(false);
    expect(
      (wrapper.element as HTMLElement).classList.contains(
        'astryx-item--link-root',
      ),
    ).toBe(true);
  });

  it('as 传组件 + href + 禁用：根元素不渲染目的地', () => {
    const CustomLink = defineComponent({
      name: 'CustomLink',
      inheritAttrs: false,
      setup(_props, {attrs: linkAttrs, slots: linkSlots}) {
        return () => h('a', linkAttrs, linkSlots.default?.());
      },
    });
    const wrapper = mountItem({
      label: 'L',
      as: CustomLink,
      href: '/docs',
      role: 'menuitem',
      isDisabled: true,
    });
    const anchor = wrapper.find('a');
    expect(anchor.attributes('href')).toBeUndefined();
    expect(anchor.attributes('aria-disabled')).toBe('true');
  });

  it('父级 role：onClick 直接落根元素，不渲染隐形 button（父级持有键盘访问）', async () => {
    const onClick = vi.fn();
    const wrapper = mountItem({label: 'L', onClick, role: 'menuitem'});
    expect(wrapper.element.getAttribute('role')).toBe('menuitem');
    expect(wrapper.find('button').exists()).toBe(false);
    expect(wrapper.find('a').exists()).toBe(false);
    await wrapper.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('交互行把 aria-current 移到获得焦点的元素（根元素不留 aria-current）', async () => {
    const withOnClick = await render({label: 'L', onClick: () => {}, isSelected: true});
    const rootTag = rootTagOf(withOnClick);
    expect(rootTag).not.toContain('aria-current');
    expect(withOnClick).toMatch(/aria-current="true"[^>]*data-astryx-focus-owner/);
  });
});

// ===========================================================================
// 交互：委托模式（interactiveEl）
// ===========================================================================
describe('Item — 委托模式（interactiveEl）', () => {
  it('不渲染隐形 button/anchor；根元素带 data-pressable-container；表面点击代理给控件', async () => {
    const control = document.createElement('input');
    control.type = 'checkbox';
    const controlClick = vi.fn();
    control.addEventListener('click', controlClick);
    document.body.appendChild(control);
    try {
      const wrapper = mountItem({label: 'L', interactiveEl: control});
      expect(wrapper.find('button').exists()).toBe(false);
      expect(wrapper.find('a').exists()).toBe(false);
      const root = wrapper.element as HTMLElement;
      expect(root.getAttribute('data-pressable-container')).toBe('true');
      await wrapper.trigger('click');
      expect(controlClick).toHaveBeenCalledTimes(1);
    } finally {
      control.remove();
    }
  });

  it('选中时把 aria-current 写到嵌套控件；卸载时移除', async () => {
    const control = document.createElement('input');
    document.body.appendChild(control);
    try {
      const wrapper = mountItem({
        label: 'L',
        interactiveEl: control,
        isSelected: true,
      });
      await nextTick();
      expect(control.getAttribute('aria-current')).toBe('true');
      wrapper.unmount();
      expect(control.hasAttribute('aria-current')).toBe(false);
    } finally {
      control.remove();
    }
  });

  it('控件自带 aria-current 时行不覆盖它', async () => {
    const control = document.createElement('input');
    control.setAttribute('aria-current', 'page');
    document.body.appendChild(control);
    try {
      mountItem({label: 'L', interactiveEl: control, isSelected: true});
      await nextTick();
      expect(control.getAttribute('aria-current')).toBe('page');
    } finally {
      control.remove();
    }
  });
});

// ===========================================================================
// 插槽 / 上下文接缝
// ===========================================================================
describe('Item — 插槽与上下文接缝', () => {
  it('label / description / startContent / endContent / marker 插槽优先于 props', () => {
    const wrapper = mountItem(
      {label: 'prop-label', marker: 'prop-marker'},
      {
        label: () => 'slot-label',
        description: () => 'slot-desc',
        startContent: () => 'slot-start',
        endContent: () => 'slot-end',
        marker: () => 'slot-marker',
      },
    );
    expect(wrapper.find('.astryx-item__label').text()).toBe('slot-label');
    expect(wrapper.find('.astryx-item__description').text()).toBe('slot-desc');
    expect(wrapper.find('.astryx-item__start').text()).toBe('slot-start');
    expect(wrapper.find('.astryx-item__end').text()).toBe('slot-end');
    expect(wrapper.text()).toContain('slot-marker');
  });

  it('accepts kebab-case start-content / end-content slots from templates', () => {
    const wrapper = mountItem(
      {label: 'prop-label'},
      {
        'start-content': () => 'kebab-start',
        'end-content': () => 'kebab-end',
      },
    );
    expect(wrapper.find('.astryx-item__start').text()).toBe('kebab-start');
    expect(wrapper.find('.astryx-item__end').text()).toBe('kebab-end');
  });

  it('富内容 label（VNode）不自动单行截断', async () => {
    const app = createSSRApp({
      render: () =>
        h(Item as Component, {label: h('strong', null, 'Rich')}),
    });
    const html = await renderToString(app);
    expect(html).toContain('<strong>Rich</strong>');
    expect(html).not.toContain('astryx-item__label--truncate');
  });

  it('描述 id 通过 ItemDescriptionContext 发布给插槽里的控件', () => {
    const Control = defineComponent({
      name: 'DescControl',
      setup() {
        const describedBy = useItemDescription();
        return () =>
          h('span', {
            class: 'control',
            'data-describedby': describedBy.value ?? '',
          });
      },
    });
    const wrapper = mountItem(
      {label: 'L', description: 'D'},
      {startContent: () => h(Control)},
    );
    const value = wrapper.find('.control').attributes('data-describedby');
    expect(value).toBeTruthy();
    expect(value).toBe(wrapper.find('.astryx-item__description').attributes('id'));
  });

  it('ItemLabelNeededContext：为 true 时标签元素才带 id 并发布', () => {
    const Host = defineComponent({
      setup() {
        provideItemLabelNeeded(true);
        return () => h(Item as Component, {label: 'L'});
      },
    });
    const wrapper = mount(Host);
    expect(wrapper.find('.astryx-item__label').attributes('id')).toBeTruthy();
  });

  it('ItemTrailingContext：在槽之后原样渲染（不再包 end 槽）', () => {
    const Host = defineComponent({
      setup() {
        provideItemTrailing(h('button', {class: 'trail'}, 'T'));
        return () => h(Item as Component, {label: 'L'});
      },
    });
    const wrapper = mount(Host);
    const root = wrapper.find('.astryx-item');
    const trail = wrapper.find('.trail');
    expect(trail.exists()).toBe(true);
    expect(trail.element.parentElement).toBe(root.element);
    expect(wrapper.find('.astryx-item__end').exists()).toBe(false);
  });

  it('ItemListRowContext + href：命中带/粗指针上的点击代理给行自己的 anchor', () => {
    const Host = defineComponent({
      setup() {
        provideItemListRow(true);
        return () => h(Item as Component, {label: 'L', href: '#x'});
      },
    });
    const wrapper = mount(Host);
    const root = wrapper.find('.astryx-item').element as HTMLElement;
    const anchor = wrapper.find('a');
    expect(anchor.attributes('href')).toBe('#x');

    const anchorClick = vi.fn();
    anchor.element.addEventListener('click', anchorClick);
    // 阻止 jsdom 对合成 anchor 点击执行真实导航（默认动作）。
    const preventNavigation = (event: Event): void => {
      if ((event.target as Element | null)?.tagName === 'A') {
        event.preventDefault();
      }
    };
    document.addEventListener('click', preventNavigation, true);
    try {
      // jsdom 的 getBoundingClientRect 全 0：clientX=10 落在「行内边距带」。
      root.dispatchEvent(
        new MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          detail: 1,
          clientX: 10,
          clientY: 10,
        }),
      );
    } finally {
      document.removeEventListener('click', preventNavigation, true);
    }
    expect(anchorClick).toHaveBeenCalledTimes(1);
  });

  it('ItemMarkerColumnsContext：marker 身份匹配时把内容包进 marker/content 两格', () => {
    const marker = h('span', {class: 'marker'}, 'M');
    const Host = defineComponent({
      setup() {
        provideItemMarkerColumns(marker);
        return () => h(Item as Component, {label: 'L', marker});
      },
    });
    const wrapper = mount(Host);
    const cell = wrapper.find('.astryx-item__marker-content');
    expect(cell.exists()).toBe(true);
    expect(cell.attributes('data-astryx-focus-owner')).toBe('group');
    expect(cell.find('.astryx-item__label').exists()).toBe(true);
  });
});

// ===========================================================================
// 样式契约
// ===========================================================================
describe('Item — 样式契约', () => {
  it('稳定类与 all data-* 反射逐字符一致', async () => {
    const html = await render({
      label: 'L',
      density: 'spacious',
      align: 'first-line',
      isHighlighted: true,
      isSelected: true,
      isDisabled: true,
    });
    expect(html).toContain('class="astryx-item');
    expect(html).toContain('data-density="spacious"');
    expect(html).toContain('data-align="first-line"');
    expect(html).toContain('data-highlighted="highlighted"');
    expect(html).toContain('data-selected="selected"');
    expect(html).toContain('data-disabled="disabled"');
  });

  it('未提供的状态不输出 data-*（null 不反射）', async () => {
    const html = await render({label: 'L'});
    expect(html).not.toContain('data-highlighted');
    expect(html).not.toContain('data-selected');
    expect(html).not.toContain('data-disabled');
  });

  it('根元素暴露 el（官方 ref 转发语义）', () => {
    const wrapper = mountItem({label: 'L'});
    const exposed = wrapper.vm as unknown as {el: HTMLElement | null};
    expect(exposed.el).toBe(wrapper.element);
  });
});

describe('Item — 触摸按压合成层（rowPressLayerStyles.cell）', () => {
  it('pressLayer.css 复刻粗指针合成层 / 释放动画 / Reduce Motion 上限', () => {
    const css = readFileSync(
      join(process.cwd(), 'packages/core/src/components/Item/pressLayer.css'),
      'utf8',
    );
    expect(css).toContain('@media (pointer: coarse)');
    expect(css).toContain("[data-astryx-press='on']");
    expect(css).toContain('isolation: isolate;');
    expect(css).toContain('background-color: var(--color-overlay-pressed);');
    expect(css).toContain('z-index: -1;');
    expect(css).toContain('animation-name: astryx-item-press-layer-release;');
    expect(css).toContain('animation-duration: var(--duration-exit);');
    expect(css).toContain('animation-timing-function: var(--ease-exit);');
    expect(css).toContain('min(var(--duration-exit), 200ms)');
    expect(css).toContain('@keyframes astryx-item-press-layer-release');
    // 强度变量与细指针主线程释放动画（官方 pressStrength/pressReleaseAnimation）。
    expect(css).toContain('--astryx-press-alpha: 1;');
    expect(css).toContain('animation-name: astryx-item-press-release;');
    expect(css).toContain('@keyframes astryx-item-press-release');
    // 粗指针下强度释放动画关闭（官方 x6su2wr），由 ::before 层接管。
    expect(css).toContain('animation-name: none;');
  });

  it('pressLayer.css 复刻 travelling row / raisedSwipeRow / overDividers', () => {
    const css = readFileSync(
      join(process.cwd(), 'packages/core/src/components/Item/pressLayer.css'),
      'utf8',
    );
    expect(css).toContain('.astryx-list-item[data-astryx-travelling]');
    expect(css).toContain('z-index: 2;');
    expect(css).toContain('box-shadow: inset 0 0 0 100vmax var(--color-background-surface);');
    expect(css).toContain('--_travelling-surface: inset 0 0 0 100vmax var(--color-background-surface);');
    expect(css).toContain('.astryx-list-item.astryx-item--interactive.astryx-item--swipe-host');
    expect(css).toContain('box-shadow: var(--_travelling-surface, none);');
    expect(css).toContain('0 calc(-1 * var(--border-width)) 0 0 var(--color-overlay-hover), var(--_travelling-surface, 0 0 transparent);');
    expect(css).toContain('top: calc(-1 * var(--border-width));');
    expect(css).toContain('bottom: calc(-1 * var(--border-width));');
  });

  it('Item.vue 的 image 臂在粗指针下让位给合成层（与臂同守卫同 specificity）', () => {
    const vue = readFileSync(
      join(process.cwd(), 'packages/core/src/components/Item/Item.vue'),
      'utf8',
    );
    // 粗指针下按压 image 为 none（官方 cell 的覆盖），且与 image 臂同守卫，
    // 否则细指针臂的 specificity 会压过让位规则，按压色与合成层双份叠加。
    const coarseBlocks = [
      ...vue.matchAll(
        /@media \(pointer: coarse\) \{[\s\S]*?background-image: none;[\s\S]*?\}\s*\}/g,
      ),
    ];
    expect(coarseBlocks.length).toBeGreaterThan(0);
    expect(vue).toContain('background-image: none;');
    // 官方 ENABLED 守卫不含 data-astryx-press-held（官方编译 CSS 从不引用它；
    // 选择器里的方括号形式不得出现）。
    expect(vue).not.toContain('[data-astryx-press-held]');
    // 控制器作画期间颜色臂让位（官方 x13ugjdw/xl8sb5e）。
    expect(vue).toMatch(/\[data-astryx-press='on'\], \[data-astryx-press='fading'\]\) \{\s*background-color: transparent;/);
  });
});

describe('Item — useFocusAcrossSwap（RowAnchor 替换时焦点迁移）', () => {
  it('自定义 link 组件 ↔ 原生 a 替换时，焦点掉到页面则还给新元素', async () => {
    const RouterLink = defineComponent({
      props: {href: {type: String, default: undefined}, to: {type: String, default: undefined}},
      setup(props, {slots}) {
        return () => h('a', {href: props.href ?? props.to}, slots.default?.());
      },
    });
    const {ref} = await import('vue');
    const {default: LinkProvider} = await import('../Link/LinkProvider.vue');
    const isDisabled = ref(false);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(LinkProvider, {component: RouterLink}, {
              default: () => h(Item, {label: 'Row', href: '/x', isDisabled: isDisabled.value}),
            });
        },
      }),
      {attachTo: document.body},
    );
    const anchor = wrapper.element.querySelector(
      'a.astryx-item__control--anchor',
    ) as HTMLAnchorElement | null;
    expect(anchor).not.toBeNull();
    anchor!.focus();
    expect(document.activeElement).toBe(anchor);
    // 变成禁用：RowAnchor 从 RouterLink 换成原生 a，旧节点被移除、焦点掉到页面。
    isDisabled.value = true;
    await nextTick();
    await nextTick();
    const nextAnchor = wrapper.element.querySelector(
      'a.astryx-item__control--anchor',
    ) as HTMLAnchorElement | null;
    expect(nextAnchor).not.toBeNull();
    expect(nextAnchor).not.toBe(anchor);
    expect(document.activeElement).toBe(nextAnchor);
    wrapper.unmount();
  });

  it('原生 a 未换节点时不抢焦点（同节点 detach/re-attach 语义）', async () => {
    const wrapper = mount(Item as Component, {
      props: {label: 'Row', href: '/x'},
      attachTo: document.body,
    });
    const anchor = wrapper.find('a.astryx-item__control--anchor').element as HTMLAnchorElement;
    anchor.focus();
    expect(document.activeElement).toBe(anchor);
    // 切换禁用让原生 a 在同一个 `<a>` 元素上 patch（无类型替换）。
    await wrapper.setProps({isDisabled: false});
    await nextTick();
    expect(document.activeElement).toBe(anchor);
    wrapper.unmount();
  });
});

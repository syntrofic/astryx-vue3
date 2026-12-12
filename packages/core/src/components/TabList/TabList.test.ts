// Copyright (c) Meta Platforms, Inc. and affiliates.
// TabList 家族测试：容器 SSR 结构 / nav vs tabs 模式 / Tab 语义与 ARIA /
// TabMenu 触发器 / 键盘导航 / 选择事件。

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import TabList from './TabList.vue';
import Tab from './Tab.vue';
import TabMenu from './TabMenu.vue';
import type {TabListEdge} from './index';

async function render(
  props: Record<string, unknown> = {},
  slots: Record<string, () => unknown> = {},
): Promise<string> {
  const app = createSSRApp({render: () => h(TabList as Component, props, slots)});
  return renderToString(app);
}

function mountTabs(props: Record<string, unknown> = {}, withMenu = false) {
  return mount(TabList as Component, {
    props,
    slots: {
      default: () => [
        h(Tab as Component, {value: 'home', label: 'Home'}),
        h(Tab as Component, {value: 'settings', label: 'Settings'}),
        h(Tab as Component, {value: 'profile', label: 'Profile'}),
        ...(withMenu
          ? [
              h(TabMenu as Component, {
                label: 'More',
                options: [
                  {value: 'analytics', label: 'Analytics'},
                  {value: 'reports', label: 'Reports'},
                ],
              }),
            ]
          : []),
      ],
    },
    attachTo: document.body,
  });
}

describe('TabList', () => {
  it('SSR 默认渲染 nav + astryx-tab-list + data-size + 默认 aria-label', async () => {
    const html = await render({value: 'home'});
    expect(html).toContain('<nav');
    expect(html).toContain('astryx-tab-list');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('aria-label="Tabs"');
    expect(html).toContain('data-astryx-edge-comp');
    expect(html).toContain('astryx-tab-strip');
    expect(html).toContain('<template>');
  });

  it('role=tablist 时外层 div、内层 role=tablist + aria-label', async () => {
    const html = await render({value: 'home', role: 'tablist', 'aria-label': 'Sections'});
    expect(html).not.toContain('<nav');
    expect(html).toContain('<div');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('aria-label="Sections"');
  });

  it('size / layout / hasDivider / isFullBleed 反射内部修饰类', async () => {
    const html = await render({value: 'home', size: 'lg', layout: 'fill', hasDivider: true, isFullBleed: true});
    expect(html).toContain('data-size="lg"');
    expect(html).toContain('astryx-tab-list--fill');
    expect(html).toContain('astryx-tab-list--divider');
    expect(html).toContain('astryx-tab-list--full-bleed');
  });

  it('overflow=visible 时 strip 不带 scroll 类', async () => {
    const html = await render({value: 'home', overflow: 'visible'});
    expect(html).not.toContain('astryx-tab-strip--scroll');
  });

  it.each<[TabListEdge, boolean, boolean, boolean]>([
    ['padded', false, false, false],
    ['bleed', false, false, true],
    ['outset', true, true, false],
    ['outsetStart', true, false, false],
    ['outsetEnd', false, true, false],
  ])('edge=%s aligns the requested logical sides and overrides isFullBleed', async (edge, start, end, bleed) => {
    const html = await render({value: 'a', edge, isFullBleed: !bleed});
    expect(html.includes('astryx-tab-list--outset-start')).toBe(start);
    expect(html.includes('astryx-tab-list--outset-end')).toBe(end);
    expect(html.includes('astryx-tab-list--full-bleed')).toBe(bleed);
    expect(html.includes('astryx-tab-strip--full-bleed')).toBe(bleed);
    expect(html).not.toContain(' edge=');
  });

  it('fill ignores outset alignment while retaining the divider and explicit bleed', async () => {
    const props = {value: 'a', layout: 'fill', hasDivider: true};
    expect(await render({...props, edge: 'outset'})).not.toContain('astryx-tab-list--outset');
    expect(await render({...props, edge: 'bleed'})).toContain('astryx-tab-list--full-bleed');
  });

  it('nav 模式 Tab 用 aria-current；tabs 模式用 role=tab + aria-selected + aria-controls', () => {
    const nav = mountTabs({value: 'home'});
    const navStops = nav.findAll('[data-tab-value]');
    expect(navStops[0]!.attributes('aria-current')).toBe('true');
    expect(navStops[1]!.attributes('aria-current')).toBeUndefined();
    expect(navStops[0]!.classes()).toContain('astryx-tab');
    expect(navStops[0]!.attributes('data-selected')).toBe('selected');
    expect(navStops[0]!.attributes('tabindex')).toBe('0');
    expect(navStops[1]!.attributes('tabindex')).toBe('-1');

    nav.unmount();
    const tabs = mount(TabList as Component, {
      props: {value: 'home', role: 'tablist', 'aria-label': 'Sections'},
      slots: {
        default: () => [
          h(Tab as Component, {value: 'home', label: 'Home', panelId: 'panel-home'}),
          h(Tab as Component, {value: 'settings', label: 'Settings', panelId: 'panel-settings'}),
        ],
      },
      attachTo: document.body,
    });
    const tabStops = tabs.findAll('[role="tab"]');
    expect(tabStops.length).toBe(2);
    expect(tabStops[0]!.attributes('aria-selected')).toBe('true');
    expect(tabStops[1]!.attributes('aria-selected')).toBe('false');
    expect(tabStops[0]!.attributes('aria-controls')).toBe('panel-home');
    expect(tabStops[1]!.attributes('aria-controls')).toBe('panel-settings');
    expect(tabStops[0]!.attributes('aria-current')).toBeUndefined();
  });

  it('点击 Tab 触发 onChange + update:value', async () => {
    const onChange = vi.fn();
    const wrapper = mountTabs({value: 'home', onChange});
    await wrapper.findAll('[data-tab-value]')[1]!.trigger('click');
    expect(onChange).toHaveBeenCalledWith('settings');
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['settings']);
  });

  it('Tab 渲染 hover 层 / label（含 sizer）/ indicator', () => {
    const wrapper = mountTabs({value: 'home'});
    const first = wrapper.findAll('[data-tab-value]')[0]!;
    expect(first.find('.astryx-tab__hover').exists()).toBe(true);
    expect(first.find('.astryx-tab__label-text').text()).toBe('Home');
    expect(first.find('.astryx-tab__label-sizer').attributes('aria-hidden')).toBe('true');
    const indicator = first.find('.astryx-tab-indicator');
    expect(indicator.exists()).toBe(true);
    expect(indicator.attributes('data-selected')).toBe('selected');
  });

  it('方向键移动焦点（roving tabindex），Home/End 跳首尾', async () => {
    const wrapper = mountTabs({value: 'home'});
    await nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    const stops = wrapper.findAll('[data-tab-value]');
    (stops[0]!.element as HTMLElement).focus();
    await wrapper.find('nav').trigger('keydown', {key: 'ArrowRight'});
    expect(document.activeElement).toBe(stops[1]!.element);
    await wrapper.find('nav').trigger('keydown', {key: 'End'});
    expect(document.activeElement).toBe(stops[2]!.element);
    await wrapper.find('nav').trigger('keydown', {key: 'Home'});
    expect(document.activeElement).toBe(stops[0]!.element);
  });

  it('Tab href 在 nav 模式渲染 <a>；tabs 模式忽略 href', async () => {
    const nav = await render({value: 'home'}, {
      default: () => h(Tab as Component, {value: 'home', label: 'Home', href: '/home'}),
    });
    expect(nav).toContain('<a');
    expect(nav).toContain('href="/home"');
    const tabs = await render({value: 'home', role: 'tablist'}, {
      default: () => h(Tab as Component, {value: 'home', label: 'Home', href: '/home'}),
    });
    expect(tabs).toContain('<button');
    expect(tabs).not.toContain('href="/home"');
  });

  it('isLabelHidden 时写 aria-label 且不渲染 label 文本', async () => {
    const html = await render({value: 'home'}, {
      default: () => h(Tab as Component, {value: 'home', label: 'Home', isLabelHidden: true}),
    });
    expect(html).toContain('aria-label="Home"');
    expect(html).not.toContain('astryx-tab__label-text');
  });

  it('TabMenu 触发器：aria-haspopup/aria-expanded/aria-controls/data-tab-menu', () => {
    const wrapper = mountTabs({value: 'home'}, true);
    const trigger = wrapper.find('[data-tab-menu]');
    expect(trigger.exists()).toBe(true);
    expect(trigger.attributes('aria-haspopup')).toBe('menu');
    expect(trigger.attributes('aria-expanded')).toBe('false');
    expect(trigger.attributes('aria-controls')).toBeTruthy();
    expect(trigger.attributes('tabindex')).toBe('-1');
    expect(trigger.text()).toContain('More');
  });

  it('TabMenu 选中 option 时 tabindex=0、trigger 文本与 indicator', () => {
    const wrapper = mount(TabList as Component, {
      props: {value: 'reports'},
      slots: {
        default: () => [
          h(Tab as Component, {value: 'home', label: 'Home'}),
          h(TabMenu as Component, {
            label: 'More',
            options: [{value: 'analytics', label: 'Analytics'}, {value: 'reports', label: 'Reports'}],
          }),
        ],
      },
      attachTo: document.body,
    });
    const trigger = wrapper.find('[data-tab-menu]');
    expect(trigger.attributes('tabindex')).toBe('0');
    expect(trigger.text()).toContain('Reports');
    expect(trigger.find('.astryx-tab-indicator').attributes('data-selected')).toBe('selected');
  });

  it('disabled 的 Tab 点击不选中', async () => {
    const onChange = vi.fn();
    const wrapper = mount(TabList as Component, {
      props: {value: 'home', onChange},
      slots: {
        default: () => [
          h(Tab as Component, {value: 'home', label: 'Home'}),
          h(Tab as Component, {value: 'settings', label: 'Settings', 'aria-disabled': true}),
        ],
      },
      attachTo: document.body,
    });
    const stop = wrapper.findAll('[data-tab-value]')[1]!;
    expect(stop.attributes('aria-disabled')).toBe('true');
    await stop.trigger('click');
    expect(onChange).not.toHaveBeenCalled();
  });
});

it('applies Layout edge compensation to the strip and both built-in stop types', () => {
  const wrapper = mountTabs({value: 'home', edge: 'outsetEnd'}, true);
  try {
    expect(wrapper.classes()).toContain('astryx-tab-list__edge');
    expect(wrapper.classes()).toContain('astryx-tab-list__edge--outset-end');
    expect(wrapper.classes()).not.toContain('astryx-tab-list__edge--outset-start');
    const strip = wrapper.get('.astryx-tab-list__edge-strip');
    expect(strip.findAll('.astryx-tab-list__edge-stop[data-tab-value]')).toHaveLength(3);
    expect(strip.get('[data-tab-menu]').classes()).toContain('astryx-tab-list__edge-stop');
  } finally {
    wrapper.unmount();
  }
});

// Copyright (c) Meta Platforms, Inc. and affiliates.
// 浮层表面所有权回归测试：验证官方「外层定位 Layer + 内层 astryx-popover 表面」
// 双层结构在打开态 DOM 中的所有权落点（SSR 关闭态只剩哨兵，覆盖不到）。
//
// 官方事实来源（0b48882）：
// - usePopover.tsx render：layer.render(children, props) 创建外层定位层；
//   usePopover 无条件创建内层表面 div（contentRef），拥有 astryx-popover +
//   surfaceTarget 稳定类、表面视觉、role/aria、hook 级 xstyle；
// - 外层 Layer 拥有 render 级 xstyle/style（min-width、margin、offset 几何），
//   不得携带 astryx-popover / surfaceTarget 类；
// - role:'none' 不产出任何 role 属性；role:'dialog' 仅在打开态产出
//   role/aria-modal/aria-label，tabIndex=-1 恒定由 role 配置控制；
// - layerAnimations 是 opt-in 且落在「填充层的元素」（内层表面），外层
//   anchored layer 自身永不播放（Chromium 每帧重排）。

import {afterEach, describe, expect, it} from 'vitest';
import {nextTick, type Component} from 'vue';
import {flushPromises, mount} from '@vue/test-utils';
import Selector from '../Selector/Selector.vue';
import MultiSelector from '../MultiSelector/MultiSelector.vue';
import DateTimeInput from '../DateTimeInput/DateTimeInput.vue';
import BaseTypeahead from '../Typeahead/BaseTypeahead.vue';
import DropdownMenu from '../DropdownMenu/DropdownMenu.vue';
import Popover from './Popover.vue';
import PopoverSurface from './PopoverSurface.vue';

const mountedWrappers: Array<{unmount: () => void}> = [];

afterEach(() => {
  while (mountedWrappers.length > 0) {
    mountedWrappers.pop()?.unmount();
  }
  document.body.innerHTML = '';
});

function mountComponent(component: Component, props: Record<string, unknown>) {
  const wrapper = mount(component, {props, attachTo: document.body});
  mountedWrappers.push(wrapper);
  return wrapper;
}

function layerRootOf(surface: HTMLElement): HTMLElement | null {
  return surface.closest('.astryx-layer__root');
}

function expectTwoLayerStructure(surfaceTargetClass: string) {
  const surface = document.querySelector<HTMLElement>('.astryx-popover');
  expect(surface, '内层 astryx-popover 表面存在').not.toBeNull();
  expect(surface!.classList.contains(surfaceTargetClass)).toBe(true);
  const layer = layerRootOf(surface!);
  expect(layer, '表面位于外层定位 Layer 内').not.toBeNull();
  // 外层 Layer 不得携带表面契约类（所有权在内层）。
  expect(layer!.classList.contains('astryx-popover')).toBe(false);
  expect(layer!.classList.contains(surfaceTargetClass)).toBe(false);
  // 迁移消费方的入场动画所有权在表面；外层 Layer  suppressed。
  expect(layer!.classList.contains('astryx-layer__no-entrance')).toBe(true);
  return {surface: surface!, layer: layer!};
}

describe('popover surface ownership (bare usePopover consumers)', () => {
  it('hides the positioning layer while a required anchor is missing', async () => {
    const anchor = document.createElement('button');
    document.body.append(anchor);
    const wrapper = mountComponent(PopoverSurface, {
      open: true, anchor, waitsForAnchor: true, placement: 'below', alignment: 'start',
      role: 'none', isModal: false, hasCloseButton: false, hasAutoFocus: false,
      hasLightDismiss: false, hasEscapeDismiss: false,
    });
    await flushPromises();
    await wrapper.setProps({anchor: null});
    expect(document.querySelector('.astryx-layer__root.astryx-popover--unanchored')).toBeTruthy();
    await wrapper.setProps({anchor});
    expect(document.querySelector('.astryx-layer__root')).toBeTruthy();
    expect(document.querySelector('.astryx-popover--unanchored')).toBeNull();
  });

  it('Selector: surface owns astryx-popover + selector-popup, content, entrance animation; layer owns min-width cascade', async () => {
    mountComponent(Selector as Component, {
      label: 'Fruit',
      options: ['Apple', 'Banana'],
      isDefaultOpen: true,
    });
    await nextTick();
    await nextTick();
    const {surface, layer} = expectTwoLayerStructure('astryx-selector-popup');
    // role:'none' 不产出任何 role 属性。
    expect(surface.getAttribute('role')).toBeNull();
    // 内容（listbox）在内层表面里。
    const listbox = surface.querySelector('[role="listbox"]');
    expect(listbox, 'listbox 在内层表面内').not.toBeNull();
    // 官方 layerAnimations 是 StyleX 类，所有权在表面；不是 inline style。
    expect(surface.classList.contains('astryx-popover--enter-below')).toBe(true);
    expect(surface.style.animationName ?? '').toBe('');
    expect(layer.style.animationName ?? '').toBe('');
    // min-width 级联（anchor-size(width) clamp）是外层 Layer 所有权。
    expect(layer.classList.contains('astryx-selector__popup')).toBe(true);
  });

  it('MultiSelector: surface owns astryx-popover + multi-selector-popup; no entrance animation upstream', async () => {
    mountComponent(MultiSelector as Component, {
      label: 'Fruit',
      options: [
        {value: 'a', label: 'Apple'},
        {value: 'b', label: 'Banana'},
      ],
      isDefaultOpen: true,
    });
    await nextTick();
    await nextTick();
    const {surface, layer} = expectTwoLayerStructure('astryx-multi-selector-popup');
    expect(surface.getAttribute('role')).toBeNull();
    expect(surface.querySelector('[role="listbox"]')).not.toBeNull();
    // 官方 MultiSelector 不传 hook xstyle：表面无入场动画 inline。
    expect(surface.style.animationName ?? '').toBe('');
    expect(layer.classList.contains('astryx-multi-selector__popup')).toBe(true);
  });

  it('Typeahead: surface owns typeahead-popup; menuWidth/min-width stays on the outer layer', async () => {
    const wrapper = mountComponent(BaseTypeahead as Component, {
      label: 'Search',
      placeholder: 'Search',
      searchSource: {
        bootstrap: () => [
          {id: 'a', label: 'Alpha'},
          {id: 'b', label: 'Beta'},
        ],
        search: () => [],
      },
      menuWidth: 320,
      hasEntriesOnFocus: true,
    });
    await wrapper.get('input').trigger('focus');
    await flushPromises();
    await nextTick();
    expect(document.querySelectorAll('[role="option"]').length).toBeGreaterThan(0);
    const {surface, layer} = expectTwoLayerStructure('astryx-typeahead-popup');
    // 非 dialog menu：role 'none' 不产出 role 属性。
    expect(surface.getAttribute('role')).toBeNull();
    // custom width 变量/min-width 是外层 Layer 所有权（render xstyle）。
    expect(layer.classList.contains('astryx-base-typeahead__popover')).toBe(true);
    expect(layer.style.getPropertyValue('--astryx-typeahead-menu-width')).toBe('320px');
  });

  it('DateTimeInput preset-time listbox: surface paints popover; listbox keeps no background/shadow inline', async () => {
    const wrapper = mountComponent(DateTimeInput as Component, {
      label: 'Meeting',
      value: '2026-01-15T14:30',
      hourFormat: '24h',
      timeOptionInterval: 15,
    });
    const inputs = wrapper.findAll('input');
    const timeInput = inputs[inputs.length - 1]!;
    await timeInput.trigger('click');
    await nextTick();
    await nextTick();
    const listbox = document.querySelector<HTMLElement>('[role="listbox"]');
    expect(listbox, '点击时间字段打开预设列表').not.toBeNull();
    const surface = listbox!.closest('.astryx-popover') as HTMLElement | null;
    expect(surface, 'listbox 在 astryx-popover 表面内').not.toBeNull();
    // listbox 不再绘制背景/阴影（表面视觉归 popover 表面）。
    expect(listbox!.style.background ?? '').toBe('');
    expect(listbox!.style.boxShadow ?? '').toBe('');
    const layer = layerRootOf(surface!);
    // 外层无 role（官方 render 不传 role）；入场 suppressed。
    expect(layer?.getAttribute('role')).toBeNull();
    expect(layer?.classList.contains('astryx-layer__no-entrance')).toBe(true);
    // 表面 role:'none' 不产出 role；无入场动画。
    expect(surface!.getAttribute('role')).toBeNull();
    expect(surface!.style.animationName ?? '').toBe('');
  });

  it('DropdownMenu: menu/listbox parts live in the inner popover surface; the layer owns viewport sizing only', async () => {
    mountComponent(DropdownMenu as Component, {
      button: {label: 'Actions'},
      items: [{label: 'Edit'}, {label: 'Delete', variant: 'destructive'}],
      isMenuOpen: true,
    });
    await flushPromises();
    await nextTick();
    const menu = document.querySelector<HTMLElement>('[role="menu"]');
    expect(menu).not.toBeNull();
    const surface = menu!.closest('.astryx-popover') as HTMLElement | null;
    expect(surface, 'menu 在内层 astryx-popover 表面内').not.toBeNull();
    const layer = layerRootOf(surface!);
    expect(layer, '表面位于外层定位 Layer 内').not.toBeNull();
    expect(layer!.classList.contains('astryx-popover')).toBe(false);
    expect(layer!.classList.contains('astryx-dropdown-menu__popover-viewport')).toBe(true);
    expect(layer!.classList.contains('astryx-layer__no-entrance')).toBe(true);
    // usePopover 的隐藏 close button 被 DropdownMenu 显式关闭（hasCloseButton:false）。
    expect(surface!.querySelector('[data-astryx-popover-fallback-close]')).toBeNull();
    // 菜单表面没有自己的 id/role 复制：id 在 menu 元素上，role 在内层表面只在 regions 模式出现。
    expect(surface!.id).toBe('');
    expect(surface!.getAttribute('role')).toBeNull();
  });

  it('public Popover: aria-controls names the outer layer id; the inner surface carries no duplicate id', async () => {
    const wrapper = mount(Popover as Component, {
      attachTo: document.body,
      props: {content: 'Popover content', label: 'Popover', isOpen: true},
      slots: {default: '<button type="button">Open</button>'},
    });
    mountedWrappers.push(wrapper);
    await flushPromises();
    await nextTick();
    const surface = document.querySelector<HTMLElement>('.astryx-popover');
    expect(surface).not.toBeNull();
    const layer = layerRootOf(surface!);
    expect(layer).not.toBeNull();
    expect(layer!.id).not.toBe('');
    expect(surface!.id).toBe('');
    expect(surface!.closest('[popover]')).toBe(layer);
    const trigger = document.querySelector<HTMLElement>('button');
    expect(trigger?.getAttribute('aria-controls')).toBe(layer!.id);
  });
});

// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Collapsible.test.ts
 * @output Collapsible 的 SSR 结构 + aria 连线 + 受控/非受控 + 禁用 + chevron
 *   位置 + 关闭时焦点归还 + useCollapsible hook
 * @position 契约 §7；重点锁定 `aria-expanded` / `aria-controls` / `data-open` /
 *   `data-chevron-position` / `data-disabled` 与关闭态行为。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Collapsible`
 */

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, ref, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import Collapsible from './Collapsible.vue';
import CollapsibleGroup from './CollapsibleGroup.vue';
import {useCollapsible} from './useCollapsible';
import type {CollapsibleChevronPosition} from './Collapsible.types';

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(
  props: Record<string, unknown> = {},
  slots?: Record<string, () => unknown>,
): Promise<string> {
  const app = createSSRApp({
    render: () => h(Collapsible as Component, props, slots as never),
  });
  return stripComments(await renderToString(app));
}

function mountCollapsible(
  props: Record<string, unknown> = {},
  slots?: Record<string, () => unknown>,
) {
  return mount(Collapsible as Component, {props, slots: slots as never});
}

describe('Collapsible — SSR 结构与主题契约', () => {
  it('默认非受控、默认展开：aria-expanded / aria-controls / data-open', async () => {
    const html = await renderSsr({trigger: 'Details'}, {default: () => ['Body content']});
    expect(html).toContain('class="astryx-collapsible"');
    expect(html).toContain(
      'class="astryx-collapsible-trigger astryx-interaction-overlay--pressed-background-color"',
    );
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('data-chevron-position="end"');
    expect(html).toContain('data-open="open"');
    expect(html).toContain('data-astryx-pressable');
    expect(html).toContain('astryx-collapsible-content');
    expect(html).toContain('>Body content<');
    // aria-controls 指向真实存在的 content id。
    const controls = html.match(/aria-controls="([^"]+)"/)?.[1];
    expect(controls).toBeTruthy();
    expect(html).toContain(`id="${controls}"`);
  });

  it('defaultIsOpen=false：aria-expanded=false 且 content 无 data-open', async () => {
    const html = await renderSsr(
      {trigger: 'Details', defaultIsOpen: false},
      {default: () => ['Body content']},
    );
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('data-open="open"');
    // 关闭态 content 仍然渲染（由 CSS display:none 隐藏，官方 contentHidden）。
    expect(html).toContain('astryx-collapsible-content');
  });

  it('isDisabled：aria-disabled + tabindex=-1 + data-disabled，且无 pressable', async () => {
    const html = await renderSsr({trigger: 'Details', isDisabled: true}, {default: () => ['Body']});
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('data-disabled="disabled"');
    expect(html).not.toContain('data-astryx-pressable');
    // 官方 `!isDisabled && interactionOverlayStyles.pressedBackgroundColor`。
    expect(html).not.toContain('astryx-interaction-overlay--');
  });

  it.each(['start', 'end'] as const)(
    'chevronPosition="%s" → data-chevron-position + 对应 chevron 方向',
    async (chevronPosition: CollapsibleChevronPosition) => {
      const html = await renderSsr({trigger: 'Details', chevronPosition, defaultIsOpen: true});
      expect(html).toContain(`data-chevron-position="${chevronPosition}"`);
      // end → chevronDown；start → chevronRight
      const expectedPath = chevronPosition === 'end' ? 'M6 9l6 6 6-6' : 'M9 6l6 6-6 6';
      expect(html).toContain(expectedPath);
      expect(html).toContain('data-size="sm"');
      expect(html).toContain('data-color="secondary"');
    },
  );

  it('trigger 插槽优先于 trigger prop', async () => {
    const html = await renderSsr({trigger: 'Prop label'}, {trigger: () => ['Slot label']});
    expect(html).toContain('Slot label');
    expect(html).not.toContain('Prop label');
  });
});

describe('Collapsible — 交互', () => {
  it('点击非受控触发器切换展开态并 emit openChange', async () => {
    const wrapper = mountCollapsible({trigger: 'Details'}, {default: () => ['Body']});
    const button = wrapper.get('button');
    expect(button.attributes('aria-expanded')).toBe('true');

    await button.trigger('click');
    expect(button.attributes('aria-expanded')).toBe('false');
    expect(wrapper.emitted('openChange')?.[0]).toEqual([false]);

    await button.trigger('click');
    expect(button.attributes('aria-expanded')).toBe('true');
    expect(wrapper.emitted('openChange')?.[1]).toEqual([true]);
  });

  it('onOpenChange prop 与 @open-change 事件都收到通知', async () => {
    const onOpenChange = vi.fn();
    const wrapper = mountCollapsible({trigger: 'Details', onOpenChange}, {default: () => ['Body']});
    await wrapper.get('button').trigger('click');
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(wrapper.emitted('openChange')).toEqual([[false]]);
  });

  it('受控 isOpen：点击只通知、不改自身状态', async () => {
    const wrapper = mountCollapsible({trigger: 'Details', isOpen: true}, {default: () => ['Body']});
    await wrapper.get('button').trigger('click');
    expect(wrapper.get('button').attributes('aria-expanded')).toBe('true');
    expect(wrapper.emitted('openChange')?.[0]).toEqual([false]);
  });

  it('禁用项点击不切换、不 emit', async () => {
    const wrapper = mountCollapsible(
      {trigger: 'Details', isDisabled: true},
      {default: () => ['Body']},
    );
    const button = wrapper.get('button');
    expect(button.attributes('aria-disabled')).toBe('true');
    await button.trigger('click');
    expect(button.attributes('aria-expanded')).toBe('true');
    expect(wrapper.emitted('openChange')).toBeUndefined();
  });

  it('关闭时焦点在 content 内 → 焦点移到 trigger', async () => {
    const wrapper = mount(Collapsible as Component, {
      props: {trigger: 'Details'},
      slots: {default: () => [h('button', {id: 'inner'}, 'inner')]},
      attachTo: document.body,
    });
    try {
      const outer = wrapper.get('button.astryx-collapsible-trigger');
      const inner = wrapper.get('#inner');
      (inner.element as HTMLElement).focus();
      expect(document.activeElement?.id).toBe('inner');

      await outer.trigger('click');
      await nextTick();
      expect(document.activeElement).toBe(outer.element);
    } finally {
      wrapper.unmount();
    }
  });
});

describe('useCollapsible — hook 行为', () => {
  it('非受控：toggle 翻转内部状态并通知 onOpenChange', async () => {
    const onOpenChange = vi.fn();
    const Host = defineComponent({
      setup() {
        const {isOpen, toggle} = useCollapsible({isCollapsible: {defaultIsOpen: false, onOpenChange}});
        return {isOpen, toggle};
      },
      render() {
        return h('button', {onClick: () => this.toggle()}, String(this.isOpen));
      },
    });
    const wrapper = mount(Host as Component);
    expect(wrapper.text()).toBe('false');
    await wrapper.get('button').trigger('click');
    expect(wrapper.text()).toBe('true');
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it('受控：isOpen 变化跟随父级，toggle 只通知', async () => {
    const isOpen = ref(false);
    const onOpenChange = vi.fn();
    const Host = defineComponent({
      setup() {
        const hook = useCollapsible({isCollapsible: {isOpen: isOpen.value, onOpenChange}});
        return {hook};
      },
      render() {
        return h('button', {onClick: () => this.hook.toggle()}, String(this.hook.isOpen.value));
      },
    });
    const wrapper = mount(Host as Component);
    await wrapper.get('button').trigger('click');
    expect(wrapper.text()).toBe('false');
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });
});

describe('useCollapsible — separate trigger (triggerProps / regionProps / setIsOpen)', () => {
  function hostWith(options: Parameters<typeof useCollapsible>[0]) {
    return defineComponent({
      setup() {
        const hook = useCollapsible(options);
        return () => h('div', [
          h('button', {...hook.triggerProps, type: 'button'}, 'Filters'),
          h('div', {...hook.regionProps, class: 'region', hidden: !hook.isOpen.value}, 'panel'),
          h('span', {class: 'close', onClick: () => hook.setIsOpen(false)}, 'x'),
        ]);
      },
    });
  }

  it('points the button at the region and reports its open state', async () => {
    const onOpenChange = vi.fn();
    const wrapper = mount(hostWith({isCollapsible: {defaultIsOpen: false, onOpenChange}}) as Component);
    const button = wrapper.get('button');
    const region = wrapper.get('.region');
    expect(region.attributes('id')).toBeTruthy();
    expect(button.attributes('aria-controls')).toBe(region.attributes('id'));
    expect(button.attributes('aria-expanded')).toBe('false');
    expect(region.attributes('hidden')).toBeDefined();
    await button.trigger('click');
    expect(button.attributes('aria-expanded')).toBe('true');
    expect(region.attributes('hidden')).toBeUndefined();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    await wrapper.get('.close').trigger('click');
    expect(button.attributes('aria-expanded')).toBe('false');
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('carries only aria-controls while the hook is not collapsible', async () => {
    const wrapper = mount(hostWith({isCollapsible: false}) as Component);
    const button = wrapper.get('button');
    expect(button.attributes('aria-controls')).toBe(wrapper.get('.region').attributes('id'));
    expect(button.attributes('aria-expanded')).toBeUndefined();
  });

  it('setIsOpen inside a group only toggles when the state changes', async () => {
    const Item = hostWith({isCollapsible: true, value: 'a'});
    const wrapper = mount(defineComponent({
      setup: () => () => h(CollapsibleGroup as Component, {defaultValue: ['a']}, {default: () => h(Item as Component)}),
    }) as Component);
    const button = wrapper.get('button');
    expect(button.attributes('aria-expanded')).toBe('true');
    await wrapper.get('.close').trigger('click');
    expect(button.attributes('aria-expanded')).toBe('false');
    await wrapper.get('.close').trigger('click');
    expect(button.attributes('aria-expanded')).toBe('false');
  });
});

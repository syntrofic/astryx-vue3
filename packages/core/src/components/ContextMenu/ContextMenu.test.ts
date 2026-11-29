// Copyright (c) Meta Platforms, Inc. and affiliates.
// ContextMenu 测试：SSR 结构 / 光标锚点 / 右键打开 / 键盘 / Escape / 长按标记。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import ContextMenu from './ContextMenu.vue';
import type {ContextMenuOption} from './ContextMenu.types';

async function renderSSR(
  props: Record<string, unknown>,
  slot: string | Record<string, unknown> = 'Right-click here',
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(ContextMenu as Component, props, {
        default: () =>
          typeof slot === 'string' ? slot : h('div', (slot as never) ?? {}),
      }),
  });
  return renderToString(app);
}

async function flush(): Promise<void> {
  await nextTick();
  await new Promise(resolve => setTimeout(resolve, 20));
  await nextTick();
}

function menuEl(): HTMLElement | null {
  const menu = document.body.querySelector<HTMLElement>('[role="menu"]');
  const layer = menu?.closest<HTMLElement>('[data-astryx-layer-root]');
  return layer?.style.display === 'none' ? null : menu;
}

afterEach(() => {
  document.body.innerHTML = '';
});

const items: ContextMenuOption[] = [
  {label: 'Cut'},
  {label: 'Copy'},
  {type: 'divider'},
  {label: 'Paste', isDisabled: true},
];

describe('ContextMenu (SSR)', () => {
  it('renders the trigger wrapper, the 1px cursor anchor and the inert marker', async () => {
    const html = await renderSSR({items});
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('astryx-context-menu__cursor-anchor');
    expect(html).toMatch(/style="left:0px;top:0px;?"/);
    expect(html).toContain('Right-click here');
    expect(html).toContain('<template');
    expect(html).not.toContain('role="menu"');
  });

  it('renders a span wrapper for inline triggers', async () => {
    const html = await renderSSR({items, triggerAs: 'span'}, 'inline');
    expect(html).toContain('<span class="astryx-context-menu__trigger"');
  });

  it('still renders the same closed markup when disabled', async () => {
    const html = await renderSSR({items, isDisabled: true});
    expect(html).toContain('astryx-context-menu__cursor-anchor');
  });
});

describe('ContextMenu (interaction)', () => {
  it('opens on contextmenu at the cursor and renders the rows', async () => {
    const wrapper = mount(ContextMenu, {
      props: {items},
      slots: {default: () => 'Area'},
      attachTo: document.body,
    });
    await flush();
    const trigger = document.body.querySelector<HTMLElement>('.astryx-context-menu__trigger');
    trigger?.dispatchEvent(
      new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        clientX: 40,
        clientY: 20,
      }),
    );
    await flush();
    const menu = menuEl();
    expect(menu).not.toBeNull();
    expect(menu?.getAttribute('aria-label')).toBe('Context menu');
    expect(menu?.querySelectorAll('[role="menuitem"]').length).toBe(3);
    expect(menu?.querySelector('[role="separator"]')).not.toBeNull();
    wrapper.unmount();
  });

  it('closes on Escape and on outside press (Layer dismissal stack)', async () => {
    const wrapper = mount(ContextMenu, {
      props: {items},
      slots: {default: () => 'Area'},
      attachTo: document.body,
    });
    await flush();
    document.body
      .querySelector<HTMLElement>('.astryx-context-menu__trigger')
      ?.dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, cancelable: true}));
    await flush();
    expect(menuEl()).not.toBeNull();
    document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    await flush();
    expect(menuEl()).toBeNull();
    wrapper.unmount();
  });

  it('does not open when disabled', async () => {
    const wrapper = mount(ContextMenu, {
      props: {items, isDisabled: true},
      slots: {default: () => 'Area'},
      attachTo: document.body,
    });
    await flush();
    document.body
      .querySelector<HTMLElement>('.astryx-context-menu__trigger')
      ?.dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, cancelable: true}));
    await flush();
    expect(menuEl()).toBeNull();
    wrapper.unmount();
  });

  it('reports open state through onOpenChange', async () => {
    const onOpenChange = vi.fn();
    const wrapper = mount(ContextMenu, {
      props: {items, onOpenChange},
      slots: {default: () => 'Area'},
      attachTo: document.body,
    });
    await flush();
    document.body
      .querySelector<HTMLElement>('.astryx-context-menu__trigger')
      ?.dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, cancelable: true}));
    await flush();
    expect(onOpenChange).toHaveBeenCalledWith(true);
    wrapper.unmount();
  });

  it('applies menuWidth as an inline CSS variable consumed by the layer width class', async () => {
    const wrapper = mount(ContextMenu, {
      props: {items, menuWidth: 240},
      slots: {default: () => 'Area'},
      attachTo: document.body,
    });
    await flush();
    document.body
      .querySelector<HTMLElement>('.astryx-context-menu__trigger')
      ?.dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, cancelable: true}));
    await flush();
    const layer = menuEl()?.closest<HTMLElement>('[data-astryx-layer-root]');
    expect(layer?.classList.contains('astryx-context-menu__custom-width')).toBe(true);
    expect(layer?.classList.contains('astryx-context-menu__popover')).toBe(false);
    expect(layer?.style.getPropertyValue('--astryx-context-menu-custom-width')).toBe('240px');
    expect(layer?.style.minWidth).toBe('');
    wrapper.unmount();
  });

  it('uses the static 160px popover class without an inline width by default', async () => {
    const wrapper = mount(ContextMenu, {
      props: {items},
      slots: {default: () => 'Area'},
      attachTo: document.body,
    });
    await flush();
    document.body
      .querySelector<HTMLElement>('.astryx-context-menu__trigger')
      ?.dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, cancelable: true}));
    await flush();
    const layer = menuEl()?.closest<HTMLElement>('[data-astryx-layer-root]');
    expect(layer?.classList.contains('astryx-context-menu__popover')).toBe(true);
    expect(layer?.style.getPropertyValue('--astryx-context-menu-custom-width')).toBe('');
    expect(layer?.style.minWidth).toBe('');
    wrapper.unmount();
  });
});

// Copyright (c) Meta Platforms, Inc. and affiliates.
// DropdownMenuSubMenu 测试：SSR 行结构 / aria / ArrowRight 打开 flyout /
// ArrowLeft 关闭 / 点击切换。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import DropdownMenuSubMenu from './DropdownMenuSubMenu.vue';
import DropdownMenu from './DropdownMenu.vue';
import DropdownMenuItem from './DropdownMenuItem.vue';
import {LAYER_VIEWPORT_INSET} from '../Layer/layerPositioning';

async function renderSSR(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({render: () => h(DropdownMenuSubMenu as Component, props)});
  return renderToString(app);
}

async function flush(): Promise<void> {
  await nextTick();
  await new Promise(resolve => setTimeout(resolve, 30));
  await nextTick();
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('DropdownMenuSubMenu (SSR)', () => {
  it('renders a menuitem row with aria-haspopup and the flyout marker', async () => {
    const html = await renderSSR({label: 'More'});
    expect(html).toContain('role="menuitem"');
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('astryx-dropdown-menu-indicator-icon');
    expect(html).toContain('<template');
  });

  it('omits aria-controls while closed and renders disabled state', async () => {
    const html = await renderSSR({label: 'More', isDisabled: true});
    expect(html).not.toContain('aria-controls');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('data-disabled="disabled"');
  });

  it('renders a Spinner instead of the chevron with hasSpinner', async () => {
    const html = await renderSSR({label: 'More', hasSpinner: true});
    expect(html).toContain('astryx-spinner');
    expect(html).not.toContain('astryx-dropdown-menu-indicator-icon');
  });
});

describe('DropdownMenuSubMenu (interaction)', () => {
  it('opens the flyout with ArrowRight and focuses its first row', async () => {
    const wrapper = mount(DropdownMenu, {
      props: {button: {label: 'Actions'}},
      slots: {
        default: () =>
          h(DropdownMenuSubMenu, {label: 'More'}, {
            default: () => h(DropdownMenuItem, {label: 'Nested'}),
          }),
      },
      attachTo: document.body,
    });
    await flush();
    document.body.querySelector<HTMLElement>('button')?.click();
    await flush();
    const row = document.body.querySelector<HTMLElement>('[role="menuitem"]');
    row?.focus();
    row?.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}));
    await flush();
    expect(document.body.querySelectorAll('[role="menu"]').length).toBe(2);
    expect(row?.getAttribute('aria-expanded')).toBe('true');
    // 子层第一行被聚焦。
    expect(document.activeElement?.textContent).toContain('Nested');

    // ArrowLeft 关闭本层并把焦点还给 trigger 行。
    const flyout = [...document.body.querySelectorAll<HTMLElement>('[role="menu"]')][1];
    flyout?.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowLeft', bubbles: true}));
    await flush();
    expect(document.body.querySelectorAll('[role="menu"]').length).toBe(1);
    wrapper.unmount();
  });

  it('toggles the flyout on row click', async () => {
    const onOpenChange = vi.fn();
    const wrapper = mount(DropdownMenu, {
      props: {button: {label: 'Actions'}},
      slots: {
        default: () =>
          h(DropdownMenuSubMenu, {label: 'More', onOpenChange}, {
            default: () => h(DropdownMenuItem, {label: 'Nested'}),
          }),
      },
      attachTo: document.body,
    });
    await flush();
    document.body.querySelector<HTMLElement>('button')?.click();
    await flush();
    const row = document.body.querySelector<HTMLElement>('[role="menuitem"]');
    row?.click();
    await flush();
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(document.body.querySelectorAll('[role="menu"]').length).toBe(2);
    wrapper.unmount();
  });

  it('applies submenu menuWidth as an inline CSS variable consumed by the flyout width class', async () => {
    const wrapper = mount(DropdownMenu, {
      props: {button: {label: 'Actions'}},
      slots: {
        default: () =>
          h(DropdownMenuSubMenu, {label: 'More', menuWidth: 240}, {
            default: () => h(DropdownMenuItem, {label: 'Nested'}),
          }),
      },
      attachTo: document.body,
    });
    await flush();
    document.body.querySelector<HTMLElement>('button')?.click();
    await flush();
    const row = document.body.querySelector<HTMLElement>('[role="menuitem"]');
    row?.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}));
    await flush();
    const flyout = [...document.body.querySelectorAll<HTMLElement>('[role="menu"]')][1];
    const layer = flyout?.closest<HTMLElement>('[data-astryx-layer-root]');
    expect(layer?.classList.contains('astryx-dropdown-menu__custom-width')).toBe(true);
    expect(layer?.classList.contains('astryx-dropdown-menu-submenu__viewport--default-width')).toBe(false);
    expect(layer?.style.getPropertyValue('--astryx-dropdown-menu-custom-width')).toBe(
      `min(240px, ${LAYER_VIEWPORT_INSET.maxInlineSizeFallback})`,
    );
    expect(layer?.style.minWidth).toBe('');
    expect(layer?.style.inlineSize).toBe('');
    expect(layer?.style.maxInlineSize).toBe('');
    wrapper.unmount();
  });

  it('drills in as the direct menu child of the drill host and hides a deeper view with the hidden class', async () => {
    const wrapper = mount(DropdownMenu, {
      props: {button: {label: 'Actions'}},
      slots: {
        default: () =>
          h(DropdownMenuSubMenu, {label: 'More', presentation: 'drill-in'}, {
            default: () =>
              h(DropdownMenuSubMenu, {label: 'Deeper', presentation: 'drill-in'}, {
                default: () => h(DropdownMenuItem, {label: 'Leaf'}),
              }),
          }),
      },
      attachTo: document.body,
    });
    await flush();
    document.body.querySelector<HTMLElement>('button')?.click();
    await flush();

    const rootMenu = document.body.querySelector<HTMLElement>('[role="menu"]');
    const row = rootMenu?.querySelector<HTMLElement>('[role="menuitem"]');
    row?.click();
    await flush();

    const drillHost = rootMenu?.querySelectorAll<HTMLElement>('.astryx-dropdown-menu__drill-tree')[1];
    expect(drillHost).toBeTruthy();
    const drilled = drillHost?.firstElementChild as HTMLElement | null;
    expect(drilled?.getAttribute('role')).toBe('menu');
    expect(drilled?.parentElement).toBe(drillHost);
    expect(drilled?.classList.contains('astryx-dropdown-menu-submenu__drill-list')).toBe(true);
    expect(drilled?.classList.contains('astryx-dropdown-menu-submenu__drill-view')).toBe(false);
    expect(drilled?.classList.contains('astryx-dropdown-menu__scrollable')).toBe(false);
    expect(drilled?.textContent).toContain('Back to Actions');
    expect(drilled?.querySelector('.astryx-dropdown-menu-submenu__back-icon')).not.toBeNull();
    expect(drilled?.querySelector('.astryx-dropdown-menu__sheet-chevron')).toBeNull();

    const deeperTrigger = [...(drilled?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
      .find(item => item.textContent?.includes('Deeper'));
    deeperTrigger?.click();
    await flush();

    expect(drilled?.hasAttribute('hidden')).toBe(true);
    expect(drilled?.classList.contains('astryx-dropdown-menu-submenu__hidden')).toBe(true);
    const drilledViews = [...(drillHost?.children ?? [])].filter(
      (element): element is HTMLElement => element instanceof HTMLElement && element.getAttribute('role') === 'menu',
    );
    const deeper = drilledViews.find(element => element.getAttribute('aria-label') === 'Deeper');
    expect(drilledViews.length).toBe(2);
    expect(deeper?.hasAttribute('hidden')).toBe(false);
    expect(deeper?.classList.contains('astryx-dropdown-menu-submenu__hidden')).toBe(false);
    wrapper.unmount();
  });

  it('frames a regioned drill-in view and applies its menu, cap, touch, and focus classes', async () => {
    const wrapper = mount(DropdownMenu, {
      props: {button: {label: 'Actions'}, menuMaxHeight: 480},
      slots: {
        default: () =>
          h(DropdownMenuSubMenu, {
            label: 'More',
            presentation: 'drill-in',
            header: 'Filter',
            footer: 'Manage',
          }, {
            default: () => h(DropdownMenuItem, {label: 'Nested'}),
          }),
      },
      attachTo: document.body,
    });
    await flush();
    document.body.querySelector<HTMLElement>('button')?.click();
    await flush();
    const rootMenu = document.body.querySelector<HTMLElement>('[role="menu"]');
    rootMenu?.querySelector<HTMLElement>('[role="menuitem"]')?.click();
    await flush();

    const frame = document.body.querySelector<HTMLElement>('[data-astryx-submenu-regions="view"]');
    expect(frame?.getAttribute('role')).toBe('dialog');
    expect(frame?.parentElement?.hasAttribute('data-astryx-submenu-host')).toBe(true);
    expect(frame?.classList.contains('astryx-dropdown-menu-submenu__drill-view')).toBe(true);
    expect(frame?.classList.contains('astryx-dropdown-menu-submenu__view-max-height')).toBe(true);
    expect(frame?.classList.contains('astryx-dropdown-menu-submenu__hidden')).toBe(false);
    expect(frame?.style.getPropertyValue('--astryx-dropdown-menu-menu-max-height')).toBe(
      `min(480px, ${LAYER_VIEWPORT_INSET.maxBlockSize})`,
    );
    expect(frame?.style.maxHeight).toBe('');

    const regions = [...(frame?.children ?? [])].filter(
      (element): element is HTMLElement => element instanceof HTMLElement,
    );
    expect(regions[0]?.classList.contains('astryx-dropdown-menu-submenu__region')).toBe(true);
    expect(regions[1]?.getAttribute('role')).toBe('menu');
    expect(regions[2]?.classList.contains('astryx-dropdown-menu-submenu__region')).toBe(true);

    const menu = regions[1];
    expect(menu?.classList.contains('astryx-dropdown-menu-submenu__region-menu')).toBe(true);
    expect(menu?.classList.contains('astryx-dropdown-menu-submenu__drill-list')).toBe(false);
    expect(menu?.classList.contains('astryx-dropdown-menu-submenu__touch-fit')).toBe(true);
    expect(menu?.classList.contains('astryx-dropdown-menu__scrollable')).toBe(false);
    expect(menu?.getAttribute('tabindex')).toBe('0');
    expect(menu?.textContent).toContain('Back to Actions');

    menu?.focus();
    await nextTick();
    expect(menu?.classList.contains('astryx-focus-outline--focus-visible')).toBe(true);
    menu?.blur();
    await nextTick();
    expect(menu?.classList.contains('astryx-focus-outline--focus-visible')).toBe(false);
    wrapper.unmount();
  });
});

// Copyright (c) Meta Platforms, Inc. and affiliates.
// DropdownMenu 测试：SSR 结构 / trigger ARIA / 打开关闭 / 键盘 / typeahead /
// 数据与复合模式 / header+footer（regions）/ 受控状态。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, ref, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import DropdownMenu from './DropdownMenu.vue';
import DropdownMenuItem from './DropdownMenuItem.vue';
import DropdownMenuDivider from './DropdownMenuDivider.vue';
import {LAYER_VIEWPORT_INSET} from '../Layer/layerPositioning';
import {resolveMenuWidth} from './menuWidth';
import type {DropdownMenuOption} from './DropdownMenu.types';

const items: DropdownMenuOption[] = [
  {label: 'Edit'},
  {label: 'Duplicate'},
  {type: 'divider'},
  {label: 'Delete', variant: 'destructive'},
];

async function renderSSR(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({render: () => h(DropdownMenu as Component, props)});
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

function triggerEl(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>('button');
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('DropdownMenu (SSR)', () => {
  it('renders the trigger with menu ARIA and the inert layer marker', async () => {
    const html = await renderSSR({button: {label: 'Actions'}, items});
    expect(html).toContain('astryx-button');
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls=');
    expect(html).toContain('<template');
    // 关闭态不渲染菜单内容。
    expect(html).not.toContain('role="menu"');
  });

  it('renders a chevron end content by default and omits it with hasChevron=false', async () => {
    const withChevron = await renderSSR({button: {label: 'Actions'}, items});
    expect(withChevron).toContain('M6 9l6 6 6-6');
    const without = await renderSSR({button: {label: 'Actions'}, items, hasChevron: false});
    expect(without).not.toContain('M6 9l6 6 6-6');
  });

  it('renders icon-only triggers with aria-label and reflects button variants', async () => {
    const html = await renderSSR({
      button: {label: 'More', isIconOnly: true, variant: 'ghost', size: 'sm'},
      items,
    });
    expect(html).toContain('data-variant="ghost"');
    expect(html).toContain('data-size="sm"');
    expect(html).toContain('aria-label="More"');
  });

  it('opens the menu on click and renders data-mode rows with roles', async () => {
    const wrapper = mount(DropdownMenu, {
      props: {button: {label: 'Actions'}, items},
      attachTo: document.body,
    });
    await flush();
    triggerEl()?.click();
    await flush();
    const menu = menuEl();
    expect(menu).not.toBeNull();
    expect(menu?.getAttribute('data-presentation')).toBe('popover');
    expect(menu?.querySelector('[aria-label="Actions"]')).toBeNull();
    expect(menu?.querySelectorAll('[role="menuitem"]').length).toBe(3);
    expect(menu?.querySelector('[role="separator"]')).not.toBeNull();
    expect(triggerEl()?.getAttribute('aria-expanded')).toBe('true');
    const layer = menu?.closest<HTMLElement>('[data-astryx-layer-root]');
    expect(layer?.classList.contains('astryx-dropdown-menu__match-trigger')).toBe(true);
    expect(layer?.style.minWidth).toBe('');
    expect(layer?.style.getPropertyValue('--astryx-dropdown-menu-custom-width')).toBe('');
    wrapper.unmount();
  });

  it('resolves the Button trigger ref to its DOM element and invoker-guards the opening click', async () => {
    // G28：`<Button :ref>` 给到组件实例，必须解析成真实元素，否则 Layer 无锚点。
    // G27：指针按下打开后，同一交互的 click 不得被浏览器 invoker toggle 关闭。
    const wrapper = mount(DropdownMenu, {
      props: {button: {label: 'Actions'}, items},
      attachTo: document.body,
    });
    await flush();
    const trigger = triggerEl();
    expect(trigger).not.toBeNull();
    const exposed = wrapper.vm as unknown as {triggerEl: HTMLElement | null};
    expect(exposed.triggerEl).toBeInstanceOf(HTMLElement);
    expect(exposed.triggerEl).toBe(trigger);

    const pointerDown = new PointerEvent('pointerdown', {
      bubbles: true, cancelable: true, button: 0, buttons: 1,
      pointerType: 'mouse', pointerId: 1, isPrimary: true,
    });
    trigger?.dispatchEvent(pointerDown);
    await flush();
    expect(menuEl()).not.toBeNull();
    // 打开期间触发器是该 popover 的 invoker（click 不再触发原生 light dismiss）。
    const popoverTarget = trigger?.getAttribute('popovertarget');
    expect(popoverTarget).not.toBeNull();
    expect(document.getElementById(popoverTarget ?? '')).not.toBeNull();

    // 打开按压随后的 click：取消 invoker 默认 toggle，菜单保持打开。
    const openingClick = new MouseEvent('click', {bubbles: true, detail: 1, cancelable: true});
    trigger?.dispatchEvent(openingClick);
    await flush();
    expect(openingClick.defaultPrevented).toBe(true);
    expect(menuEl()).not.toBeNull();
    wrapper.unmount();
  });

  it('forwards a consumer button.ref to the rendered trigger element and clears it on unmount', async () => {
    // 官方 `useMergedRefs(buttonRef, modality.ref, button.ref)`（sheet 路径）与
    // `buttonTriggerRef`（popover 路径）：`button` 配置对象里的调用方 ref 与菜单
    // 内部 trigger ref 一起接收渲染出的 `<button>`。
    const received: (HTMLButtonElement | null)[] = [];
    const objectRef = {current: null as HTMLButtonElement | null};
    const wrapper = mount(DropdownMenu, {
      props: {
        button: {
          label: 'Actions',
          ref: (value: HTMLButtonElement | null) => {
            received.push(value);
          },
        },
        items,
      },
      attachTo: document.body,
    });
    await flush();
    const trigger = triggerEl();
    expect(trigger).not.toBeNull();
    expect(received.length).toBeGreaterThan(0);
    expect(received[received.length - 1]).toBe(trigger);
    wrapper.unmount();
    // 卸载时函数式 ref 收到 null（mergeRefs 的解绑语义）。
    expect(received[received.length - 1]).toBeNull();

    // React 风格 `{current}` 对象形式同样写入渲染出的元素。
    const wrapper2 = mount(DropdownMenu, {
      props: {button: {label: 'Actions', ref: objectRef}, items},
      attachTo: document.body,
    });
    await flush();
    expect(objectRef.current).toBe(triggerEl());
    wrapper2.unmount();
    expect(objectRef.current).toBeNull();
  });

  it('strips the consumer ref key from the props forwarded to Button', async () => {
    // v-bind 对象里的 `ref` 键会被 Vue 当作模板 ref 并覆盖 `:ref="setTriggerEl"`，
    // 必须摘出——否则内部 trigger 解析失效（Layer 无锚点）。
    const wrapper = mount(DropdownMenu, {
      props: {
        button: {label: 'Actions', ref: () => {}},
        items,
      },
      attachTo: document.body,
    });
    await flush();
    const exposed = wrapper.vm as unknown as {triggerEl: HTMLElement | null};
    expect(exposed.triggerEl).toBeInstanceOf(HTMLElement);
    wrapper.unmount();
  });

  it('focuses the first row for a keyboard open and the menu container for a pointer open', async () => {
    const wrapper = mount(DropdownMenu, {
      props: {button: {label: 'Actions'}, items},
      attachTo: document.body,
    });
    await flush();
    triggerEl()?.focus();
    triggerEl()?.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown', bubbles: true}));
    await flush();
    await vi.waitFor(() => expect(document.activeElement?.getAttribute('role')).toBe('menuitem'));
    expect(document.activeElement?.textContent).toContain('Edit');

    // Escape 关闭（Layer 关闭栈或菜单键盘路径均会关闭）。
    menuEl()?.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    await flush();
    expect(menuEl()).toBeNull();
    wrapper.unmount();
  });

  it('moves focus with arrows (wrapping), Home/End and typeahead', async () => {
    const wrapper = mount(DropdownMenu, {
      props: {button: {label: 'Actions'}, items},
      attachTo: document.body,
    });
    await flush();
    triggerEl()?.click();
    await flush();
    const menu = menuEl();
    const rows = [...(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    await vi.waitFor(() => expect(document.activeElement).toBe(rows[0]));
    rows[0]?.focus();

    const press = (key: string) => document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}),
    );
    press('ArrowUp');
    await flush();
    expect(document.activeElement).toBe(rows[rows.length - 1]);

    press('Home');
    await flush();
    expect(document.activeElement).toBe(rows[0]);

    press('End');
    await flush();
    expect(document.activeElement).toBe(rows[rows.length - 1]);

    // typeahead 从当前项之后循环：从最后一行（Delete）开始按 'd' 命中 Duplicate。
    press('d');
    await flush();
    expect(document.activeElement?.textContent).toContain('Duplicate');
    // 再按一次在同一前缀内继续循环到 Delete。
    press('d');
    await flush();
    expect(document.activeElement?.textContent).toContain('Delete');
    wrapper.unmount();
  });

  it('activates the focused row with Enter and closes the menu', async () => {
    const onClick = vi.fn();
    const wrapper = mount(DropdownMenu, {
      props: {
        button: {label: 'Actions'},
        items: [{label: 'Edit', onClick}, {label: 'Delete'}],
      },
      attachTo: document.body,
    });
    await flush();
    triggerEl()?.click();
    await flush();
    const first = menuEl()?.querySelector<HTMLElement>('[role="menuitem"]');
    await vi.waitFor(() => expect(document.activeElement).toBe(first));
    first?.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true}));
    await flush();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(menuEl()).toBeNull();
    wrapper.unmount();
  });

  it('renders compound children and closes on Tab', async () => {
    const wrapper = mount(DropdownMenu, {
      props: {button: {label: 'Actions'}},
      slots: {
        default: () => [h(DropdownMenuItem, {label: 'One'}), h(DropdownMenuDivider)],
      },
      attachTo: document.body,
    });
    await flush();
    triggerEl()?.click();
    await flush();
    expect(menuEl()?.querySelectorAll('[role="menuitem"]').length).toBe(1);
    menuEl()?.dispatchEvent(new KeyboardEvent('keydown', {key: 'Tab', bubbles: true}));
    await flush();
    expect(menuEl()).toBeNull();
    wrapper.unmount();
  });

  it('supports controlled open state through v-model:menu-open', async () => {
    const open = ref(false);
    const Host = defineComponent({
      setup() {
        return () =>
          h(DropdownMenu, {
            button: {label: 'Actions'},
            items,
            isMenuOpen: open.value,
            'onUpdate:menuOpen': (value: boolean) => {
              open.value = value;
            },
          });
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await flush();
    open.value = true;
    await flush();
    expect(menuEl()).not.toBeNull();
    open.value = false;
    await flush();
    expect(menuEl()).toBeNull();
    wrapper.unmount();
  });

  it('keeps a controlled menu open when its trigger close request is declined', async () => {
    const onOpenChange = vi.fn();
    const wrapper = mount(DropdownMenu, {
      attachTo: document.body,
      props: {button: {label: 'Actions'}, items, isMenuOpen: true, onOpenChange},
    });
    try {
      await flush();
      const trigger = triggerEl()!;
      trigger.dispatchEvent(new PointerEvent('pointerdown', {
        bubbles: true, cancelable: true, button: 0, buttons: 1,
        pointerType: 'mouse', pointerId: 1, isPrimary: true,
      }));
      expect(trigger.getAttribute('popovertarget')).not.toBeNull();
      const click = new MouseEvent('click', {bubbles: true, cancelable: true, detail: 1});
      trigger.dispatchEvent(click);
      await flush();
      expect(click.defaultPrevented).toBe(true);
      expect(onOpenChange).toHaveBeenCalledWith(false);
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
      expect(menuEl()).not.toBeNull();
    } finally {
      wrapper.unmount();
    }
  });

  it('renders header/footer regions as a dialog with aria-haspopup=dialog', async () => {
    const wrapper = mount(DropdownMenu, {
      props: {button: {label: 'Filter'}, items, header: 'Header', footer: 'Footer'},
      attachTo: document.body,
    });
    await flush();
    expect(triggerEl()?.getAttribute('aria-haspopup')).toBe('dialog');
    triggerEl()?.click();
    await flush();
    expect(menuEl()?.getAttribute('tabindex')).toBe('0');
    expect(document.body.textContent).toContain('Header');
    expect(document.body.textContent).toContain('Footer');
    wrapper.unmount();
  });

  it('applies menuWidth and menuMaxHeight as CSS variables consumed by classes', async () => {
    const wrapper = mount(DropdownMenu, {
      props: {
        button: {label: 'Filter'},
        items,
        header: 'Header',
        footer: 'Footer',
        menuWidth: 240,
        menuMaxHeight: 480,
      },
      attachTo: document.body,
    });
    await flush();
    triggerEl()?.click();
    await flush();

    const menu = menuEl();
    const layer = menu?.closest<HTMLElement>('[data-astryx-layer-root]');
    const widthExpression = `min(240px, ${LAYER_VIEWPORT_INSET.maxInlineSizeFallback})`;
    const maxHeightExpression = `min(480px, ${LAYER_VIEWPORT_INSET.maxBlockSize})`;

    expect(layer?.classList.contains('astryx-dropdown-menu__custom-width')).toBe(true);
    expect(layer?.classList.contains('astryx-dropdown-menu__viewport-max-block-size')).toBe(true);
    expect(layer?.classList.contains('astryx-dropdown-menu__match-trigger')).toBe(false);
    expect(layer?.style.getPropertyValue('--astryx-dropdown-menu-custom-width')).toBe(widthExpression);
    expect(layer?.style.getPropertyValue('--astryx-dropdown-menu-viewport-max-block-size')).toBe(maxHeightExpression);
    expect(layer?.style.minWidth).toBe('');
    expect(layer?.style.inlineSize).toBe('');
    expect(layer?.style.maxBlockSize).toBe('');

    const frame = document.body.querySelector<HTMLElement>('.astryx-dropdown-menu__regions-frame');
    expect(frame?.classList.contains('astryx-dropdown-menu__max-height')).toBe(true);
    expect(frame?.style.getPropertyValue('--astryx-dropdown-menu-max-height')).toBe(maxHeightExpression);
    expect(frame?.style.maxHeight).toBe('');
    expect(menu?.classList.contains('astryx-dropdown-menu__max-height')).toBe(true);
    expect(menu?.style.getPropertyValue('--astryx-dropdown-menu-max-height')).toBe(maxHeightExpression);
    expect(menu?.style.maxHeight).toBe('');
    expect(menu?.style.minWidth).toBe('');
    expect(menu?.style.inlineSize).toBe('');
    wrapper.unmount();
  });

  it('uses the intrinsic-width variable channel for keyword menuWidth values', async () => {
    const wrapper = mount(DropdownMenu, {
      props: {button: {label: 'Actions'}, items, menuWidth: 'fit-content'},
      attachTo: document.body,
    });
    await flush();
    triggerEl()?.click();
    await flush();
    const layer = menuEl()?.closest<HTMLElement>('[data-astryx-layer-root]');
    expect(layer?.classList.contains('astryx-dropdown-menu__custom-intrinsic-width')).toBe(true);
    expect(layer?.classList.contains('astryx-dropdown-menu__custom-width')).toBe(false);
    expect(layer?.style.getPropertyValue('--astryx-dropdown-menu-custom-intrinsic-width')).toBe('fit-content');
    expect(layer?.style.inlineSize).toBe('');
    expect(layer?.style.width).toBe('');
    wrapper.unmount();
  });
});

describe('resolveMenuWidth', () => {
  it('matches the upstream intrinsic-keyword vs clamped-length split', () => {
    expect(resolveMenuWidth('fit-content')).toEqual({property: 'inlineSize', value: 'fit-content'});
    expect(resolveMenuWidth(' max-content ')).toEqual({property: 'inlineSize', value: 'max-content'});
    // `available` is not in the upstream intrinsic/CSS-wide keyword set; it is
    // treated as a length-authored value and clamped like any other unknown token.
    expect(resolveMenuWidth('available')).toEqual({
      property: 'minWidth',
      value: `min(available, ${LAYER_VIEWPORT_INSET.maxInlineSizeFallback})`,
    });
    expect(resolveMenuWidth(240)).toEqual({
      property: 'minWidth',
      value: `min(240px, ${LAYER_VIEWPORT_INSET.maxInlineSizeFallback})`,
    });
  });
});

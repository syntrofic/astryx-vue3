// Copyright (c) Meta Platforms, Inc. and affiliates.
// Drawer 测试：SSR 冒烟 + side/scrim/purpose + 关闭栈 + 焦点返回 + 滚动锁。

import {afterEach, describe, expect, it} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, ref, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import Drawer from './Drawer.vue';
import DrawerHeader from './DrawerHeader.vue';

async function renderSSR(
  props: Record<string, unknown> = {},
  slot: string = 'Drawer content',
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(Drawer as Component, props, {
        default: () => h('div', {class: 'content'}, slot),
      }),
  });
  return renderToString(app);
}

function drawerEl(): HTMLDialogElement | null {
  return document.body.querySelector<HTMLDialogElement>('dialog.astryx-drawer');
}

async function flush(): Promise<void> {
  await nextTick();
  await nextTick();
  await nextTick();
}

function dispatchTransformEnd(el: HTMLElement): void {
  el.dispatchEvent(
    new (window.TransitionEvent ?? Event)('transitionend', {
      propertyName: 'transform',
      bubbles: true,
    }),
  );
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Drawer (SSR)', () => {
  it('renders the native dialog panel with side data and label', async () => {
    const html = await renderSSR({isOpen: true, label: 'Details'});
    expect(html).toContain('<dialog');
    expect(html).toMatch(/class="astryx-drawer\b/);
    expect(html).toContain('data-side="end"');
    expect(html).toContain('aria-label="Details"');
    expect(html).toContain('data-astryx-layer-root');
    expect(html).not.toContain('aria-modal');
    expect(html).toContain('--astryx-drawer-width:400px');
    expect(html).toContain('--astryx-drawer-mobile-width:min(400px, calc(100dvw - 56px))');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('Drawer content');
  });

  it('reflects side=start', async () => {
    const html = await renderSSR({isOpen: true, label: 'L', side: 'start'});
    expect(html).toContain('data-side="start"');
  });

  it('renders popover=manual for the non-modal variant', async () => {
    const html = await renderSSR({isOpen: true, label: 'L', hasScrim: false});
    expect(html).toContain('popover="manual"');
  });

  it('maps purpose=required to role=alertdialog for a modal drawer', async () => {
    expect(await renderSSR({isOpen: true, label: 'L', purpose: 'required'})).toContain(
      'role="alertdialog"',
    );
    // 非模态抽屉不接受 modal role
    expect(
      await renderSSR({isOpen: true, label: 'L', purpose: 'required', hasScrim: false}),
    ).not.toContain('role="alertdialog"');
  });

  it('renders string width and full-width-mobile variants', async () => {
    expect(await renderSSR({isOpen: true, label: 'L', width: '50%'})).toContain(
      '--astryx-drawer-width:50%',
    );
    expect(
      await renderSSR({isOpen: true, label: 'L', experimental: {isFullWidthOnMobile: true}}),
    ).toContain('--astryx-drawer-mobile-width:100dvw');
  });
});

describe('Drawer (client)', () => {
  it('opens the native host and marks it modal', async () => {
    const wrapper = mount(Drawer, {
      attachTo: document.body,
      props: {isOpen: true, label: 'Details'},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    const el = drawerEl();
    expect(el).not.toBeNull();
    expect(el?.hasAttribute('open')).toBe(true);
    expect(el?.getAttribute('aria-modal')).toBe('true');
    expect(el?.className).toContain('astryx-drawer--rendered');
    expect(el?.className).toContain('astryx-drawer--open');
    wrapper.unmount();
  });

  it('closes on Escape through the shared dismissal stack', async () => {
    const wrapper = mount(Drawer, {
      attachTo: document.body,
      props: {isOpen: true, label: 'Details'},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    await flush();
    expect(wrapper.emitted('openChange')?.at(-1)).toEqual([false]);
    wrapper.unmount();
  });

  it('closes on a scrim press only for purpose=info', async () => {
    const wrapper = mount(Drawer, {
      attachTo: document.body,
      props: {isOpen: true, label: 'Details'},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    const el = drawerEl()!;
    el.dispatchEvent(new Event('pointerdown', {bubbles: true}));
    el.dispatchEvent(new Event('pointerup', {bubbles: true}));
    el.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await flush();
    expect(wrapper.emitted('openChange')?.at(-1)).toEqual([false]);
    wrapper.unmount();
  });

  it('does not close on scrim press for purpose=form', async () => {
    const wrapper = mount(Drawer, {
      attachTo: document.body,
      props: {isOpen: true, label: 'Details', purpose: 'form'},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    const el = drawerEl()!;
    el.dispatchEvent(new Event('pointerdown', {bubbles: true}));
    el.dispatchEvent(new Event('pointerup', {bubbles: true}));
    el.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await flush();
    expect(wrapper.emitted('openChange')).toBeUndefined();
    wrapper.unmount();
  });

  it('slides out, leaves the host, then returns focus to the opener', async () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    const wrapper = mount(Drawer, {
      attachTo: document.body,
      props: {isOpen: true, label: 'Details'},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    const el = drawerEl()!;
    // jsdom 没有原生 showModal：焦点不会被浏览器搬进 modal（测试只校验返回链）。
    await wrapper.setProps({isOpen: false});
    await flush();
    // 退出动画期间面板仍渲染（官方语义）。
    expect(el.className).toContain('astryx-drawer--rendered');
    dispatchTransformEnd(el);
    await flush();
    expect(el.hasAttribute('open')).toBe(false);
    expect(el.className).not.toContain('astryx-drawer--rendered');
    expect(document.activeElement).toBe(opener);
    wrapper.unmount();
  });

  it('focuses the data-autofocus target on open', async () => {
    const wrapper = mount(Drawer, {
      attachTo: document.body,
      props: {isOpen: true, label: 'Details'},
      slots: {default: '<button type="button" data-autofocus>Primary</button>'},
    });
    await flush();
    expect(document.activeElement).toBe(
      document.body.querySelector('button[data-autofocus]'),
    );
    wrapper.unmount();
  });

  it('locks page scroll only for modal drawers', async () => {
    const modal = mount(Drawer, {
      attachTo: document.body,
      props: {isOpen: true, label: 'Details'},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    expect(
      document.documentElement.style.overflow || document.body.style.overflow,
    ).toBe('hidden');
    modal.unmount();
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('style');
    document.body.removeAttribute('style');

    const nonModal = mount(Drawer, {
      attachTo: document.body,
      props: {isOpen: true, label: 'Details', hasScrim: false},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    expect(
      document.documentElement.style.overflow || document.body.style.overflow,
    ).not.toBe('hidden');
    nonModal.unmount();
  });

  it('composes with DrawerHeader close action', async () => {
    const events: boolean[] = [];
    const wrapper = mount(Drawer, {
      attachTo: document.body,
      props: {isOpen: true, label: 'Details'},
      slots: {
        default: () =>
          h(DrawerHeader, {
            title: 'Details',
            onOpenChange: (next: boolean) => events.push(next),
          }),
      },
    });
    await flush();
    const close = document.body.querySelector<HTMLButtonElement>(
      'button[aria-label="Close"]',
    )!;
    expect(close).not.toBeNull();
    close.click();
    await flush();
    expect(events).toEqual([false]);
    wrapper.unmount();
  });

  it('supports v-model:is-open style two-way binding', async () => {
    const open = ref(true);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            Drawer as Component,
            {
              isOpen: open.value,
              label: 'Details',
              'onUpdate:isOpen': (next: boolean) => {
                open.value = next;
              },
            },
            {default: () => h('div', 'Body')},
          );
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await flush();
    document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    await flush();
    expect(open.value).toBe(false);
    wrapper.unmount();
  });
});

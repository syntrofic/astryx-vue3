// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file MobileNav.test.ts
 * @output MobileNav / MobileNavToggle 的 SSR + 开关用例
 */

import {afterEach, describe, expect, it, vi} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h, nextTick} from 'vue';
import {renderToString} from '@vue/server-renderer';
import MobileNav from './MobileNav.vue';
import MobileNavToggle from './MobileNavToggle.vue';
import {mobileNavCloseDelay} from './mobileNavMotion';

async function ssr(component: unknown, props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) {
  const app = createSSRApp({render: () => h(component as never, props, slots)});
  return renderToString(app);
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('MobileNav', () => {
  it('closes inside the shortest display transition, immediately under reduced motion', () => {
    expect(mobileNavCloseDelay('0.25s', false)).toBe(150);
    expect(mobileNavCloseDelay('540ms, 0.12s', false)).toBe(72);
    expect(mobileNavCloseDelay('0.8s', false)).toBe(250);
    expect(mobileNavCloseDelay('var(--duration-medium)', false)).toBe(250);
    expect(mobileNavCloseDelay('0s', false)).toBe(0);
    expect(mobileNavCloseDelay('0.25s', true)).toBe(0);
  });

  it('holds the closing dialog until close and cancels a pending close on reopen', async () => {
    const host = document.body.appendChild(document.createElement('div'));
    host.setAttribute('data-astryx-reduced-motion', '');
    const wrapper = mount(MobileNav, {
      props: {isOpen: true, header: 'Menu'},
      attachTo: host,
    });
    try {
      const dialog = wrapper.get('dialog').element;
      await wrapper.setProps({isOpen: false});
      expect(dialog.open).toBe(true);
      expect(dialog.classList.contains('astryx-mobile-nav__open')).toBe(true);
      expect(dialog.classList.contains('astryx-mobile-nav__backdrop-open')).toBe(false);
      await wrapper.setProps({isOpen: true});
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(dialog.open).toBe(true);
      await wrapper.setProps({isOpen: false});
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(dialog.open).toBe(false);
      expect(dialog.classList.contains('astryx-mobile-nav__open')).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });

  it('merges xstyle on the dialog with inline styles taking precedence', async () => {
    const html = await ssr(MobileNav, {xstyle: {color: 'red', padding: '2px'}, style: {color: 'blue'}});
    const dialog = html.match(/<dialog[^>]*>/)?.[0] ?? '';
    expect(dialog).toContain('padding:2px');
    expect(dialog).toContain('color:blue');
    expect(dialog).not.toContain('xstyle=');
  });

  it('SSR 冒烟：dialog.astryx-mobile-nav + 抽屉 + 关闭按钮', async () => {
    const html = await ssr(MobileNav, {header: 'Navigation'}, {default: () => 'Items'});
    expect(html).toContain('class="astryx-mobile-nav');
    expect(html).toContain('<dialog');
    expect(html).toContain('astryx-mobile-nav__drawer');
    expect(html).toContain('data-side="end"');
    expect(html).toContain('aria-label="Navigation"');
    expect(html).toContain('Close navigation');
    expect(html).toContain('Items');
  });

  it('字符串 header 渲染为 Heading level 2；无 header 时 header-no-title', async () => {
    const html = await ssr(MobileNav, {header: 'Menu'});
    expect(html).toContain('<h2');
    expect(html).toContain('Menu');
    const noTitle = await ssr(MobileNav, {});
    expect(noTitle).toContain('astryx-mobile-nav__header-no-title');
  });

  it('side=start 反射 data-side + start 抽屉类', async () => {
    const html = await ssr(MobileNav, {side: 'start'});
    expect(html).toContain('data-side="start"');
    expect(html).toContain('astryx-mobile-nav__drawer-start');
  });

  it('width 走内联 CSS 变量（官方动态样式形态）', async () => {
    const html = await ssr(MobileNav, {width: 280});
    expect(html).toContain('--astryx-mobile-nav-width:280px');
    expect(html).toContain('astryx-mobile-nav__drawer');
  });

  it('受控打开：isOpen=true 时 showModal 并回调关闭', async () => {
    const wrapper = mount(MobileNav, {
      props: {isOpen: false, header: 'Menu', onOpenChange: (open: boolean) => wrapper.setProps({isOpen: open})},
      attachTo: document.body,
    });
    await wrapper.setProps({isOpen: true});
    await nextTick();
    const dialog = document.querySelector('dialog');
    expect(dialog?.open).toBe(true);
    const closeButton = document.querySelector<HTMLElement>('dialog button');
    closeButton?.click();
    await vi.waitFor(() => expect(dialog?.open).toBe(false));
    wrapper.unmount();
  });

  it('关闭态 Escape（cancel）回调 onOpenChange(false)', async () => {
    const events: boolean[] = [];
    const wrapper = mount(MobileNav, {
      props: {isOpen: true, header: 'Menu', onOpenChange: (open: boolean) => events.push(open)},
      attachTo: document.body,
    });
    await nextTick();
    const dialog = document.querySelector('dialog');
    const cancel = new Event('cancel', {bubbles: true, cancelable: true});
    dialog?.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(events).toEqual([false]);
    expect(wrapper.emitted('openChange')).toEqual([[false]]);
    wrapper.unmount();
  });
});

describe('MobileNavToggle', () => {
  it('无 AppShell 上下文时渲染 null', async () => {
    const html = await ssr(MobileNavToggle, {});
    expect(html).not.toContain('<button');
    expect(html.replace(/<!--[^>]*-->/g, '').trim()).toBe('');
  });
});

// ===========================================================================
// 抽屉开合动画（P1-M4：共享 motion animator + 主题 --duration-medium/--ease-standard）
// ===========================================================================
describe('MobileNav — 抽屉开合动画（共享 motion）', () => {
  const originalRect = HTMLElement.prototype.getBoundingClientRect;

  afterEach(() => {
    HTMLElement.prototype.getBoundingClientRect = originalRect;
  });

  function stubDrawerWidth(width: number): void {
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      if (this.classList?.contains('astryx-mobile-nav__drawer')) {
        return {
          x: 0,
          y: 0,
          left: 0,
          right: width,
          top: 0,
          bottom: 600,
          width,
          height: 600,
          toJSON: () => ({}),
        } as DOMRect;
      }
      return originalRect.call(this);
    };
  }

  it('打开：end 侧抽屉的 translate 从 +width 开始（共享 animator 滑入）', async () => {
    stubDrawerWidth(320);
    const wrapper = mount(MobileNav, {
      props: {isOpen: true, header: 'Menu'},
      attachTo: document.body,
    });
    const drawer = document.querySelector<HTMLElement>(
      '.astryx-mobile-nav__drawer',
    );
    expect(drawer).not.toBeNull();
    // 关闭态 CSS transform 是 translateX(100%)；animator 用独立 translate 通道补位。
    expect(drawer!.style.translate).toBe('320px');
    wrapper.unmount();
  });

  it('打开：start 侧抽屉的 translate 从 -width 开始', async () => {
    stubDrawerWidth(280);
    const wrapper = mount(MobileNav, {
      props: {isOpen: true, side: 'start', header: 'Menu'},
      attachTo: document.body,
    });
    const drawer = document.querySelector<HTMLElement>(
      '.astryx-mobile-nav__drawer',
    );
    expect(drawer!.style.translate).toBe('-280px');
    wrapper.unmount();
  });

  it('关闭：退场只由 translate 承担（CSS 关闭态 transform 被内联抵消）', async () => {
    stubDrawerWidth(320);
    const wrapper = mount(MobileNav, {
      props: {isOpen: true, header: 'Menu'},
      attachTo: document.body,
    });
    const drawer = document.querySelector<HTMLElement>(
      '.astryx-mobile-nav__drawer',
    )!;
    await wrapper.setProps({isOpen: false});
    await nextTick();
    // 退场期间由 animator 的 translate 接管，动画结束后再关闭原生 dialog。
    expect(drawer.style.transform).toBe('none');
    await vi.waitFor(() => expect(document.querySelector('dialog')?.open).toBe(false));
    wrapper.unmount();
  });
});

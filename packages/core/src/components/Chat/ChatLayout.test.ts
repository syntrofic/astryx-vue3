// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChatLayout.test.ts
 * @output SSR 冒烟 + 默认滚动按钮/隐藏/自定义 + 空状态 + dock 结构与 density
 */

import {afterEach, describe, expect, it} from 'vitest';
import {createSSRApp, h, ref} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import ChatLayout from './ChatLayout.vue';
import {__resetKeyboardHeightForTest} from '../../composables/keyboardHeight';
import {__resetKeyboardLayoutGuidesForTest} from '../../composables/keyboardLayoutGuide';
import {__resetLayoutViewportForTest} from '../../composables/layoutViewport';
import {
  installVisualViewportStub,
  type VisualViewportStub,
} from '../../composables/keyboardTestHarness';

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(
  props: Record<string, any>,
  slot?: () => unknown,
): Promise<string> {
  const app = createSSRApp({
    render: () => h(ChatLayout, props, slot ? {default: slot} : undefined),
  });
  return stripComments(await renderToString(app));
}

describe('ChatLayout — SSR', () => {
  it('根元素稳定类 + data-density + 消息区/dock 结构', async () => {
    const html = await renderSsr({composer: 'Composer'}, () => 'Messages');
    expect(html).toContain('class="astryx-chat-layout');
    expect(html).toContain('data-density="balanced"');
    expect(html).toContain('astryx-chat-layout__message-area');
    expect(html).toContain('astryx-chat-layout__dock-container');
    expect(html).toContain('astryx-chat-layout__blur-layer');
    expect(html).toContain('Composer');
    expect(html).toContain('Messages');
  });

  it('self-scroll 模式：root 带 scrollable 修饰类 + dock sticky', async () => {
    const html = await renderSsr({composer: 'C'}, () => 'M');
    expect(html).toContain('astryx-chat-layout__root--scrollable');
    expect(html).toContain('astryx-chat-layout__dock-container--sticky');
  });

  it('默认滚动按钮隐藏态带 inert；isVisible 由滚动/新消息状态决定', async () => {
    const html = await renderSsr({composer: 'C'}, () => 'M');
    expect(html).toContain('astryx-chat-layout-scroll-button');
    expect(html).toMatch(/ inert[\s>]/);
    expect(html).toContain('aria-label="Scroll to bottom"');
  });

  it('scrollButton=null 时不渲染按钮', async () => {
    const html = await renderSsr({composer: 'C', scrollButton: null}, () => 'M');
    expect(html).not.toContain('astryx-chat-layout-scroll-button');
  });

  it('自定义 scrollButton 字符串渲染', async () => {
    const html = await renderSsr({composer: 'C', scrollButton: 'New messages'}, () => 'M');
    expect(html).toContain('New messages');
  });

  it('children 为空时渲染 emptyState', async () => {
    const html = await renderSsr({composer: 'C', emptyState: 'Start a chat'});
    expect(html).toContain('astryx-chat-layout__empty');
    expect(html).toContain('Start a chat');
  });

  it.each([['compact'], ['balanced'], ['spacious']])(
    'density="%s" → blur/dock/messageArea 修饰类',
    async density => {
      const html = await renderSsr({composer: 'C', density}, () => 'M');
      expect(html).toContain(`astryx-chat-layout__blur-layer--${density}`);
      expect(html).toContain(`astryx-chat-layout__dock--${density}`);
    },
  );

  it('composer / children 具名插槽覆盖 prop', async () => {
    const app = createSSRApp({
      render: () =>
        h(ChatLayout, {}, {
          default: () => 'slot-children',
          composer: () => h('div', null, 'slot-composer'),
        }),
    });
    const html = stripComments(await renderToString(app));
    expect(html).toContain('slot-children');
    expect(html).toContain('slot-composer');
  });
});


describe('ChatLayout — software keyboard lift', () => {
  let keyboardStub: VisualViewportStub | null = null;
  let restoreRect: (() => void) | null = null;

  afterEach(() => {
    document.body.innerHTML = '';
    keyboardStub?.restore();
    keyboardStub = null;
    restoreRect?.();
    restoreRect = null;
    __resetKeyboardLayoutGuidesForTest();
    __resetKeyboardHeightForTest();
    __resetLayoutViewportForTest();
  });

  async function waitForKeyboard(predicate: () => boolean, label: string): Promise<void> {
    const deadline = Date.now() + 2000;
    while (!predicate()) {
      if (Date.now() > deadline) {
        throw new Error(`waitFor timeout: ${label}`);
      }
      await new Promise(resolve => setTimeout(resolve, 10));
    }
  }

  it('fixed dock：键盘 300px → dock lift 300px、消息区末尾预留 300px', async () => {
    keyboardStub = installVisualViewportStub({innerHeight: 800, height: 800});
    const scrollRef = ref<HTMLElement | null>(document.createElement('div'));
    const wrapper = mount(ChatLayout, {
      attachTo: document.body,
      props: {scrollRef},
      slots: {default: () => h('div', 'Messages'), composer: () => h('div', 'Composer')},
    });

    const dock = document.body.querySelector<HTMLElement>(
      '.astryx-chat-layout__dock-container',
    );
    const messages = document.body.querySelector<HTMLElement>(
      '.astryx-chat-layout__message-area',
    );
    expect(dock).not.toBeNull();
    expect(dock?.classList.contains('astryx-chat-layout__dock-container--fixed')).toBe(true);

    keyboardStub.setHeight(500); // 键盘 300px
    keyboardStub.fire();

    await waitForKeyboard(
      () => dock?.classList.contains('astryx-chat-layout__dock-container--lifted') === true,
      'dock lifted',
    );
    expect(dock?.style.getPropertyValue('--astryx-chat-layout-dock-lift')).toBe('300px');
    expect(messages?.classList.contains('astryx-chat-layout__message-area--end-room')).toBe(true);
    expect(
      messages?.style.getPropertyValue('--astryx-chat-layout-message-end-room'),
    ).toBe('calc(var(--spacing-6) + 300px)');

    // 键盘落下：lift 归 0，修饰类移除。
    keyboardStub.setHeight(800);
    keyboardStub.fire();
    await waitForKeyboard(
      () => dock?.classList.contains('astryx-chat-layout__dock-container--lifted') === false,
      'dock settled',
    );
    wrapper.unmount();
  });

  it('sticky dock（self-scrolling）：lift = root 底边 - 键盘上沿', async () => {
    keyboardStub = installVisualViewportStub({innerHeight: 800, height: 800});
    // jsdom 不做布局：root 底边在 700（比视口底边高 100）。
    const prototype = HTMLElement.prototype;
    const originalRect = prototype.getBoundingClientRect;
    prototype.getBoundingClientRect = function (this: HTMLElement): DOMRect {
      if (this.classList.contains('astryx-chat-layout')) {
        return {
          x: 0, y: 0, top: 0, bottom: 700, left: 0, right: 480,
          width: 480, height: 700, toJSON: () => ({}),
        } as DOMRect;
      }
      return originalRect.call(this);
    };
    restoreRect = () => {
      prototype.getBoundingClientRect = originalRect;
    };

    const wrapper = mount(ChatLayout, {
      attachTo: document.body,
      slots: {default: () => h('div', 'Messages'), composer: () => h('div', 'Composer')},
    });
    const dock = document.body.querySelector<HTMLElement>(
      '.astryx-chat-layout__dock-container',
    );
    expect(dock?.classList.contains('astryx-chat-layout__dock-container--sticky')).toBe(true);

    keyboardStub.setHeight(500); // 键盘上沿 500
    keyboardStub.fire();
    await waitForKeyboard(
      () => dock?.classList.contains('astryx-chat-layout__dock-container--lifted') === true,
      'sticky dock lifted',
    );
    // lift = 700 - (800 - 300) = 200。
    expect(dock?.style.getPropertyValue('--astryx-chat-layout-dock-lift')).toBe('200px');
    wrapper.unmount();
  });
});

describe('ChatLayout — keyboard ride（Gboard slide）', () => {
  let keyboardStub: VisualViewportStub | null = null;
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    document.body.innerHTML = '';
    window.matchMedia = originalMatchMedia;
    keyboardStub?.restore();
    keyboardStub = null;
    __resetKeyboardLayoutGuidesForTest();
    __resetKeyboardHeightForTest();
    __resetLayoutViewportForTest();
  });

  function stubCoarsePointer(): void {
    window.matchMedia = ((query: string) => ({
      matches: query.includes('(pointer: coarse)'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  }

  async function waitFor(
    predicate: () => boolean,
    label: string,
    timeout = 2500,
  ): Promise<void> {
    const deadline = Date.now() + timeout;
    while (!predicate()) {
      if (Date.now() > deadline) {
        throw new Error(`waitFor timeout: ${label}`);
      }
      await new Promise(resolve => setTimeout(resolve, 10));
    }
  }

  it('粗指针 + Chrome：dock 与消息区骑 Gboard 的 slide，结束后交还布局', async () => {
    stubCoarsePointer();
    const stub = installVisualViewportStub({
      innerHeight: 800,
      height: 800,
      virtualKeyboard: true,
    });
    keyboardStub = stub;
    const scrollRef = ref<HTMLElement | null>(document.createElement('div'));
    const wrapper = mount(ChatLayout, {
      attachTo: document.body,
      props: {scrollRef},
      slots: {
        default: () => h('div', 'Messages'),
        composer: () => h('div', 'Composer'),
      },
    });
    const dock = document.body.querySelector<HTMLElement>(
      '.astryx-chat-layout__dock-container',
    );
    const messages = document.body.querySelector<HTMLElement>(
      '.astryx-chat-layout__message-area',
    );
    expect(dock).not.toBeNull();

    // 等 hook 的 post 挂载完成（键盘模块订阅）后再上报键盘。
    await waitFor(
      () => stub.listenerCount('resize') > 0,
      'keyboard listeners attached',
    );
    stub.setHeight(500); // 键盘 300px
    stub.fire();

    // ride 期间：dock 先画回静止位置（translate 负方向），布局不动。
    await waitFor(
      () => /-?\d+(\.\d+)?px/.test(dock?.style.translate ?? ''),
      'dock rides the slide',
    );
    expect(dock?.classList.contains('astryx-chat-layout__dock-container--lifted')).toBe(
      false,
    );
    expect(/-\d/.test(dock?.style.translate ?? '')).toBe(true);
    // 消息区在「跟随最新消息」时一起骑。
    expect(/-\d/.test(messages?.style.translate ?? '')).toBe(true);

    // ride 落定后把 translate 交给布局：lift 300px，translate 归零。
    await waitFor(
      () =>
        dock?.classList.contains('astryx-chat-layout__dock-container--lifted') ===
          true && (dock?.style.translate ?? '') === '',
      'dock hands the ride to the layout',
      3000,
    );
    expect(dock?.style.getPropertyValue('--astryx-chat-layout-dock-lift')).toBe(
      '300px',
    );

    // 键盘落下：同样骑 slide，最后回到未抬起状态。
    stub.setHeight(800);
    stub.fire();
    await waitFor(
      () =>
        dock?.classList.contains('astryx-chat-layout__dock-container--lifted') ===
        false,
      'dock settles back',
      3000,
    );
    expect(dock?.style.translate ?? '').toBe('');
    wrapper.unmount();
  });
});

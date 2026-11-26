// Copyright (c) Meta Platforms, Inc. and affiliates.
// Popover 测试：SSR 冒烟 + 变体 + 打开/关闭 + role/ARIA + 渲染函数模式。

import {afterEach, describe, expect, it} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, ref, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import Popover from './Popover.vue';

async function renderSSR(
  props: Record<string, unknown> = {},
  slot: string | Record<string, unknown> = 'Open',
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(Popover as Component, props, {
        default: () =>
          typeof slot === 'string'
            ? h('button', {type: 'button'}, slot)
            : (slot as never),
        content: () => String(props.content ?? ''),
      }),
  });
  return renderToString(app);
}

function surfaceEl(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>('.astryx-popover');
}

function triggerEl(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>('button');
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Popover (SSR)', () => {
  it('renders the anchor wrapper, the trigger and the inert marker', async () => {
    const html = await renderSSR({content: 'Popover content', label: 'Popover'});
    expect(html).toContain('astryx-popover__anchor');
    expect(html).toContain('<button');
    expect(html).toContain('<template');
    // 关闭态不渲染表面。
    expect(html).not.toContain('astryx-popover"');
    expect(html).not.toContain('role="dialog"');
  });

  it('renders the same closed markup for every presentation variant', async () => {
    for (const placement of ['above', 'below', 'start', 'end']) {
      const html = await renderSSR({content: 'x', placement});
      expect(html, placement).toContain('astryx-popover__anchor');
    }
  });

  it('renders the same closed markup for role=none and light-dismiss options', async () => {
    const html = await renderSSR({
      content: 'x',
      role: 'none',
      hasLightDismiss: false,
      hasEscapeDismiss: false,
      padding: 0,
      width: 240,
    });
    expect(html).toContain('astryx-popover__anchor');
    expect(html).not.toContain('role="dialog"');
  });
});

describe('Popover (client)', () => {
  it('opens on trigger click with dialog ARIA and closes on the second click', async () => {
    const wrapper = mount(Popover as Component, {
      attachTo: document.body,
      props: {content: 'Popover content', label: 'Popover'},
      slots: {default: '<button type="button">Open</button>'},
    });
    await nextTick();
    await nextTick();
    const trigger = triggerEl();
    expect(trigger?.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');

    trigger?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    await nextTick();
    const surface = surfaceEl();
    expect(surface).not.toBeNull();
    expect(surface?.getAttribute('role')).toBe('dialog');
    expect(surface?.getAttribute('aria-modal')).toBe('true');
    expect(surface?.getAttribute('aria-label')).toBe('Popover');
    expect(surface?.textContent).toContain('Popover content');
    expect(trigger?.getAttribute('aria-expanded')).toBe('true');
    // 隐藏兜底关闭按钮
    expect(
      surface?.querySelector('[data-astryx-popover-fallback-close]'),
    ).not.toBeNull();

    trigger?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    await nextTick();
    expect(surfaceEl()?.getAttribute('role') ?? null).toBeNull();
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
    wrapper.unmount();
  });

  it('supports role=none surfaces without dialog semantics', async () => {
    const wrapper = mount(Popover as Component, {
      attachTo: document.body,
      props: {content: 'Menu', role: 'none', isOpen: true},
      slots: {default: '<button type="button">Open</button>'},
    });
    await nextTick();
    await nextTick();
    const surface = surfaceEl();
    expect(surface).not.toBeNull();
    expect(surface?.hasAttribute('role')).toBe(false);
    expect(surface?.hasAttribute('aria-modal')).toBe(false);
    wrapper.unmount();
  });

  it('closes on Escape through the shared dismissal stack', async () => {
    const wrapper = mount(Popover as Component, {
      attachTo: document.body,
      props: {content: 'Popover content', label: 'Popover', isOpen: true},
      slots: {default: '<button type="button">Open</button>'},
    });
    await nextTick();
    await nextTick();
    expect(surfaceEl()).not.toBeNull();
    document.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}),
    );
    // 受控：只报告 openChange(false)。
    await nextTick();
    expect(wrapper.emitted('openChange')?.at(-1)).toEqual([false]);
    await wrapper.setProps({isOpen: false});
    await nextTick();
    await nextTick();
    expect(surfaceEl()?.getAttribute('role') ?? null).toBeNull();
    expect(triggerEl()?.getAttribute('aria-expanded')).toBe('false');
    wrapper.unmount();
  });

  it('supports the trigger render-prop slot', async () => {
    const opened = ref(false);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            Popover as Component,
            {
              content: 'Rendered content',
              label: 'Rendered',
              isOpen: opened.value,
              'onUpdate:open': (next: boolean) => {
                opened.value = next;
              },
            },
            {
              trigger: (triggerProps: Record<string, unknown>) =>
                h(
                  'button',
                  {
                    ...triggerProps,
                    type: 'button',
                    onClick: () => {
                      opened.value = !opened.value;
                    },
                  },
                  'Custom',
                ),
              content: () => 'Rendered content',
            },
          );
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await nextTick();
    await nextTick();
    const custom = document.body.querySelector('button');
    expect(custom?.getAttribute('aria-haspopup')).toBe('dialog');
    custom?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    await nextTick();
    expect(surfaceEl()?.textContent).toContain('Rendered content');
    wrapper.unmount();
  });
});

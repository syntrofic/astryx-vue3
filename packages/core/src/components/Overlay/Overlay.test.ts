// Copyright (c) Meta Platforms, Inc. and affiliates.
// Overlay 测试：SSR 冒烟 + 变体 + 受控/触摸切换。

import {describe, expect, it} from 'vitest';
import {createSSRApp, defineComponent, h, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import Overlay from './Overlay.vue';

async function renderSSR(
  props: Record<string, unknown> = {},
  slot: string | Record<string, unknown> = 'Media',
): Promise<string> {
  const app = createSSRApp({
    render: () => h(Overlay as Component, props, {default: () => slot as never}),
  });
  return renderToString(app);
}

describe('Overlay (SSR)', () => {
  it('renders the stable container class and the scrim contract', async () => {
    const html = await renderSSR({content: 'Quick view'});
    expect(html).toContain('class="astryx-overlay');
    expect(html).toContain('astryx-overlay-scrim');
    expect(html).toContain('data-position="fill"');
    expect(html).toContain('Quick view');
    // 默认 dark scrim → MediaTheme 包裹
    expect(html).toContain('data-astryx-media="dark"');
  });

  it('reflects position as data-position', async () => {
    for (const position of ['fill', 'bottom', 'top']) {
      const html = await renderSSR({content: 'x', position});
      expect(html, position).toContain(`data-position="${position}"`);
    }
  });

  it('applies alignment, scrim mode, and showOn modifiers', async () => {
    const html = await renderSSR({
      content: 'Caption',
      align: 'center',
      scrim: 'light',
      showOn: 'hover',
    });
    expect(html).toContain('astryx-overlay-scrim--align-center');
    expect(html).toContain('astryx-overlay-scrim--scrim-light');
    expect(html).toContain('astryx-overlay-scrim--hover-reveal');
    expect(html).toContain('data-astryx-media="light"');
  });

  it('renders no MediaTheme when scrim is false', async () => {
    const html = await renderSSR({content: 'x', scrim: false});
    expect(html).not.toContain('data-astryx-media');
  });

  it('renders the controlled state with hidden classes and inert', async () => {
    const closed = await renderSSR({content: 'x', isOpen: false});
    expect(closed).toContain('astryx-overlay-scrim--hidden');
    expect(closed).toContain('inert');
    const open = await renderSSR({content: 'x', isOpen: true});
    expect(open).toContain('astryx-overlay-scrim--visible');
    expect(open).not.toContain('inert');
  });

  it('renders nothing inside the scrim when content is missing', async () => {
    const html = await renderSSR({}, 'Media only');
    expect(html).toContain('Media only');
    expect(html).not.toContain('astryx-overlay-scrim');
  });

  it('applies showOn row classes for bottom position', async () => {
    const html = await renderSSR({content: 'x', showOn: 'focus', position: 'bottom'});
    expect(html).toContain('astryx-overlay-scrim--focus-reveal-bottom');
  });
});

describe('Overlay (client)', () => {
  it('renders children and the scrim content', () => {
    const wrapper = mount(Overlay as Component, {
      props: {content: 'Quick view'},
      slots: {default: '<img alt="hero" />'},
    });
    expect(wrapper.classes()).toContain('astryx-overlay');
    expect(wrapper.find('.astryx-overlay-scrim').exists()).toBe(true);
    expect(wrapper.text()).toContain('Quick view');
    wrapper.unmount();
  });

  it('toggles the controlled overlay state reactively', async () => {
    const wrapper = mount(Overlay as Component, {
      props: {content: 'x', isOpen: false},
    });
    const scrim = wrapper.find('.astryx-overlay-scrim');
    expect(scrim.classes()).toContain('astryx-overlay-scrim--hidden');
    await wrapper.setProps({isOpen: true});
    expect(wrapper.find('.astryx-overlay-scrim').classes()).toContain(
      'astryx-overlay-scrim--visible',
    );
    wrapper.unmount();
  });
});

// `defineComponent` 仅用于类型检查的挂载包装。
void defineComponent;

it.each(['hover', 'focus', 'hover-or-focus'] as const)('keeps a %s action available for keyboard focus', showOn => {
  const wrapper = mount(Overlay as Component, {
    attachTo: document.body,
    props: {showOn},
    slots: {content: () => h('button', 'Quick view')},
  });
  try {
    const action = wrapper.get('.astryx-overlay-scrim button').element as HTMLButtonElement;
    expect(action.closest('[hidden],[inert],[aria-hidden="true"]')).toBeNull();
    action.focus();
    expect(document.activeElement).toBe(action);
  } finally {
    wrapper.unmount();
  }
});

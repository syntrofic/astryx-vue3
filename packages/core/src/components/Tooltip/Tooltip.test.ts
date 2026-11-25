// Copyright (c) Meta Platforms, Inc. and affiliates.
// Tooltip 测试：SSR 冒烟 + 变体 + hover 延迟 + 受控 + aria。

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, ref, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import Tooltip from './Tooltip.vue';

async function renderSSR(
  props: Record<string, unknown> = {},
  slot: string | Record<string, unknown> = 'Hover me',
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(Tooltip as Component, props, {
        default: () => slot as never,
        content: () => String(props.content ?? ''),
      }),
  });
  return renderToString(app);
}

function layerEl(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>('.astryx-tooltip');
}

afterEach(() => {
  document.body.innerHTML = '';
  vi.useRealTimers();
});

describe('Tooltip (SSR)', () => {
  it('renders the text trigger with tabindex, describedby and the marker only', async () => {
    const html = await renderSSR({content: 'Helpful text'});
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('aria-describedby="_R_');
    expect(html).toContain('Hover me');
    expect(html).toContain('<template');
    expect(html).not.toContain('role="tooltip"');
    expect(html).not.toContain('astryx-tooltip"');
  });

  it('adds the dashed hover indication for text triggers', async () => {
    const html = await renderSSR({content: 'x'});
    expect(html).toContain('astryx-tooltip__trigger--hover-indication');
  });

  it('does not add the hover indication when disabled', async () => {
    const html = await renderSSR({content: 'x', hasHoverIndication: false});
    expect(html).not.toContain('astryx-tooltip__trigger--hover-indication');
  });

  it('wraps element children in a display:contents wrapper', async () => {
    const html = await renderSSR(
      {content: 'x'},
      h('button', {type: 'button'}, 'Action') as never,
    );
    expect(html).toContain('astryx-tooltip__wrapper');
    expect(html).toContain('Action');
    // 元素模式：aria-describedby 由 layout effect 写入，SSR 不出现。
    expect(html).not.toContain('aria-describedby');
  });
});

describe('Tooltip (client)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('shows after the hover delay and hides after the bridge delay', async () => {
    const wrapper = mount(Tooltip as Component, {
      attachTo: document.body,
      props: {content: 'Helpful text', delay: 200},
      slots: {default: 'Hover me'},
    });
    await nextTick();
    await nextTick();
    const trigger = document.body.querySelector<HTMLElement>('span') ?? null;
    expect(trigger).not.toBeNull();
    trigger?.dispatchEvent(new MouseEvent('mouseenter' as never));
    expect(layerEl()).toBeNull();

    await vi.advanceTimersByTimeAsync(200);
    await nextTick();
    const layer = layerEl();
    expect(layer).not.toBeNull();
    expect(layer?.getAttribute('role')).toBe('tooltip');
    expect(layer?.getAttribute('popover')).toBe('manual');
    expect(layer?.textContent).toContain('Helpful text');

    trigger?.dispatchEvent(new MouseEvent('mouseleave' as never));
    await vi.advanceTimersByTimeAsync(99);
    await nextTick();
    expect(layerEl()).not.toBeNull();
    await vi.advanceTimersByTimeAsync(2);
    await nextTick();
    expect(layerEl()).toBeNull();
    wrapper.unmount();
  });

  it('opens while controlled isOpen is true and closes on Escape', async () => {
    const wrapper = mount(Tooltip as Component, {
      attachTo: document.body,
      props: {content: 'Controlled', isOpen: true},
      slots: {default: 'Hover me'},
    });
    await nextTick();
    await nextTick();
    expect(layerEl()).not.toBeNull();

    document.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}),
    );
    // 受控：Escape 只报告 openChange(false)，不自行关闭。
    await nextTick();
    expect(layerEl()).not.toBeNull();
    expect(wrapper.emitted('openChange')?.at(-1)).toEqual([false]);
    await wrapper.setProps({isOpen: false});
    await nextTick();
    await nextTick();
    expect(layerEl()).toBeNull();
    wrapper.unmount();
  });

  it('renders the content slot inside the tooltip surface', async () => {
    const wrapper = mount(Tooltip as Component, {
      attachTo: document.body,
      props: {content: 'Fallback', isOpen: true},
      slots: {default: 'Trigger', content: '<b class="rich">Rich content</b>'},
    });
    await nextTick();
    await nextTick();
    expect(layerEl()?.textContent).toContain('Rich content');
    wrapper.unmount();
  });

  it('attaches aria-describedby to the first element child', async () => {
    const wrapper = mount(
      defineComponent({
        components: {Tooltip},
        setup() {
          const open = ref(false);
          return () =>
            h(
              Tooltip as Component,
              {content: 'Helpful', isOpen: open.value},
              {default: () => h('button', {type: 'button'}, 'Action')},
            );
        },
      }),
      {attachTo: document.body},
    );
    await nextTick();
    const button = document.body.querySelector('button');
    expect(button?.getAttribute('aria-describedby')).toMatch(/^_R_/);
    wrapper.unmount();
  });
});

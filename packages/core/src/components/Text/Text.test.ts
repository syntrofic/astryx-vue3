// Copyright (c) Meta Platforms, Inc. and affiliates.
// Text 组件测试：SSR 冒烟 + 变体/条件分支 + 截断测量。

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import {nextTick, ref, shallowRef} from 'vue';
import Tooltip from '../Tooltip/Tooltip.vue';
import Text from './Text.vue';
import TruncationTooltip from './TruncationTooltip.vue';
import {useTruncationTooltipInterest, type TruncationTooltipInterest} from './useTruncationTooltipInterest';
import {useTruncationInternal, type UseTruncationInternalReturn} from './useTruncation';

async function render(
  props: Record<string, unknown> = {},
  slot = 'The quick brown fox',
): Promise<string> {
  const app = createSSRApp({
    render: () => h(Text as Component, props, {default: () => slot}),
  });
  return renderToString(app);
}

describe('Text', () => {
  it('SSR renders root span with stable class and reflected data attributes', async () => {
    const html = await render();
    expect(html).toContain('class="astryx-text');
    expect(html).toContain('data-type="body"');
    expect(html).toContain('data-color="primary"');
    // 未传 size 时不输出 data-size（themeDataAttributes 跳过 undefined）
    expect(html).not.toContain('data-size');
    expect(html).toContain('The quick brown fox');
  });

  it('reflects every type as data-type', async () => {
    const types = [
      'body',
      'large',
      'label',
      'supporting',
      'code',
      'display-1',
      'display-2',
      'display-3',
      'inherit',
    ];
    for (const type of types) {
      const html = await render({type});
      expect(html, type).toContain(`data-type="${type}"`);
    }
  });

  it('reflects size and color', async () => {
    const html = await render({size: 'lg', color: 'accent'});
    expect(html).toContain('data-size="lg"');
    expect(html).toContain('data-color="accent"');
  });

  it('defaults supporting text to the secondary color', async () => {
    const html = await render({type: 'supporting'});
    expect(html).toContain('data-color="secondary"');
  });

  it('renders the polymorphic `as` element', async () => {
    expect(await render({as: 'p'})).toMatch(/<p[^>]*class="astryx-text/);
    expect(await render({as: 'h2'})).toMatch(/<h2[^>]*class="astryx-text/);
    expect(await render({as: 'label'})).toMatch(/<label[^>]*class="astryx-text/);
  });

  it('applies single-line truncation classes and no inline line clamp', async () => {
    const html = await render({maxLines: 1});
    expect(html).toContain('astryx-text--truncate-single');
    expect(html).toContain('astryx-text--break-all');
    expect(html).not.toContain('--astryx-text-line-clamp');
  });

  it('applies multi-line truncation with a CSS variable line clamp', async () => {
    const html = await render({maxLines: 2});
    expect(html).toContain('astryx-text--truncate-multi');
    expect(html).toContain('astryx-text--break-word');
    // 官方直接内联 -webkit-line-clamp（不是类 + CSS 变量）
    expect(html).toContain('-webkit-line-clamp:2');
  });

  it('forces block display when truncated', async () => {
    const html = await render({maxLines: 2, display: 'inline'});
    // 截断分支不输出 display 修饰类（官方用 truncation styles 的 display:block）
    expect(html).not.toContain('astryx-text--display-inline');
  });

  it('applies weight, decoration, capsize, tabular and justify modifiers', async () => {
    const html = await render({
      weight: 'semibold',
      hasStrikethrough: true,
      hasCapsize: true,
      hasTabularNumbers: true,
      justify: 'center',
      display: 'block',
    });
    expect(html).toContain('astryx-text--weight-semibold');
    expect(html).toContain('astryx-text--strikethrough');
    expect(html).toContain('astryx-text--capsize');
    expect(html).toContain('astryx-text--tabular');
    expect(html).toContain('astryx-text--justify-center');
    expect(html).toContain('astryx-text--display-block');
  });

  it('does not render the truncation tooltip during SSR', async () => {
    const html = await render({maxLines: 1});
    expect(html).not.toContain('role="tooltip"');
  });

  it('does not measure when truncation tooltips are disabled', async () => {
    const html = await render({maxLines: 2, hasTruncateTooltip: false});
    expect(html).toContain('astryx-text--truncate-multi');
    expect(html).not.toContain('role="tooltip"');
  });
});

describe('TruncationTooltip（Tooltip/Layer 接线）', () => {
  it('截断提示使用默认加载器时不会重复朗读文本', async () => {
    const anchor = document.createElement('span');
    anchor.textContent = 'Truncated';
    document.body.appendChild(anchor);
    const wrapper = mount(defineComponent({
      setup() {
        const interest = useTruncationTooltipInterest(true);
        interest.onPointerEnter({pointerType: 'mouse'} as PointerEvent);
        return () => h(TruncationTooltip, {
          anchorRef: {current: anchor}, content: 'Truncated', placement: 'above', interest,
        });
      },
    }), {attachTo: document.body});
    try {
      await vi.waitFor(() => expect(document.querySelector('[role="tooltip"]')?.textContent).toContain('Truncated'));
      expect(anchor.hasAttribute('aria-describedby')).toBe(false);
    } finally {
      wrapper.unmount();
      anchor.remove();
    }
  });

  it('显式传入普通 Tooltip 时从 hover 接续显示延迟并把描述接到锚点', async () => {
    const anchor = document.createElement('span');
    anchor.textContent = 'A very long truncated text';
    document.body.appendChild(anchor);
    const interest = {
      isWanted: ref(true),
      tooltip: shallowRef(Tooltip),
      interestRef: {
        current: {interest: 'hover', tapEvent: null, isRead: false},
      },
    } as unknown as TruncationTooltipInterest;

    vi.useFakeTimers();
    let unmount: (() => void) | undefined;
    try {
      const wrapper = mount(TruncationTooltip, {
        attachTo: document.body,
        props: {anchor, content: 'A very long truncated text', placement: 'above', interest},
      });
      unmount = () => wrapper.unmount();
      await nextTick();
      await vi.advanceTimersByTimeAsync(200);
      await nextTick();
      const layer = document.body.querySelector<HTMLElement>('[role="tooltip"]');
      expect(layer).not.toBeNull();
      expect(layer?.getAttribute('popover')).toBe('manual');
      expect(layer?.textContent).toContain('A very long truncated text');
      // 官方 truncationTooltipStyles.content 的等价类仍由内容节点承载。
      expect(layer?.querySelector('.astryx-text__truncation-tooltip-content')).not.toBeNull();
      expect(anchor.getAttribute('aria-describedby')).toBe(`${layer?.id}-description`);
      expect(document.getElementById(`${layer?.id}-description`)?.textContent).toContain('A very long truncated text');
    } finally {
      unmount?.();
      vi.useRealTimers();
      anchor.remove();
    }
  });
});

describe('useTruncation', () => {
  it('detects single-line horizontal overflow', async () => {
    const truncation = {} as UseTruncationInternalReturn;
    const probe = defineComponent({
      setup() {
        Object.assign(truncation, useTruncationInternal(() => 1));
        return () => h('span', {ref: truncation.ref} as never, 'A very long text');
      },
    });
    const wrapper = mount(probe);
    const el = wrapper.element as HTMLElement;
    Object.defineProperty(el, 'scrollWidth', {configurable: true, value: 200});
    Object.defineProperty(el, 'offsetWidth', {configurable: true, value: 100});
    truncation.remeasure();
    await wrapper.vm.$nextTick();
    expect(truncation.isTruncated.value).toBe(true);
    expect(truncation.fullText.value).toBe('A very long text');
    wrapper.unmount();
  });

  it('reports no truncation when content fits', async () => {
    const truncation = {} as UseTruncationInternalReturn;
    const probe = defineComponent({
      setup() {
        Object.assign(truncation, useTruncationInternal(() => 1));
        return () => h('span', {ref: truncation.ref} as never, 'short');
      },
    });
    const wrapper = mount(probe);
    const el = wrapper.element as HTMLElement;
    Object.defineProperty(el, 'scrollWidth', {configurable: true, value: 50});
    Object.defineProperty(el, 'offsetWidth', {configurable: true, value: 100});
    truncation.remeasure();
    await wrapper.vm.$nextTick();
    expect(truncation.isTruncated.value).toBe(false);
    wrapper.unmount();
  });
});

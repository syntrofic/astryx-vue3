// Copyright (c) Meta Platforms, Inc. and affiliates.
// InfoTip 测试：SSR 冒烟 + 变体 + 点击钉住/关闭。

import {afterEach, describe, expect, it} from 'vitest';
import {createSSRApp, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import InfoTip from './InfoTip.vue';

async function renderSSR(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({
    render: () => h(InfoTip as Component, props),
  });
  return renderToString(app);
}

function layerEl(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>('.astryx-tooltip');
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('InfoTip (SSR)', () => {
  it('renders a named button with the tooltip description wiring', async () => {
    const html = await renderSSR({content: 'Editors can change this field.'});
    expect(html).toContain('<button');
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="More information"');
    expect(html).toMatch(/aria-describedby="_R_\d+_-description"/);
    expect(html).toContain('aria-expanded="false"');
    // 首次显示前，隐藏文本提供描述，尚无可控制的浮层。
    expect(html).toContain('data-astryx-tooltip-description');
    expect(html).toContain('Editors can change this field.');
    expect(html).not.toContain('aria-controls');
    expect(html).not.toContain('role="tooltip"');
    expect(html).toContain('<template');
    // 信息图标
    expect(html).toContain('astryx-icon');
  });

  it('uses the provided label and size', async () => {
    const html = await renderSSR({content: 'Help', label: 'About this metric', size: 'md'});
    expect(html).toContain('aria-label="About this metric"');
    expect(html).toContain('data-size="md"');
  });

  it('defaults to the sm icon size', async () => {
    const html = await renderSSR({content: 'Help'});
    expect(html).toContain('data-size="sm"');
  });
});

describe('InfoTip (client)', () => {
  it('pins the tooltip on click and closes it on the second click', async () => {
    const wrapper = mount(InfoTip as Component, {
      attachTo: document.body,
      props: {content: 'Explain the metric'},
    });
    await nextTick();
    const button = document.body.querySelector('button');
    expect(button).not.toBeNull();

    button?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    await nextTick();
    expect(layerEl()).not.toBeNull();
    expect(button?.getAttribute('aria-expanded')).toBe('true');
    expect(button?.getAttribute('aria-controls')).toBe(layerEl()?.id);
    expect(button?.getAttribute('aria-describedby')).toBe(layerEl()?.firstElementChild?.id);

    button?.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await nextTick();
    await nextTick();
    // 常驻层（官方 keepsMounted）：关闭后元素仍在 DOM，可见性由
    // Popover API / display 承担，aria-describedby 的引用不悬空。
    const closed = layerEl();
    expect(closed).not.toBeNull();
    if (typeof closed?.showPopover === 'function') {
      expect(closed.matches(':popover-open')).toBe(false);
    } else {
      expect(closed?.style.display).toBe('none');
    }
    const describedBy = button?.getAttribute('aria-describedby');
    expect(describedBy).toMatch(/^_R_/);
    expect(document.getElementById(describedBy!)).toBe(closed?.firstElementChild);
    expect(button?.hasAttribute('aria-controls')).toBe(false);
    expect(button?.getAttribute('aria-expanded')).toBe('false');
    wrapper.unmount();
  });
});

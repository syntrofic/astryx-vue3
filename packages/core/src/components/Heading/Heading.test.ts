// Copyright (c) Meta Platforms, Inc. and affiliates.
// Heading 组件测试：SSR 冒烟 + level→tag 映射 + 反射属性 + 截断分支。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, nextTick, type Component} from 'vue';
import {mount} from '@vue/test-utils';
import {renderToString} from '@vue/server-renderer';
import Heading from './Heading.vue';

async function render(
  props: Record<string, unknown> = {level: 1},
  slot = 'Heading',
): Promise<string> {
  const app = createSSRApp({
    render: () => h(Heading as Component, props, {default: () => slot}),
  });
  return renderToString(app);
}

describe('Heading', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps every level to h1–h6 and reflects data-level', async () => {
    const tags = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
    for (let level = 1; level <= 6; level += 1) {
      const html = await render({level});
      const tag = tags[level - 1];
      expect(html, `level ${level}`).toMatch(
        new RegExp(`<${tag}[^>]*class="astryx-heading`),
      );
      expect(html, `level ${level}`).toContain(`data-level="${level}"`);
    }
  });

  it('reflects color and defaults to primary', async () => {
    const html = await render({level: 2});
    expect(html).toContain('data-color="primary"');
    expect(await render({level: 2, color: 'secondary'})).toContain(
      'data-color="secondary"',
    );
  });

  it('reflects type and weight only when provided', async () => {
    const plain = await render({level: 2});
    expect(plain).not.toContain('data-type');
    expect(plain).not.toContain('data-weight');

    const html = await render({level: 2, type: 'display-1', weight: 'bold'});
    expect(html).toContain('data-type="display-1"');
    expect(html).toContain('data-weight="bold"');
  });

  it('omits aria-level when accessibilityLevel equals level', async () => {
    const html = await render({level: 2, accessibilityLevel: 2});
    expect(html).not.toContain('aria-level');
  });

  it('emits aria-level when accessibilityLevel differs from level', async () => {
    const html = await render({level: 2, accessibilityLevel: 3});
    expect(html).toContain('aria-level="3"');
    expect(html).toMatch(/<h2[^>]*aria-level="3"/);
  });

  it('falls back to h2 and warns for an invalid level', async () => {
    const html = await render({level: 0});
    expect(html).toMatch(/<h2[^>]*class="astryx-heading/);
    expect(html).toContain('data-level="2"');

    // 官方 useDevWarning 是提交后（effect）警告：客户端挂载后触发。
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const wrapper = mount(Heading as Component, {
      props: {level: 0},
      slots: {default: () => 'Heading'},
    });
    await nextTick();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('level must be 1, 2, 3, 4, 5 or 6');
    wrapper.unmount();
  });

  it('applies single-line truncation', async () => {
    const html = await render({level: 2, maxLines: 1});
    expect(html).toContain('astryx-heading--truncate-single');
    expect(html).toContain('astryx-heading--break-all');
  });

  it('applies multi-line truncation with a CSS variable line clamp', async () => {
    const html = await render({level: 2, maxLines: 3});
    expect(html).toContain('astryx-heading--truncate-multi');
    expect(html).toContain('astryx-heading--break-word');
    expect(html).toContain('-webkit-line-clamp:3');
  });

  it('applies display, justify, capsize and strikethrough modifiers', async () => {
    const html = await render({
      level: 2,
      display: 'inline',
      justify: 'center',
      hasCapsize: true,
      hasStrikethrough: true,
    });
    // hasCapsize 强制 block，display inline 被静默覆盖
    expect(html).toContain('astryx-heading--display-block');
    expect(html).toContain('astryx-heading--justify-center');
    expect(html).toContain('astryx-heading--capsize');
    expect(html).toContain('astryx-heading--strikethrough');
  });

  it('does not render a tooltip during SSR', async () => {
    const html = await render({level: 2, maxLines: 2});
    expect(html).not.toContain('role="tooltip"');
  });

  it('renders slotted content as its children', async () => {
    const html = await render({level: 1}, 'Hero <em>title</em>');
    expect(html).toContain('Hero &lt;em&gt;title&lt;/em&gt;');
  });
});

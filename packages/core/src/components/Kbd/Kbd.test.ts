// Copyright (c) Meta Platforms, Inc. and affiliates.
// Kbd 组件测试：SSR 冒烟 + 平台文案 + 可访问名 + 键帽结构。

import {afterEach, describe, expect, it} from 'vitest';
import {createSSRApp, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import Kbd from './Kbd.vue';

async function render(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({render: () => h(Kbd as Component, props)});
  return renderToString(app);
}

describe('Kbd', () => {
  afterEach(() => {
    // 恢复 jsdom 默认平台
    Object.defineProperty(navigator, 'platform', {
      configurable: true,
      value: '',
    });
  });

  it('SSR renders a role="img" shortcut group with the stable classes', async () => {
    const html = await render({keys: 'mod+k'});
    expect(html).toMatch(/<span[^>]*class="astryx-kbd/);
    expect(html).toContain('role="img"');
    // Kbd 无 themeProps data-* 反射（官方 themeProps('kbd') / themeProps('kbd-key') 只有类名）
    expect(html).not.toContain('data-');
  });

  it('renders one aria-hidden <kbd> per key with astryx-kbd-key', async () => {
    const html = await render({keys: 'mod+k'});
    const matches = html.match(/<kbd[^>]*aria-hidden="true"[^>]*class="astryx-kbd-key"/g);
    expect(matches).toHaveLength(2);
    expect(html).toContain('Ctrl');
    expect(html).toContain('>K<');
  });

  it('uses non-Apple text during SSR and a spoken-word aria-label', async () => {
    const html = await render({keys: 'mod+k'});
    expect(html).toContain('aria-label="Control + K"');
    expect(html).not.toContain('⌘');
  });

  it('renders symbols for special keys and aliases', async () => {
    expect(await render({keys: 'enter'})).toContain('↵');
    expect(await render({keys: 'backspace'})).toContain('⌫');
    expect(await render({keys: 'tab'})).toContain('⇥');
    expect(await render({keys: 'escape'})).toContain('Esc');
    expect(await render({keys: 'esc'})).toContain('Esc');
    expect(await render({keys: 'up'})).toContain('↑');
    expect(await render({keys: 'shift+plus'})).toContain('>+<');
  });

  it('builds the accessible name from joined spoken labels', async () => {
    const html = await render({keys: 'ctrl+shift+p'});
    expect(html).toContain('aria-label="Control + Shift + P"');
    expect(await render({keys: 'enter'})).toContain('aria-label="Enter"');
    expect(await render({keys: 'shift+plus'})).toContain('aria-label="Shift + Plus"');
  });

  it('normalizes casing and whitespace in keys', async () => {
    const html = await render({keys: ' MOD + K '});
    expect(html).toContain('aria-label="Control + K"');
  });

  it('switches to Apple symbols after mount on macOS', async () => {
    Object.defineProperty(navigator, 'platform', {
      configurable: true,
      value: 'MacIntel',
    });
    const wrapper = mount(Kbd, {props: {keys: 'mod+k'}});
    await nextTick();
    expect(wrapper.text()).toContain('⌘');
    expect(wrapper.attributes('aria-label')).toBe('Command + K');
    wrapper.unmount();
  });

  it('ignores a caller aria-label (Kbd owns its accessible name)', async () => {
    const html = await render({keys: 'enter', 'aria-label': 'caller label'});
    expect(html).toContain('aria-label="Enter"');
    expect(html).not.toContain('caller label');
  });
});

// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file CommandPaletteInput.test.ts
 * @output CommandPaletteInput 的 SSR 冒烟 + combobox/searchbox 语义 +
 *   自动聚焦属性 + 受控值 + 事件 + 样式契约
 * @position 契约 §7。
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, nextTick, ref} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import CommandPaletteInput from './CommandPaletteInput.vue';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/CommandPalette/CommandPaletteInput.vue'),
  'utf8',
);

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({
    render: () => h(CommandPaletteInput, props),
  });
  return stripComments(await renderToString(app));
}

describe('CommandPaletteInput — SSR', () => {
  it('默认渲染：包裹类 + search 图标 + searchbox 输入 + 原生 traits', async () => {
    const html = await renderSsr();
    expect(html).toContain('class="astryx-command-palette-input"');
    expect(html).toContain('type="text"');
    expect(html).toContain('role="searchbox"');
    expect(html).toContain('aria-label="Search commands"');
    expect(html).toContain('placeholder="Search…"');
    expect(html).toContain('enterkeyhint="search"');
    expect(html).toContain('autocorrect="off"');
    // 默认自动聚焦：Dialog 用 data-autofocus 找焦点目标
    expect(html).toContain('data-autofocus="true"');
    // 未受控时不输出 value 属性（官方 value={undefined}）
    expect(html).not.toContain('value=');
    // 独立使用无 popup 时角色为 searchbox
    expect(html).not.toContain('role="combobox"');
  });

  it('hasAutoFocus=false → 不输出 data-autofocus', async () => {
    const html = await renderSsr({hasAutoFocus: false});
    expect(html).not.toContain('data-autofocus');
  });

  it('受控 value 输出 value 属性', async () => {
    const html = await renderSsr({value: 'home'});
    expect(html).toContain('value="home"');
  });

  it('endContent 输出在尾部容器内', async () => {
    const html = await renderSsr({endContent: '⌘K'});
    expect(html).toContain('astryx-command-palette-input__end');
    expect(html).toContain('⌘K');
  });

  it('调用方自带 popup 语义 → 降级为 combobox 并把调用方属性原样传出', async () => {
    const html = await renderSsr({
      role: 'combobox',
      'aria-expanded': 'false',
      'aria-controls': 'my-list',
      'aria-autocomplete': 'list',
    });
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="my-list"');
    expect(html).toContain('aria-autocomplete="list"');
  });

  it('透传 id 落到 input 元素（官方 {...props} 落点）', async () => {
    const html = await renderSsr({id: 'query-field'});
    expect(html).toMatch(/<input[^>]*id="query-field"/);
  });

  it('className 落到包裹元素', async () => {
    const html = await renderSsr({className: 'consumer-input'});
    expect(html).toMatch(/<div[^>]*class="[^"]*consumer-input/);
  });

  it('SFC 样式包含官方 wrapper / input 声明', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base');
    expect(SFC_SOURCE).toContain('padding-inline: var(--spacing-4)');
    expect(SFC_SOURCE).toContain('padding-block: var(--spacing-3)');
    expect(SFC_SOURCE).toContain('transition-delay: 150ms');
    expect(SFC_SOURCE).toContain('@starting-style');
    expect(SFC_SOURCE).toContain('font-size: max(1rem, var(--text-body-size))');
    expect(SFC_SOURCE).toContain('::placeholder');
  });
});

describe('CommandPaletteInput — 交互（独立使用）', () => {
  it('输入触发 onValueChange', async () => {
    const onValueChange = vi.fn();
    const wrapper = mount(CommandPaletteInput, {props: {onValueChange}});
    await wrapper.find('input').setValue('home');
    expect(onValueChange).toHaveBeenCalledWith('home');
  });

  it('受控 value + onValueChange：输入只是上报，DOM 值由调用方决定', async () => {
    const value = ref('home');
    const onValueChange = vi.fn((next: string) => {
      value.value = next;
    });
    const wrapper = mount(
      {
        setup: () => () =>
          h(CommandPaletteInput, {value: value.value, onValueChange}),
      },
      {attachTo: document.body},
    );
    await wrapper.find('input').setValue('home!');
    expect(onValueChange).toHaveBeenCalledWith('home!');
    await nextTick();
    expect(wrapper.find('input').element.value).toBe('home!');
    wrapper.unmount();
  });

  it('onKeyDown prop 在组合键处理后仍被调用', async () => {
    const onKeyDown = vi.fn();
    const wrapper = mount(CommandPaletteInput, {props: {onKeyDown}});
    await wrapper.find('input').trigger('keydown', {key: 'a'});
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });
});

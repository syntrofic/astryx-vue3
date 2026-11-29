// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file CommandPaletteItem.test.ts
 * @output CommandPaletteItem 的 SSR 冒烟 + option 语义 + 主题状态 data-* +
 *   按压属性 + 点击选择 / 禁用不触发 + 样式契约
 * @position 契约 §7。
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, nextTick} from 'vue';
import type {VNodeChild} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import CommandPaletteItem from './CommandPaletteItem.vue';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/CommandPalette/CommandPaletteItem.vue'),
  'utf8',
);

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(
  props: Record<string, unknown>,
  slotContent?: VNodeChild,
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(
        CommandPaletteItem,
        props as never,
        slotContent === undefined ? undefined : {default: () => slotContent},
      ),
  });
  return stripComments(await renderToString(app));
}

describe('CommandPaletteItem — SSR', () => {
  it('渲染 role=option + aria-selected=false + data-value + 按压属性', async () => {
    const html = await renderSsr({value: 'settings'}, 'Settings');
    expect(html).toContain('class="astryx-command-palette-item astryx-interaction-overlay--background-color"');
    expect(html).toContain('role="option"');
    expect(html).toContain('aria-selected="false"');
    expect(html).toContain('data-value="settings"');
    expect(html).toContain('data-astryx-pressable');
    expect(html).not.toContain('data-highlighted');
    expect(html).not.toContain('data-selected');
    expect(html).not.toContain('data-disabled');
    expect(html).not.toContain('aria-disabled');
  });

  it('isHighlighted / isSelected / isDisabled → data-* 反射（状态值 = 状态名）', async () => {
    const html = await renderSsr(
      {value: 'a', isHighlighted: true, isSelected: true, isDisabled: true},
      'Alpha',
    );
    expect(html).toContain('data-highlighted="highlighted"');
    expect(html).toContain('data-selected="selected"');
    expect(html).toContain('data-disabled="disabled"');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('aria-disabled="true"');
  });

  it('id / className 透传', async () => {
    const html = await renderSsr({value: 'a', id: 'opt-a', className: 'consumer-row'}, 'Alpha');
    expect(html).toContain('id="opt-a"');
    expect(html).toContain('consumer-row');
  });

  it('SFC 样式包含官方 item 声明与状态声明', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base');
    expect(SFC_SOURCE).toContain('border-radius: var(--radius-inner)');
    expect(SFC_SOURCE).toContain('font-size: var(--text-label-size)');
    expect(SFC_SOURCE).toContain('line-height: var(--text-label-leading)');
    expect(SFC_SOURCE).toContain('background-color: var(--color-overlay-hover)');
    expect(SFC_SOURCE).toContain('background-color: var(--color-accent-muted)');
    expect(SFC_SOURCE).toContain('opacity: 0.5');
    expect(SFC_SOURCE).toContain('user-select: none');
  });
});

describe('CommandPaletteItem — 交互（独立使用）', () => {
  it('点击触发 onSelect(value)', async () => {
    const onSelect = vi.fn();
    const wrapper = mount(CommandPaletteItem, {
      props: {value: 'settings', onSelect},
      slots: {default: 'Settings'},
    });
    await wrapper.trigger('click');
    expect(onSelect).toHaveBeenCalledWith('settings');
  });

  it('禁用时不挂载点击处理器（onSelect 不触发）', async () => {
    const onSelect = vi.fn();
    const wrapper = mount(CommandPaletteItem, {
      props: {value: 'settings', isDisabled: true, onSelect},
      slots: {default: 'Settings'},
    });
    expect(wrapper.attributes('aria-disabled')).toBe('true');
    await wrapper.trigger('click');
    await nextTick();
    expect(onSelect).not.toHaveBeenCalled();
  });
});

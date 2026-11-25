// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file CommandPaletteFooter.test.ts
 * @output CommandPaletteFooter 的 SSR 冒烟 + 默认 Kbd 提示 + 自定义内容 + 样式契约
 * @position 契约 §7。
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import type {VNodeChild} from 'vue';
import {renderToString} from '@vue/server-renderer';

import CommandPaletteFooter from './CommandPaletteFooter.vue';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/CommandPalette/CommandPaletteFooter.vue'),
  'utf8',
);

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(
  props: Record<string, unknown> = {},
  slotContent?: VNodeChild,
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(
        CommandPaletteFooter,
        props,
        slotContent === undefined ? undefined : {default: () => slotContent},
      ),
  });
  return stripComments(await renderToString(app));
}

describe('CommandPaletteFooter — SSR', () => {
  it('默认渲染三段键盘提示（Kbd 键帽 + 英文文案）', async () => {
    const html = await renderSsr();
    expect(html).toContain('class="astryx-command-palette-footer"');
    // 三个内部 hint 容器
    expect(html.match(/astryx-command-palette-footer__hint/g)?.length).toBe(3);
    // Kbd 键帽（aria-hidden 的内部 kbd 元素）
    expect(html).toContain('astryx-kbd');
    expect(html).toContain('Navigate');
    expect(html).toContain('Select');
    expect(html).toContain('Close');
  });

  it('自定义 children 替换默认提示', async () => {
    const html = await renderSsr({}, 'Type to filter available commands.');
    expect(html).toContain('class="astryx-command-palette-footer"');
    expect(html).toContain('Type to filter available commands.');
    expect(html).not.toContain('Navigate');
    expect(html).not.toContain('astryx-command-palette-footer__hint');
  });

  it('children prop 字符串回退同样替换默认提示', async () => {
    const html = await renderSsr({children: 'Custom footer hint'});
    expect(html).toContain('Custom footer hint');
    expect(html).not.toContain('Navigate');
  });

  it('SFC 样式包含官方 footer / hint 声明', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base');
    expect(SFC_SOURCE).toContain('flex-wrap: wrap');
    expect(SFC_SOURCE).toContain('gap: var(--spacing-4)');
    expect(SFC_SOURCE).toContain('gap: var(--spacing-1)');
    expect(SFC_SOURCE).toContain('flex-shrink: 0');
    expect(SFC_SOURCE).toContain('font-size: var(--text-supporting-size)');
    expect(SFC_SOURCE).toContain('color: var(--color-text-secondary)');
  });
});

// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file CommandPaletteEmpty.test.ts
 * @output CommandPaletteEmpty 的 SSR 冒烟 + 稳定类 + 内容/attrs 透传 + 样式契约
 * @position 契约 §7：SSR 不抛错、稳定类、关键 DOM 契约、样式声明来源。
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import type {VNodeChild} from 'vue';
import {renderToString} from '@vue/server-renderer';

import CommandPaletteEmpty from './CommandPaletteEmpty.vue';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/CommandPalette/CommandPaletteEmpty.vue'),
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
        CommandPaletteEmpty,
        props,
        slotContent === undefined ? undefined : {default: () => slotContent},
      ),
  });
  return stripComments(await renderToString(app));
}

describe('CommandPaletteEmpty — SSR', () => {
  it('渲染稳定类与插槽文本，且不输出 role', async () => {
    const html = await renderSsr({}, 'No results');
    expect(html).toContain('class="astryx-command-palette-empty"');
    expect(html).toContain('No results');
    expect(html).not.toContain('role=');
  });

  it('children prop 作为字符串回退', async () => {
    const html = await renderSsr({children: 'Type to search'});
    expect(html).toContain('Type to search');
  });

  it('透传 className / id / data-* / aria-hidden', async () => {
    const html = await renderSsr({
      className: 'consumer-empty',
      id: 'empty-1',
      'data-testid': 'empty',
      'aria-hidden': 'true',
    }, 'Nothing here');
    expect(html).toContain('consumer-empty');
    expect(html).toContain('id="empty-1"');
    expect(html).toContain('data-testid="empty"');
    expect(html).toContain('aria-hidden="true"');
  });

  it('SFC 样式包含官方声明（overflow-wrap / 文本包裹变量 / 令牌）', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base');
    expect(SFC_SOURCE).toContain('overflow-wrap: anywhere');
    expect(SFC_SOURCE).toContain('--_astryx-text-overflow-wrap: anywhere');
    expect(SFC_SOURCE).toContain('var(--spacing-8)');
    expect(SFC_SOURCE).toContain('var(--color-text-secondary)');
  });
});

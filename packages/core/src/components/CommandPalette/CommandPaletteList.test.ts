// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file CommandPaletteList.test.ts
 * @output CommandPaletteList 的 SSR 冒烟 + listbox 语义 + id 输出 + 样式契约
 * @position 契约 §7。面板内 listbox 只在有可选结果时出现，见 CommandPalette.test.ts。
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import type {VNodeChild} from 'vue';
import {renderToString} from '@vue/server-renderer';

import CommandPaletteList from './CommandPaletteList.vue';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/CommandPalette/CommandPaletteList.vue'),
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
        CommandPaletteList,
        props,
        slotContent === undefined ? undefined : {default: () => slotContent},
      ),
  });
  return stripComments(await renderToString(app));
}

describe('CommandPaletteList — SSR', () => {
  it('独立组合恒为 listbox：role / aria-label 输出为 Commands', async () => {
    const html = await renderSsr({}, h('div', {role: 'option'}, 'Home'));
    expect(html).toContain('class="astryx-command-palette-list"');
    expect(html).toContain('role="listbox"');
    expect(html).toContain('aria-label="Commands"');
    expect(html).toContain('role="option"');
  });

  it('label 可覆写；id 透传', async () => {
    const html = await renderSsr({label: 'Quick actions', id: 'results'}, 'content');
    expect(html).toContain('aria-label="Quick actions"');
    expect(html).toContain('id="results"');
  });

  it('透传 className', async () => {
    const html = await renderSsr({className: 'consumer-list'}, 'content');
    expect(html).toContain('consumer-list');
  });

  it('SFC 样式包含官方 list 声明', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base');
    expect(SFC_SOURCE).toContain('overflow-y: auto');
    expect(SFC_SOURCE).toContain('max-height: 100%');
    expect(SFC_SOURCE).toContain('padding: var(--spacing-1)');
    expect(SFC_SOURCE).toContain('flex-direction: column');
    expect(SFC_SOURCE).toContain('gap: var(--spacing-0-5)');
  });
});

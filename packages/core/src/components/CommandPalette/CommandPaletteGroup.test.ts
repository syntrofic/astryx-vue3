// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file CommandPaletteGroup.test.ts
 * @output CommandPaletteGroup 的 SSR 冒烟 + group 语义 + 标题主题目标类 + 样式契约
 * @position 契约 §7。
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import type {VNodeChild} from 'vue';
import {renderToString} from '@vue/server-renderer';

import CommandPaletteGroup from './CommandPaletteGroup.vue';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/CommandPalette/CommandPaletteGroup.vue'),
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
        CommandPaletteGroup,
        props as never,
        slotContent === undefined ? undefined : {default: () => slotContent},
      ),
  });
  return stripComments(await renderToString(app));
}

describe('CommandPaletteGroup — SSR', () => {
  it('渲染 role=group + aria-label + aria-hidden 标题 + 稳定主题目标类', async () => {
    const html = await renderSsr({heading: 'Navigation'}, h('div', {role: 'option'}, 'Home'));
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Navigation"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('class="astryx-command-palette-group-heading"');
    expect(html).toContain('Navigation');
    expect(html).toContain('class="astryx-command-palette-group"');
    expect(html).toContain('role="option"');
  });

  it('透传 className / id', async () => {
    const html = await renderSsr({heading: 'Actions', className: 'consumer-group', id: 'g1'});
    expect(html).toContain('consumer-group');
    expect(html).toContain('id="g1"');
  });

  it('SFC 样式包含官方 group / heading 声明', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base');
    expect(SFC_SOURCE).toContain('flex-direction: column');
    expect(SFC_SOURCE).toContain('gap: var(--spacing-0-5)');
    expect(SFC_SOURCE).toContain('padding-block: var(--spacing-1)');
    expect(SFC_SOURCE).toContain('font-size: var(--text-supporting-size)');
    expect(SFC_SOURCE).toContain('line-height: var(--text-supporting-leading)');
    expect(SFC_SOURCE).toContain('user-select: none');
  });
});

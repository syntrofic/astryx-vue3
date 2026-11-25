// Copyright (c) Meta Platforms, Inc. and affiliates.
// Code 组件测试：SSR 冒烟 + dir="ltr" + data-* 反射 + 变体。

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import Code from './Code.vue';

async function render(
  props: Record<string, unknown> = {},
  slot = 'const x = 1',
): Promise<string> {
  const app = createSSRApp({
    render: () => h(Code, props, {default: () => slot}),
  });
  return renderToString(app);
}

describe('Code', () => {
  it('SSR renders a <code dir="ltr"> with the stable class and reflected attributes', async () => {
    const html = await render();
    expect(html).toMatch(/<code[^>]*dir="ltr"/);
    expect(html).toContain('class="astryx-code');
    expect(html).toContain('data-color="primary"');
    expect(html).not.toContain('data-size');
    expect(html).toContain('const x = 1');
  });

  it('reflects every color', async () => {
    for (const color of ['primary', 'secondary', 'inherit']) {
      const html = await render({color});
      expect(html, color).toContain(`data-color="${color}"`);
    }
  });

  it('reflects size="inherit"', async () => {
    const html = await render({size: 'inherit'});
    expect(html).toContain('data-size="inherit"');
  });

  it('lets a caller override dir through attrs', async () => {
    const app = createSSRApp({
      render: () => h(Code, {dir: 'rtl'}, {default: () => 'x'}),
    });
    const html = await renderToString(app);
    expect(html).toContain('dir="rtl"');
  });
});

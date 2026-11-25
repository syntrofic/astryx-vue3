// Copyright (c) Meta Platforms, Inc. and affiliates.
// DropdownMenuDivider 测试：SSR 结构（委托 Divider）+ 主题类 + margin。

import {describe, expect, it} from 'vitest';
import {createSSRApp, h, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import DropdownMenuDivider from './DropdownMenuDivider.vue';

async function renderSSR(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({render: () => h(DropdownMenuDivider as Component, props)});
  return renderToString(app);
}

describe('DropdownMenuDivider (SSR)', () => {
  it('renders a separator with the dropdown-menu-divider theme class', async () => {
    const html = await renderSSR();
    expect(html).toContain('role="separator"');
    expect(html).toContain('aria-orientation="horizontal"');
    expect(html).toContain('astryx-divider');
    expect(html).toContain('astryx-dropdown-menu-divider');
    expect(html).toContain('data-variant="subtle"');
  });

  it('merges a caller class next to the theme class', async () => {
    const html = await renderSSR({className: 'my-divider'});
    expect(html).toContain('astryx-dropdown-menu-divider');
    expect(html).toContain('my-divider');
  });
});

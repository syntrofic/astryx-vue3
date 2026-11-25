// Copyright (c) Meta Platforms, Inc. and affiliates.
// DropdownMenuGroup 测试：SSR 结构 / role=group / 标题命名 / 无标题分支。

import {describe, expect, it} from 'vitest';
import {createSSRApp, h, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import DropdownMenuGroup from './DropdownMenuGroup.vue';

async function renderSSR(
  props: Record<string, unknown> = {},
  slot = 'rows',
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(DropdownMenuGroup as Component, props, {default: () => slot}),
  });
  return renderToString(app);
}

describe('DropdownMenuGroup (SSR)', () => {
  it('renders role=group named by its heading', async () => {
    const html = await renderSSR({title: 'Version history'});
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-labelledby=');
    expect(html).toContain('class="astryx-dropdown-menu-section-heading"');
    expect(html).toContain('Version history');
    expect(html).toContain('rows');
  });

  it('renders an unnamed group without a heading', async () => {
    const html = await renderSSR({});
    expect(html).toContain('role="group"');
    expect(html).not.toContain('astryx-dropdown-menu-section-heading');
    expect(html).toContain('rows');
  });

  it('keeps a caller aria-labelledby when there is no title', async () => {
    const html = await renderSSR({'aria-labelledby': 'external-heading'});
    expect(html).toContain('aria-labelledby="external-heading"');
  });

  it('lets a group heading own the name when both are present', async () => {
    const html = await renderSSR({title: 'Group', 'aria-labelledby': 'external-heading'});
    expect(html).not.toContain('aria-labelledby="external-heading"');
  });
});

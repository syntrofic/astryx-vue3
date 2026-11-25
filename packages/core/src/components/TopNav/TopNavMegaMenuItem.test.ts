// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file TopNavMegaMenuItem.test.ts
 * @output TopNavMegaMenuItem 的 SSR 分支用例
 */

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import TopNavMegaMenuItem from './TopNavMegaMenuItem.vue';

async function ssr(props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) {
  const app = createSSRApp({render: () => h(TopNavMegaMenuItem as never, props, slots)});
  return renderToString(app);
}

describe('TopNavMegaMenuItem', () => {
  it('SSR 冒烟：href → a + 桌面行结构', async () => {
    const html = await ssr({title: 'Analytics', href: '/analytics'});
    expect(html).toContain('class="astryx-top-nav-mega-menu-item');
    expect(html).toContain('astryx-top-nav-mega-menu-item__desktop');
    expect(html).toContain('href="/analytics"');
    expect(html).toContain('Analytics');
  });

  it('无 href 无 onClick → div（不可交互行）', async () => {
    const html = await ssr({title: 'Analytics'});
    expect(html).toContain('<div');
    expect(html).toContain('astryx-top-nav-mega-menu-item__desktop');
    expect(html).not.toContain('href=');
  });

  it('description 渲染为第二行 span', async () => {
    const html = await ssr({title: 'Analytics', description: 'Track behavior', href: '/a'});
    expect(html).toContain('astryx-top-nav-mega-menu-item__desktop-description');
    expect(html).toContain('Track behavior');
  });
});

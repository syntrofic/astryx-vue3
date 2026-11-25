// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file TopNavMegaMenuFeaturedCard.test.ts
 * @output TopNavMegaMenuFeaturedCard 的 SSR 用例
 */

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import TopNavMegaMenuFeaturedCard from './TopNavMegaMenuFeaturedCard.vue';

async function ssr(props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) {
  const app = createSSRApp({render: () => h(TopNavMegaMenuFeaturedCard as never, props, slots)});
  return renderToString(app);
}

describe('TopNavMegaMenuFeaturedCard', () => {
  it('SSR 冒烟：标题 + 描述', async () => {
    const html = await ssr({title: 'New'});
    expect(html).toContain('class="astryx-top-nav-mega-menu-featured-card');
    expect(html).toContain('New');
  });

  it('无 imageAlt 的图片显式装饰', async () => {
    const html = await ssr({title: 'New', image: '/promo.png'});
    expect(html).toMatch(/alt(="")?[ >]/);
    expect(html).toContain('role="presentation"');
    expect(html).toContain('aria-hidden="true"');
  });

  it('有 imageAlt 时输出 alt 且不装饰', async () => {
    const html = await ssr({title: 'New', image: '/promo.png', imageAlt: 'Team'});
    expect(html).toContain('alt="Team"');
    expect(html).not.toContain('role="presentation"');
  });

  it('CTA 链接渲染 linkLabel + 箭头', async () => {
    const html = await ssr({title: 'New', linkLabel: 'Read', linkHref: '/blog'});
    expect(html).toContain('href="/blog"');
    expect(html).toContain('Read');
    expect(html).toContain('→');
  });
});

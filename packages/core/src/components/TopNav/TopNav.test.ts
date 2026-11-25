// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file TopNav.test.ts
 * @output TopNav 的 SSR + 区域顺序 + AppShell 渲染模式（mobile-bar / drawer）用例
 */

import {describe, expect, it} from 'vitest';
import {computed, createSSRApp, defineComponent, h, provide, type VNodeChild} from 'vue';
import {renderToString} from '@vue/server-renderer';
import TopNav from './TopNav.vue';
import {
  TopNavMobileContentContext,
  TopNavRenderContext,
  type TopNavRenderMode,
} from './topNavContexts';

async function ssr(props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}) {
  const app = createSSRApp({render: () => h(TopNav as never, props, slots)});
  return renderToString(app);
}

/**
 * 模拟 AppShell 的 context 接线（官方 AppShell 以 provider 包裹 topNav 槽内容）：
 * 同一份 TopNav 在不同 renderMode / mobileContent 下的 SSR 输出。
 */
async function ssrInRegion(
  mode: TopNavRenderMode,
  mobileContent: unknown,
  props: Record<string, unknown> = {},
  slots: Record<string, unknown> = {},
) {
  const Region = defineComponent({
    setup() {
      provide(TopNavRenderContext, computed(() => mode));
      provide(TopNavMobileContentContext, computed(() => mobileContent as VNodeChild));
      return () => h(TopNav as never, props, slots);
    },
  });
  return renderToString(createSSRApp(Region));
}

const stripComments = (html: string) => html.replace(/<!--[\s\S]*?-->/g, '').trim();

describe('TopNav', () => {
  it('SSR 冒烟：nav.astryx-top-nav[role=navigation][aria-label]', async () => {
    const html = await ssr({}, {default: () => 'Items'});
    expect(html).toContain('class="astryx-top-nav');
    expect(html).toContain('role="navigation"');
    expect(html).toContain('aria-label="Top navigation"');
    expect(html).toContain('Items');
    expect(html).toContain('astryx-top-nav__base');
  });

  it('label 覆盖默认地标名称', async () => {
    const html = await ssr({label: 'Main navigation'});
    expect(html).toContain('aria-label="Main navigation"');
  });

  it('四区域按 heading → start → center → end 顺序渲染', async () => {
    const html = await ssr(
      {heading: 'App', startContent: 'Home', centerContent: 'Search', endContent: 'End'},
      {default: () => 'Child'},
    );
    // startContent 优先于 children（官方语义）
    expect(html).not.toContain('>Child<');
    const positions = ['App', 'Home', 'Search', 'End'].map(text => html.indexOf(`>${text}<`));
    expect(positions.every(index => index >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it('有 centerContent 时使用三区域布局 + rightSection', async () => {
    const html = await ssr({centerContent: 'Search'});
    expect(html).toContain('astryx-top-nav__base-three-region');
    expect(html).toContain('astryx-top-nav__center-content');
    expect(html).toContain('astryx-top-nav__right-section');
  });

  it('无 centerContent 时使用两区域布局 + endContent', async () => {
    const html = await ssr({endContent: 'End'});
    expect(html).toContain('astryx-top-nav__base-flex');
    expect(html).toContain('astryx-top-nav__end-content');
    expect(html).not.toContain('astryx-top-nav__right-section');
  });

  // ===========================================================================
  // AppShell 接线：renderMode='mobile-bar' / 'drawer'（官方 TopNavRenderContext）
  // ===========================================================================
  it('mobile-bar 模式：简化顶栏（data-mode）+ heading + endContent，无桌面区域', async () => {
    const html = await ssrInRegion('mobile-bar', null, {
      heading: 'App',
      startContent: 'Home',
      endContent: 'End',
    });
    expect(html).toContain('data-mode="mobile-bar"');
    expect(html).toContain('astryx-top-nav__mobile-bar');
    expect(html).toContain('astryx-top-nav__mobile-bar-heading');
    expect(html).toContain('>App<');
    expect(html).toContain('>End<');
    // mobile-bar 不渲染桌面区域（startContent 只进抽屉）
    expect(html).not.toContain('astryx-top-nav__left-section');
    expect(html).not.toContain('>Home<');
    // 无 AppShell 移动上下文（isMobile=false）时 MobileNavToggle 不渲染
    expect(html).not.toContain('mobile-nav-toggle');
  });

  it('drawer 模式：start/center 进 MobileNav 抽屉，无内容时返回 null', async () => {
    const html = await ssrInRegion('drawer', null, {
      heading: 'App',
      startContent: 'Home',
      centerContent: 'Search',
      endContent: 'End',
    });
    expect(html).toContain('<dialog');
    expect(html).toContain('astryx-mobile-nav__drawer');
    expect(html).toContain('astryx-top-nav__drawer-items');
    expect(html).toContain('Home');
    expect(html).toContain('Search');
    // 抽屉不渲染 endContent（官方语义）
    expect(html).not.toContain('>End<');

    // 官方：drawer 模式且无条目、无 mobile content → 不渲染空抽屉
    const empty = await ssrInRegion('drawer', null, {heading: 'App', endContent: 'End'});
    expect(stripComments(empty)).toBe('');
  });

  it('drawer 模式：mobile content（AppShell 传入的 SideNav）渲染在条目之后', async () => {
    const html = await ssrInRegion(
      'drawer',
      h('div', {class: 'side-content'}, 'Side'),
      {heading: 'App', startContent: 'Home'},
    );
    expect(html).toContain('astryx-top-nav__drawer-items');
    expect(html).toContain('astryx-top-nav__drawer-extra-content');
    expect(html).toContain('side-content');
    expect(html.indexOf('Home')).toBeLessThan(html.indexOf('side-content'));
  });
});

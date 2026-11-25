// Copyright (c) Meta Platforms, Inc. and affiliates.
// Tab 测试：必须位于 TabList 内；nav/tabs 双模式的 ARIA 由 TabList.test.ts 覆盖，这里补充 SSR 细节。

import {describe, expect, it} from 'vitest';
import {createSSRApp, h, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import TabList from './TabList.vue';
import Tab from './Tab.vue';

async function renderTab(props: Record<string, unknown>, listProps: Record<string, unknown>) {
  const app = createSSRApp({
    render: () => h(TabList as Component, {value: 'home', ...listProps}, () => [h(Tab as Component, props)]),
  });
  return renderToString(app);
}

describe('Tab', () => {
  it('渲染 hover 层 + label + sizer + indicator', async () => {
    const html = await renderTab({value: 'home', label: 'Home'}, {});
    expect(html).toContain('astryx-tab__hover');
    expect(html).toContain('astryx-tab__label-text');
    expect(html).toContain('astryx-tab__label-sizer');
    expect(html).toContain('astryx-tab-indicator');
    expect(html).toContain('data-tab-value="home"');
  });

  it('tabs 模式 panelId → aria-controls；nav 模式忽略', async () => {
    const tabs = await renderTab({value: 'home', label: 'Home', panelId: 'panel'}, {role: 'tablist'});
    expect(tabs).toContain('aria-controls="panel"');
    const nav = await renderTab({value: 'home', label: 'Home'}, {});
    expect(nav).not.toContain('aria-controls="panel"');
    expect(nav).toContain('aria-current="true"');
  });
});

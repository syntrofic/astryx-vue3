// Copyright (c) Meta Platforms, Inc. and affiliates.
// TabMenu 测试：关闭态触发器语义（展开态未移植，见 README）。

import {describe, expect, it} from 'vitest';
import {createSSRApp, h, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import TabList from './TabList.vue';
import TabMenu from './TabMenu.vue';

async function renderMenu(value: string) {
  const app = createSSRApp({
    render: () =>
      h(TabList as Component, {value}, () => [
        h(TabMenu as Component, {
          label: 'More',
          options: [{value: 'a', label: 'A'}, {value: 'b', label: 'B'}],
        }),
      ]),
  });
  return renderToString(app);
}

describe('TabMenu', () => {
  it('关闭态：aria-haspopup/aria-expanded/aria-controls/data-tab-menu', async () => {
    const html = await renderMenu('x');
    expect(html).toContain('data-tab-menu');
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls=');
    expect(html).toContain('astryx-tab-menu');
    expect(html).toContain('<template>');
  });

  it('选中 option 时 trigger 使用 option label + tabindex=0 + indicator', async () => {
    const html = await renderMenu('b');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('astryx-tab-indicator');
    expect(html).toContain('data-selected="selected"');
    expect(html).toContain('>B<');
  });
});

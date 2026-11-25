// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import NavIcon from './NavIcon.vue';

describe('NavIcon', () => {
  it('SSR：span.astryx-nav-icon + 圆形强调色类 + 内容', async () => {
    const app = createSSRApp({render: () => h(NavIcon, {icon: 'star'})});
    const html = await renderToString(app);
    expect(html).toContain('class="astryx-nav-icon astryx-nav-icon__base"');
    expect(html).toContain('star');
  });

  it('默认插槽优先于 icon prop', async () => {
    const app = createSSRApp({render: () => h(NavIcon, {icon: 'prop'}, {default: () => 'slot'})});
    const html = await renderToString(app);
    expect(html).toContain('slot');
    expect(html).not.toContain('prop');
  });
});

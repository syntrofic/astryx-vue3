// Copyright (c) Meta Platforms, Inc. and affiliates.
// Blockquote 组件测试：SSR 冒烟 + cite 渲染分支。

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import Blockquote from './Blockquote.vue';

async function render(
  props: Record<string, unknown> = {},
  slot = 'Design is how it works.',
  slots: Record<string, unknown> = {},
): Promise<string> {
  const app = createSSRApp({
    render: () => h(Blockquote, props as never, {default: () => slot, ...slots}),
  });
  return renderToString(app);
}

describe('Blockquote', () => {
  it('SSR renders a <blockquote> with the stable class', async () => {
    const html = await render();
    expect(html).toMatch(/<blockquote[^>]*class="astryx-blockquote/);
    expect(html).toContain('Design is how it works.');
    expect(html).not.toContain('<cite');
  });

  it('renders the cite after the quoted content', async () => {
    const html = await render({cite: 'Steve Jobs'});
    expect(html).toContain('<cite class="astryx-blockquote__cite">');
    expect(html).toContain('Steve Jobs');
    expect(html.indexOf('Design is how it works.')).toBeLessThan(
      html.indexOf('Steve Jobs'),
    );
  });

  it('does not render cite for an empty string', async () => {
    const html = await render({cite: ''});
    expect(html).not.toContain('<cite');
  });

  it('renders rich attribution from the #cite slot', async () => {
    const html = await render({}, 'Quote', {
      cite: () => h('span', 'Slotted Source'),
    });
    expect(html).toContain('<cite class="astryx-blockquote__cite">');
    expect(html).toContain('Slotted Source');
  });

  it('renders numeric cite', async () => {
    const html = await render({cite: 2026});
    expect(html).toContain('2026');
  });
});

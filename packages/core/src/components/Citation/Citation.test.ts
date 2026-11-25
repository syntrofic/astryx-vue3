// Copyright (c) Meta Platforms, Inc. and affiliates.
// Citation 测试：SSR 结构 / label vs number / 安全 URL / icon。

import {describe, expect, it} from 'vitest';
import {createSSRApp, h, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import Citation from './Citation.vue';

async function render(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({render: () => h(Citation as Component, props)});
  return renderToString(app);
}

describe('Citation', () => {
  it('label 变体带 URL：anchor + role=doc-noteref + aria-label + title + target/rel', async () => {
    const html = await render({
      source: {title: 'Example', url: 'https://example.com'},
      number: 1,
    });
    expect(html).toContain('<a');
    expect(html).toContain('astryx-citation');
    expect(html).toContain('data-variant="label"');
    expect(html).toContain('role="doc-noteref"');
    expect(html).toContain('aria-label="Citation 1: Example"');
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('title="Example"');
    expect(html).toContain('Example');
  });

  it('label 无 URL：span + role=group，无 target/href', async () => {
    const html = await render({source: {title: 'No URL'}, number: 2});
    expect(html).toContain('<span');
    expect(html).toContain('role="group"');
    expect(html).not.toContain('href=');
    expect(html).toContain('aria-label="Citation 2: No URL"');
  });

  it('不安全 URL 不渲染链接', async () => {
    const html = await render({
      source: {title: 'Unsafe', url: 'javascript:alert(1)'},
      number: 7,
    });
    expect(html).not.toContain('href=');
    expect(html).toContain('role="group"');
  });

  it('number 变体显示序号，data-variant=number', async () => {
    const html = await render({source: {title: 'N'}, number: 3, variant: 'number'});
    expect(html).toContain('data-variant="number"');
    expect(html).toContain('>3<');
    expect(html).toContain('aria-label="Citation 3: N"');
  });

  it('title 缺省回退为 number', async () => {
    const html = await render({source: {}, number: 8});
    expect(html).toContain('title="8"');
    expect(html).toContain('aria-label="Citation 8: 8"');
  });

  it('src 渲染 icon 圆形容器内的 img（alt="" 装饰）', async () => {
    const html = await render({
      source: {title: 'Favicon', url: 'https://example.com', src: '/favicon.png'},
      number: 5,
    });
    expect(html).toContain('<img');
    expect(html).toContain('src="/favicon.png"');
    expect(html).toMatch(/alt(="")?[ >]/);
  });

  it('icon 字符串按图片 URL 处理', async () => {
    const html = await render({source: {title: 'Legacy', icon: '/favicon.png'}, number: 6});
    expect(html).toContain('src="/favicon.png"');
  });
});

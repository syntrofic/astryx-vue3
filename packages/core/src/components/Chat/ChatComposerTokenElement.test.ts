// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChatComposerTokenElement.test.ts
 * @output SSR 冒烟 + data-astryx-token 序列化契约 + Badge/自定义渲染
 */

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import ChatComposerTokenElement from './ChatComposerTokenElement.vue';

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(props: Record<string, any>): Promise<string> {
  const app = createSSRApp({render: () => h(ChatComposerTokenElement, props as never)});
  return stripComments(await renderToString(app));
}

describe('ChatComposerTokenElement — SSR', () => {
  it('data-astryx-token + value + contenteditable=false + tokenSpan 类', async () => {
    const html = await renderSsr({token: {value: '@alice', label: '@alice'}});
    expect(html).toMatch(/data-astryx-token(="")?[\s>]/);
    expect(html).toContain('data-astryx-token-value="@alice"');
    expect(html).toContain('contenteditable="false"');
    expect(html).toContain('astryx-chat-composer-input__token-span');
  });

  it('Badge 型 token 渲染 Badge（label/variant）', async () => {
    const html = await renderSsr({token: {value: '#tag', label: '#tag', variant: 'blue'}});
    expect(html).toContain('astryx-badge');
    expect(html).toContain('data-variant="blue"');
  });

  it('自定义 render token 渲染其返回内容', async () => {
    const html = await renderSsr({
      token: {value: '/cmd', render: () => h('strong', null, 'CMD')},
    });
    expect(html).toContain('<strong>CMD</strong>');
  });

  it('class 透传', async () => {
    const html = await renderSsr({token: {value: 'x', label: 'x'}, className: 'consumer-class'});
    expect(html).toContain('consumer-class');
  });
});

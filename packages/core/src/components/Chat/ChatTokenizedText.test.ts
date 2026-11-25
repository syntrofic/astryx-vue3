// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChatTokenizedText.test.ts
 * @output SSR 冒烟 + token 切分 + 空值忽略 + Badge 渲染 + 自定义 render
 */

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import ChatTokenizedText from './ChatTokenizedText.vue';
import {MENTION_TOKENS} from './ChatTokenizedText.fixtures';

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(props: Record<string, any>, slot?: () => unknown): Promise<string> {
  const app = createSSRApp({
    render: () => h(ChatTokenizedText, props, slot ? {default: slot} : undefined),
  });
  return stripComments(await renderToString(app));
}

describe('ChatTokenizedText — SSR', () => {
  it('无 tokens 时原样渲染文本 + 稳定类', async () => {
    const html = await renderSsr({}, () => 'plain text');
    expect(html).toContain('class="astryx-chat-tokenized-text"');
    expect(html).toContain('plain text');
    expect(html).not.toContain('astryx-chat-tokenized-text__token');
  });

  it('token 值被替换为内联 Badge，文本片段保留', async () => {
    const html = await renderSsr({tokens: MENTION_TOKENS}, () => 'Hi @alice and @bob');
    expect(html).toContain('Hi ');
    expect(html).toContain('astryx-badge');
    expect(html).toContain('astryx-chat-tokenized-text__token');
    expect(html).toContain('@alice');
    expect(html).toContain('@bob');
  });

  it('空 token value 被忽略（按字面文本渲染）', async () => {
    const html = await renderSsr({tokens: [{value: '', label: ''}]}, () => 'plain');
    expect(html).not.toContain('astryx-chat-tokenized-text__token');
    expect(html).toContain('plain');
  });

  it('重复 token 全部替换', async () => {
    const html = await renderSsr(
      {tokens: [{value: '@x', label: '@x'}]},
      () => '@x and @x',
    );
    expect(html.match(/astryx-chat-tokenized-text__token/g)?.length).toBe(2);
  });

  it('空文本渲染空根元素', async () => {
    const html = await renderSsr({}, () => '');
    expect(html).toContain('class="astryx-chat-tokenized-text"');
  });

  it('自定义 render token 渲染其返回内容', async () => {
    const html = await renderSsr(
      {tokens: [{value: '/cmd', render: () => h('em', null, 'CMD')}]},
      () => 'run /cmd now',
    );
    expect(html).toContain('<em>CMD</em>');
  });
});

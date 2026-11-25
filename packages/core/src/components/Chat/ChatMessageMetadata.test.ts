// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChatMessageMetadata.test.ts
 * @output SSR 冒烟 + 空内容返回 null + 状态图标/aria/title + 分隔符条件
 */

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import ChatMessageMetadata from './ChatMessageMetadata.vue';
import {CHAT_MESSAGE_STATUSES} from './ChatMessageMetadata.fixtures';

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(props: Record<string, any>): Promise<string> {
  const app = createSSRApp({render: () => h(ChatMessageMetadata, props)});
  return stripComments(await renderToString(app));
}

describe('ChatMessageMetadata — SSR', () => {
  it('无内容时返回 null（无根元素）', async () => {
    const html = await renderSsr({});
    expect(html.trim()).toBe('');
  });

  it('timestamp 单独渲染并带稳定类', async () => {
    const html = await renderSsr({timestamp: '2:30 PM'});
    expect(html).toContain('class="astryx-chat-message-metadata"');
    expect(html).toContain('2:30 PM');
    expect(html).not.toContain('·');
  });

  it('timestamp + footer 之间出现分隔符', async () => {
    const html = await renderSsr({timestamp: '2:30 PM', footer: 'GPT-5'});
    expect(html).toContain('·');
    expect(html.indexOf('2:30 PM')).toBeLessThan(html.indexOf('·'));
    expect(html.indexOf('GPT-5')).toBeGreaterThan(html.indexOf('·'));
  });

  it.each(CHAT_MESSAGE_STATUSES)('status="%s" → title/aria-label + 状态类', async status => {
    const html = await renderSsr({status});
    expect(html).toContain('astryx-chat-message-metadata__status');
    expect(html).toContain('aria-label="Message ');
    expect(html).toContain('title="');
  });

  it('error 状态带 error 修饰类；sending 带 pulse 类', async () => {
    expect(await renderSsr({status: 'error'})).toContain('__status--error');
    expect(await renderSsr({status: 'sending'})).toContain('__status--pulse');
  });

  it('user sender 从上下文读取并反向排列', async () => {
    const {default: ChatMessage} = await import('./ChatMessage.vue');
    const app = createSSRApp({
      render: () =>
        h(ChatMessage, {sender: 'user'}, {
          default: () => h(ChatMessageMetadata, {timestamp: 'now'}),
        }),
    });
    const html = stripComments(await renderToString(app));
    expect(html).toContain('astryx-chat-message-metadata--user');
  });
});

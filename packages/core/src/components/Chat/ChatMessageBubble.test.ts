// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChatMessageBubble.test.ts
 * @output SSR 冒烟 + variant/group/width + sender context + name/metadata 槽位
 */

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import ChatMessageBubble from './ChatMessageBubble.vue';
import ChatMessage from './ChatMessage.vue';
import {CHAT_BUBBLE_GROUPS, CHAT_BUBBLE_VARIANTS} from './ChatMessageBubble.fixtures';

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(props: Record<string, any>, slot: () => unknown): Promise<string> {
  const app = createSSRApp({render: () => h(ChatMessageBubble, props, {default: slot})});
  return stripComments(await renderToString(app));
}

const body = () => 'Bubble';

describe('ChatMessageBubble — SSR', () => {
  it('缺省 context：sender=assistant、density=balanced、variant=filled', async () => {
    const html = await renderSsr({}, body);
    expect(html).toContain('class="astryx-chat-message-bubble astryx-chat-message-bubble--assistant"');
    expect(html).toContain('data-sender="assistant"');
    expect(html).toContain('data-density="balanced"');
    expect(html).toContain('data-variant="filled"');
  });

  it.each(CHAT_BUBBLE_VARIANTS)('variant="%s" → 同名 data-*', async variant => {
    const html = await renderSsr({variant}, body);
    expect(html).toContain(`data-variant="${variant}"`);
  });

  it.each(CHAT_BUBBLE_GROUPS)('group="%s" → 发送者一侧圆角修饰类', async group => {
    const html = await renderSsr({group}, body);
    expect(html).toContain(`astryx-chat-message-bubble--group-${group}-assistant`);
  });

  it('width 字符串 → 动态 CSS 变量（类 + 变量形态）', async () => {
    const html = await renderSsr({width: '100%'}, body);
    expect(html).toContain('astryx-chat-message-bubble--sized');
    expect(html).toContain('--astryx-chat-message-bubble-width:100%');
  });

  it('width 数字 → String() 输出变量值', async () => {
    const html = await renderSsr({width: 320}, body);
    expect(html).toContain('--astryx-chat-message-bubble-width:320');
  });

  it('name 渲染带 data-chat-name 的名前行；metadata 渲染在气泡之后', async () => {
    const html = await renderSsr({name: 'Cindy', metadata: '2:30 PM'}, body);
    expect(html).toContain('data-chat-name');
    expect(html).toContain('astryx-chat-message-bubble__name-row');
    expect(html).toContain('astryx-chat-message-bubble__metadata');
    expect(html.indexOf('astryx-chat-message-bubble__name-row')).toBeLessThan(
      html.indexOf('data-variant'),
    );
    expect(html.indexOf('astryx-chat-message-bubble__metadata')).toBeGreaterThan(
      html.indexOf('data-variant'),
    );
  });

  it('空 name / metadata 不渲染包裹元素', async () => {
    const html = await renderSsr({name: '', metadata: ''}, body);
    expect(html).not.toContain('data-chat-name');
    expect(html).not.toContain('astryx-chat-message-bubble__metadata');
  });
});

describe('ChatMessageBubble — sender context', () => {
  it('位于 ChatMessage 内时读取上下文 sender/density（user → align-end）', () => {
    const app = createSSRApp({
      render: () =>
        h(ChatMessage, {sender: 'user', density: 'spacious'}, {
          default: () => h(ChatMessageBubble, {variant: 'ghost'}, {default: () => 'Hi'}),
        }),
    });
    return renderToString(app).then(html => {
      expect(html).toContain('data-sender="user"');
      expect(html).toContain('astryx-chat-message-bubble--ghost');
      expect(html).toContain('data-density="spacious"');
    });
  });
});

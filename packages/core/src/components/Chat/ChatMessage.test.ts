// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChatMessage.test.ts
 * @output SSR 冒烟 + sender/density data-* + aria 标签连线 + 槽位/插槽渲染
 * @position 契约 §7：SSR 不抛错、稳定类/data-*、每个枚举值、关键 DOM 契约。
 */

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import ChatMessage from './ChatMessage.vue';
import {CHAT_DENSITIES, CHAT_MESSAGE_SENDERS} from './ChatMessage.fixtures';

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(
  props: Record<string, any>,
  slot?: () => unknown,
  extraSlots?: Record<string, () => unknown>,
): Promise<string> {
  const app = createSSRApp({
    render: () => h(ChatMessage, props as never, {...(slot ? {default: slot} : {}), ...extraSlots} as never),
  });
  return stripComments(await renderToString(app));
}

describe('ChatMessage — SSR', () => {
  it('渲染 article + 稳定类 + data-sender/data-density + aria-label', async () => {
    const html = await renderSsr({sender: 'assistant'}, () => 'Hello');
    expect(html).toContain('class="astryx-chat-message"');
    expect(html).toContain('data-sender="assistant"');
    expect(html).toContain('data-density="balanced"');
    expect(html).toContain('aria-label="Message from assistant"');
    expect(html).toContain('<article');
    expect(html).not.toContain('aria-labelledby');
  });

  it.each(CHAT_MESSAGE_SENDERS)('sender="%s" → 同名 data-*', async sender => {
    const html = await renderSsr({sender}, () => 'x');
    expect(html).toContain(`data-sender="${sender}"`);
  });

  it.each(CHAT_DENSITIES)('density="%s" → 同名 data-*', async density => {
    const html = await renderSsr({sender: 'user', density}, () => 'x');
    expect(html).toContain(`data-density="${density}"`);
  });

  it('有 name 时 aria-labelledby 指向名称节点（id 存在且引用正确）', async () => {
    const html = await renderSsr({sender: 'user', name: 'Cindy'}, () => 'x');
    const labelMatch = html.match(/aria-labelledby="([^"]+)"/);
    expect(labelMatch).not.toBeNull();
    expect(html).toContain(`id="${labelMatch![1]}"`);
  });

  it('system 发送者不渲染 avatar/name/metadata 槽位', async () => {
    const html = await renderSsr(
      {sender: 'system', avatar: 'A', name: 'N', metadata: 'M'},
      () => 'x',
    );
    expect(html).not.toContain('astryx-chat-message__avatar');
    expect(html).not.toContain('astryx-chat-message__name');
    expect(html).not.toContain('astryx-chat-message__metadata');
  });

  it('avatar 存在时根元素带 with-avatar 修饰类；name 时 :has 偏移由数据属性驱动', async () => {
    const html = await renderSsr({sender: 'assistant', avatar: 'A', name: 'N'}, () => 'x');
    expect(html).toContain('astryx-chat-message--with-avatar');
    expect(html).toContain('astryx-chat-message__name');
  });

  it('空 name / metadata（isRenderable=false）不渲染槽位', async () => {
    const html = await renderSsr({sender: 'assistant', name: '', metadata: ''}, () => 'x');
    expect(html).not.toContain('astryx-chat-message__name');
    expect(html).not.toContain('astryx-chat-message__metadata');
  });

  it('数字 0 作为 name 仍渲染', async () => {
    const html = await renderSsr({sender: 'assistant', name: 0}, () => 'x');
    expect(html).toContain('astryx-chat-message__name');
    expect(html).toContain('>0<');
  });

  it('具名插槽覆盖 avatar/name/metadata 字符串 prop', async () => {
    const app = createSSRApp({
      render: () =>
        h(ChatMessage, {sender: 'user', name: 'prop-name'}, {
          default: () => 'body',
          name: () => h('strong', null, 'slot-name'),
          avatar: () => h('img', {src: '/a.png', alt: ''}),
        }),
    });
    const html = stripComments(await renderToString(app));
    expect(html).toContain('slot-name');
    expect(html).not.toContain('prop-name');
    expect(html).toContain('src="/a.png"');
  });
});

describe('ChatMessage — 上下文与 attrs', () => {
  it('provide 的 sender/density 被子组件读取（ChatMessageBubble data-*）', () => {
    const wrapper = mount(ChatMessage, {
      props: {sender: 'user', density: 'compact'},
      slots: {default: () => h('span', null, 'body')},
    });
    expect(wrapper.find('.astryx-chat-message').attributes('data-sender')).toBe('user');
    expect(wrapper.find('.astryx-chat-message').attributes('data-density')).toBe('compact');
  });

  it('data-testid 与调用方 class 透传到根元素', async () => {
    const html = await renderSsr(
      {sender: 'assistant', 'data-testid': 'msg', className: 'consumer-class'},
      () => 'x',
    );
    expect(html).toContain('data-testid="msg"');
    expect(html).toContain('consumer-class');
  });
});

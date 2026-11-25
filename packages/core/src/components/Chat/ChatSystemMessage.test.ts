// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChatSystemMessage.test.ts
 * @output SSR 冒烟 + default/divider 变体 + icon + data-variant
 */

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import ChatSystemMessage from './ChatSystemMessage.vue';

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(props: Record<string, any>, slot: () => unknown): Promise<string> {
  const app = createSSRApp({render: () => h(ChatSystemMessage, props, {default: slot})});
  return stripComments(await renderToString(app));
}

describe('ChatSystemMessage — SSR', () => {
  it('默认变体：稳定类 + data-variant + 居中内容行', async () => {
    const html = await renderSsr({}, () => 'Conversation started');
    expect(html).toContain('class="astryx-chat-system-message"');
    expect(html).toContain('data-variant="default"');
    expect(html).toContain('astryx-chat-system-message__content');
  });

  it('divider 变体：外层 width 包裹 + Divider（role="separator"）', async () => {
    const html = await renderSsr({variant: 'divider'}, () => 'Today');
    expect(html).toContain('data-variant="divider"');
    expect(html).toContain('role="separator"');
    expect(html).toContain('astryx-chat-system-message__divider-wrap');
  });

  it('icon 可渲染时渲染图标槽；divider 变体忽略 icon', async () => {
    const withIcon = await renderSsr({icon: '!'}, () => 'Notice');
    expect(withIcon).toContain('astryx-chat-system-message__icon');
    const divider = await renderSsr({variant: 'divider', icon: '!'}, () => 'D');
    expect(divider).not.toContain('astryx-chat-system-message__icon');
  });

  it('class 透传', async () => {
    const html = await renderSsr({className: 'consumer-class'}, () => 'S');
    expect(html).toContain('consumer-class');
  });
});

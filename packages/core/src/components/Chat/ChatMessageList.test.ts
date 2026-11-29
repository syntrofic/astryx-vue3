// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChatMessageList.test.ts
 * @output SSR 冒烟 + log/aria-live/aria-busy + density/gap + spacer + 空状态
 */

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import ChatMessageList from './ChatMessageList.vue';

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(props: Record<string, any>, slot?: () => unknown): Promise<string> {
  const app = createSSRApp({
    render: () => h(ChatMessageList, props, slot ? {default: slot} : undefined),
  });
  return stripComments(await renderToString(app));
}

describe('ChatMessageList — SSR', () => {
  it('role="log" + aria-live="polite" + tabindex=0 + 稳定类 + data-density', async () => {
    const html = await renderSsr({}, () => 'Row');
    expect(html).toContain('role="log"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('class="astryx-chat-message-list astryx-focus-outline--focus-visible"');
    expect(html).toContain('data-density="balanced"');
    expect(html).not.toContain('aria-busy');
  });

  it('isStreaming → aria-busy="true"（流式期间等整段完成再播报）', async () => {
    const html = await renderSsr({isStreaming: true}, () => 'Row');
    expect(html).toContain('aria-busy="true"');
  });

  it('align=bottom（默认）渲染 spacer；align=top 不渲染', async () => {
    expect(await renderSsr({}, () => 'Row')).toContain('astryx-chat-message-list__spacer');
    expect(await renderSsr({align: 'top'}, () => 'Row')).not.toContain(
      'astryx-chat-message-list__spacer',
    );
  });

  it.each([['compact'], ['balanced'], ['spacious']])(
    'density="%s" → 内部 gap 修饰类',
    async density => {
      const html = await renderSsr({density}, () => 'Row');
      expect(html).toContain(`astryx-chat-message-list__gap--${density}`);
    },
  );

  it('gap 覆盖 density 行距（小数刻度类名安全化）', async () => {
    expect(await renderSsr({gap: 0}, () => 'Row')).toContain('astryx-chat-message-list__override--0');
    expect(await renderSsr({gap: 1.5}, () => 'Row')).toContain(
      'astryx-chat-message-list__override--1-5',
    );
  });

  it('无 children 时渲染 emptyState；有 children 时不渲染', async () => {
    const empty = await renderSsr({emptyState: 'No messages'});
    expect(empty).toContain('astryx-chat-message-list__empty');
    expect(empty).toContain('No messages');
    const filled = await renderSsr({emptyState: 'No messages'}, () => 'Row');
    expect(filled).not.toContain('astryx-chat-message-list__empty');
  });

  it('class / data-testid 透传', async () => {
    const html = await renderSsr({className: 'consumer-class', 'data-testid': 'list'}, () => 'R');
    expect(html).toContain('consumer-class');
    expect(html).toContain('data-testid="list"');
  });
});

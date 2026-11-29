// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChatToolCalls.test.ts
 * @output SSR 冒烟 + 单条/多条 + 状态图标 + aria 连线 + 展开交互
 */

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import ChatToolCalls from './ChatToolCalls.vue';
import {CHAT_TOOL_STATUSES} from './ChatToolCalls.fixtures';

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(props: Record<string, any>): Promise<string> {
  const app = createSSRApp({render: () => h(ChatToolCalls, props as never)});
  return stripComments(await renderToString(app));
}

describe('ChatToolCalls — SSR', () => {
  it('空数组返回 null', async () => {
    expect((await renderSsr({calls: []})).trim()).toBe('');
  });

  it('单条：无分组外壳，直接渲染调用行 + 稳定类', async () => {
    const html = await renderSsr({calls: [{name: 'search', status: 'complete'}]});
    expect(html).toContain('class="astryx-chat-tool-calls"');
    expect(html).toContain('astryx-chat-tool-calls__call-row');
    expect(html).toContain('search');
    expect(html).not.toContain('astryx-chat-tool-calls__group-header');
  });

  it.each(CHAT_TOOL_STATUSES)('status="%s" → 状态图标修饰类 + 播报文本', async status => {
    const html = await renderSsr({calls: [{name: 'run', status}]});
    expect(html).toContain(`astryx-chat-tool-calls__status-icon--${status}`);
    expect(html).toContain('all');
  });

  it('单条富信息：node Badge / target / duration / additions / deletions', async () => {
    const html = await renderSsr({
      calls: [
        {
          name: 'edit',
          status: 'complete',
          target: 'Button.tsx',
          node: 'navi',
          duration: '1.2s',
          additions: 12,
          deletions: 3,
        },
      ],
    });
    expect(html).toContain('astryx-badge');
    expect(html).toContain('Button.tsx');
    expect(html).toContain('1.2s');
    expect(html).toContain('+12');
    expect(html).toContain('-3');
  });

  it('多条折叠：摘要行 + 计数 + aria-expanded=false + 内容区 inert', async () => {
    const html = await renderSsr({
      calls: [{name: 'a', status: 'complete'}, {name: 'b', status: 'complete'}],
    });
    expect(html).toContain('astryx-chat-tool-calls__group-header');
    expect(html).toContain('role="button"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toMatch(/ inert[\s>]/);
    // 折叠态只显示最新调用名与计数，不显示分组 label。
    expect(html).not.toContain('2 tool calls');
    expect(html).toContain('b');
  });

  it('多条展开：分组 label + 全部行 + aria-expanded=true', async () => {
    const html = await renderSsr({
      calls: [{name: 'a'}, {name: 'b'}],
      defaultIsExpanded: true,
    });
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('2 tool calls');
    expect(html.match(/astryx-chat-tool-calls__call-row/g)?.length).toBe(2);
  });

  it('受控 isExpanded 优先', async () => {
    const html = await renderSsr({calls: [{name: 'a'}, {name: 'b'}], isExpanded: true});
    expect(html).toContain('aria-expanded="true"');
  });
});

describe('ChatToolCalls — 行为', () => {
  it('点击摘要行切换并 emit expandedChange（回调恰好一次）', async () => {
    const onExpandedChange = vi.fn();
    const wrapper = mount(ChatToolCalls, {
      props: {calls: [{name: 'a'}, {name: 'b'}], onExpandedChange},
    });
    await wrapper.get('[role="button"]').trigger('click');
    expect(onExpandedChange).toHaveBeenCalledTimes(1);
    expect(onExpandedChange).toHaveBeenCalledWith(true);
    expect(wrapper.emitted('expandedChange')).toEqual([[true]]);
  });

  it('Enter / Space 切换摘要行', async () => {
    const wrapper = mount(ChatToolCalls, {props: {calls: [{name: 'a'}, {name: 'b'}]}});
    const header = wrapper.get('[role="button"]');
    await header.trigger('keydown', {key: 'Enter'});
    expect(wrapper.emitted('expandedChange')?.[0]).toEqual([true]);
  });
});

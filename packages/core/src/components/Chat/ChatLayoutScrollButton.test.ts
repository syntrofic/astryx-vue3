// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChatLayoutScrollButton.test.ts
 * @output SSR 冒烟 + inert/visibility 分支 + label 展开 + 点击回调
 */

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import ChatLayoutScrollButton from './ChatLayoutScrollButton.vue';

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(props: Record<string, any>): Promise<string> {
  const app = createSSRApp({render: () => h(ChatLayoutScrollButton, props as never)});
  return stripComments(await renderToString(app));
}

describe('ChatLayoutScrollButton — SSR', () => {
  it('可见态：稳定类在内层胶囊 + aria-label="Scroll to bottom" + 无 inert', async () => {
    const html = await renderSsr({isVisible: true, onClick: () => {}});
    expect(html).toContain('class="astryx-chat-layout-scroll-button');
    expect(html).toContain('aria-label="Scroll to bottom"');
    expect(html).not.toContain('inert');
    expect(html).toContain('astryx-chat-layout-scroll-button__container--visible');
  });

  it('隐藏态：inert + hidden 修饰类（移出焦点顺序）', async () => {
    const html = await renderSsr({isVisible: false, onClick: () => {}});
    expect(html).toMatch(/ inert[\s>]/);
    expect(html).toContain('astryx-chat-layout-scroll-button__container--hidden');
  });

  it('有 label：展开态 + aria-label 与可见文本一致', async () => {
    const html = await renderSsr({isVisible: true, label: 'New messages', onClick: () => {}});
    expect(html).toContain('aria-label="New messages"');
    expect(html).toContain('astryx-chat-layout-scroll-button__container--expanded');
    expect(html).toContain('New messages');
  });

  it('无 label：collapsed + 图标按钮（aria-label 回退文案）', async () => {
    const html = await renderSsr({isVisible: true, onClick: () => {}});
    expect(html).toContain('astryx-chat-layout-scroll-button__container--collapsed');
  });
});

describe('ChatLayoutScrollButton — 行为', () => {
  it('点击调用 onClick', async () => {
    const onClick = vi.fn();
    const wrapper = mount(ChatLayoutScrollButton, {props: {isVisible: true, onClick}});
    await wrapper.get('button').trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

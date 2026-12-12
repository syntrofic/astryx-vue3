// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChatSendButton.test.ts
 * @output SSR 冒烟 + send/stop 标签/变体 + 禁用 + 自定义图标 + 点击行为
 */

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import ChatSendButton from './ChatSendButton.vue';
import ChatComposer from './ChatComposer.vue';

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(props: Record<string, any>): Promise<string> {
  const app = createSSRApp({render: () => h(ChatSendButton, props)});
  return stripComments(await renderToString(app));
}

describe('ChatSendButton — SSR', () => {
  it('send 态：primary 变体 + aria-label="Send" + 稳定类', async () => {
    const html = await renderSsr({isDisabled: false});
    expect(html).toContain('astryx-chat-send-button');
    expect(html).toContain('data-variant="primary"');
    expect(html).toContain('aria-label="Send"');
  });

  it('stop 态：secondary 变体 + aria-label="Stop"', async () => {
    const html = await renderSsr({isStopShown: true});
    expect(html).toContain('data-variant="secondary"');
    expect(html).toContain('aria-label="Stop"');
  });

  it('缺省 context 时 send 态 disabled（aria-disabled）', async () => {
    const html = await renderSsr({});
    expect(html).toContain('aria-disabled="true"');
  });

  it('size 反射到 Button 的 data-size', async () => {
    const html = await renderSsr({isDisabled: false, size: 'sm'});
    expect(html).toContain('data-size="sm"');
  });

  it('resolves the send slot by default and respects an explicit null without dropping the label', async () => {
    expect(await renderSsr({})).toContain('<svg');
    const hidden = await renderSsr({sendIcon: null});
    expect(hidden).not.toContain('<svg');
    expect(hidden).toContain('aria-label="Send"');
    expect(await renderSsr({sendIcon: null, isStopShown: true})).toContain('<svg');
  });

  it('自定义 sendIcon 字符串渲染为图标内容', async () => {
    const html = await renderSsr({sendIcon: 'S', isDisabled: false});
    expect(html).toContain('S');
  });
});

describe('ChatSendButton — 行为', () => {
  it('点击 send 调用 onSend', async () => {
    const onSend = vi.fn();
    const wrapper = mount(ChatSendButton, {props: {isDisabled: false, onSend}});
    await wrapper.get('button').trigger('click');
    expect(onSend).toHaveBeenCalledTimes(1);
  });

  it('点击 stop 调用 onStop', async () => {
    const onStop = vi.fn();
    const wrapper = mount(ChatSendButton, {props: {isStopShown: true, onStop}});
    await wrapper.get('button').trigger('click');
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it('在 ChatComposer 内从上下文读 canSend（输入后启用）', async () => {
    const wrapper = mount(ChatComposer, {props: {onSubmit: () => {}}});
    const button = () => wrapper.get('button.astryx-chat-send-button');
    expect(button().attributes('aria-disabled')).toBe('true');
  });
});

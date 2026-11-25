// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Chat.test.ts
 * @output 家族占位（官方无 Chat 组件）的插槽渲染冒烟 + 公开组件清单
 */

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import Chat from './Chat.vue';
import {CHAT_PUBLIC_COMPONENTS} from './Chat.types';

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

describe('Chat — 家族占位', () => {
  it('渲染默认插槽且不产生包裹 DOM', async () => {
    const app = createSSRApp({render: () => h(Chat, null, {default: () => 'family'})});
    expect(stripComments(await renderToString(app))).toBe('family');
  });

  it('空插槽渲染空片段', async () => {
    const app = createSSRApp({render: () => h(Chat)});
    expect(stripComments(await renderToString(app))).toBe('');
  });

  it('公开组件清单与官方 Chat.doc.mjs 的 14 个组件一致', () => {
    expect(CHAT_PUBLIC_COMPONENTS).toHaveLength(14);
    expect(CHAT_PUBLIC_COMPONENTS).toContain('ChatComposerTokenElement');
    expect(CHAT_PUBLIC_COMPONENTS).not.toContain('ChatPastedTextToken');
  });
});

// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChatDictationButton.test.ts
 * @output SSR 冒烟 + 支持/不支持分支 + 聆听态均衡器条 + 点击 toggle
 */

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import ChatDictationButton from './ChatDictationButton.vue';

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

function makeDictation(overrides: Record<string, unknown> = {}) {
  return {
    isSupported: true,
    isListening: false,
    isSpeaking: false,
    volume: 0,
    bands: [0, 0, 0, 0, 0],
    rawBands: [0, 0, 0, 0, 0],
    interimTranscript: '',
    start: () => {},
    stop: () => {},
    abort: () => {},
    toggle: () => {},
    ...overrides,
  };
}

async function renderSsr(props: Record<string, any>): Promise<string> {
  const app = createSSRApp({render: () => h(ChatDictationButton, props as never)});
  return stripComments(await renderToString(app));
}

describe('ChatDictationButton — SSR', () => {
  it('支持时渲染麦克风按钮 + Start dictation 标签', async () => {
    const html = await renderSsr({dictation: makeDictation()});
    expect(html).toContain('astryx-chat-dictation-button');
    expect(html).toContain('aria-label="Start dictation"');
    expect(html).not.toContain('astryx-chat-dictation-button__bars');
  });

  it('不支持且默认隐藏 → 不渲染', async () => {
    expect(await renderSsr({dictation: makeDictation({isSupported: false})})).toBe('');
  });

  it('不支持但 isHiddenWhenUnsupported=false → 渲染且 disabled', async () => {
    const html = await renderSsr({
      dictation: makeDictation({isSupported: false}),
      isHiddenWhenUnsupported: false,
    });
    expect(html).toContain('aria-disabled="true"');
  });

  it('聆听态：渲染 5 条均衡器条（aria-hidden）+ Stop dictation 标签', async () => {
    const html = await renderSsr({
      dictation: makeDictation({isListening: true, volume: 0.3, bands: [0.1, 0.4, 0.6, 0.3, 0.2]}),
    });
    expect(html).toContain('aria-label="Stop dictation"');
    expect(html.match(/astryx-chat-dictation-button__bar"/g)?.length).toBe(5);
  });

  it('label prop 覆盖可访问名', async () => {
    const html = await renderSsr({dictation: makeDictation(), label: 'Talk'});
    expect(html).toContain('aria-label="Talk"');
  });
});

describe('ChatDictationButton — 行为', () => {
  it('点击调用 dictation.toggle', async () => {
    const toggle = vi.fn();
    const wrapper = mount(ChatDictationButton, {
      props: {dictation: makeDictation({toggle})},
    });
    await wrapper.get('button').trigger('click');
    expect(toggle).toHaveBeenCalledTimes(1);
  });
});

// Copyright (c) Meta Platforms, Inc. and affiliates.
// composables 测试：useClipboard / useClipboardCopy

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h} from 'vue';
import {mount} from '@vue/test-utils';
import {renderToString} from '@vue/server-renderer';
import {
  useClipboard,
  useClipboardCopy,
  type UseClipboardCopyReturn,
  type UseClipboardReturn,
} from './useClipboard';
import {__resetLiveRegionsForTest} from './useAnnounce';

function stubClipboard(writeText: (text: string) => Promise<void>): ReturnType<typeof vi.fn> {
  const mock = vi.fn(writeText);
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {writeText: mock},
  });
  return mock;
}

async function flushFrames(): Promise<void> {
  await new Promise(resolve => setTimeout(resolve, 40));
  await new Promise(resolve => setTimeout(resolve, 20));
}

beforeEach(() => {
  __resetLiveRegionsForTest();
});

afterEach(() => {
  __resetLiveRegionsForTest();
  // 移除 clipboard stub
  delete (navigator as {clipboard?: unknown}).clipboard;
  vi.restoreAllMocks();
});

describe('useClipboard', () => {
  it('成功复制：写入剪贴板、isCopied 置 true 并按 resetAfterMs 复位', async () => {
    const writeText = stubClipboard(async () => {});
    const holder: {api: UseClipboardReturn | null} = {api: null};
    const Comp = defineComponent({
      setup() {
        holder.api = useClipboard({resetAfterMs: 80});
        return () => h('div');
      },
    });
    const wrapper = mount(Comp);
    const api = holder.api;
    if (api == null) throw new Error('useClipboard did not run');
    const result = await api.copy('hello');
    expect(result).toBe(true);
    expect(writeText).toHaveBeenCalledWith('hello');
    expect(api.isCopied.value).toBe(true);

    await new Promise(resolve => setTimeout(resolve, 120));
    expect(api.isCopied.value).toBe(false);
    wrapper.unmount();
  });

  it('成功复制按 announce 向 polite region 播报', async () => {
    stubClipboard(async () => {});
    const holder: {api: UseClipboardReturn | null} = {api: null};
    const Comp = defineComponent({
      setup() {
        holder.api = useClipboard({announce: 'Copied'});
        return () => h('div');
      },
    });
    const wrapper = mount(Comp);
    const api = holder.api;
    if (api == null) throw new Error('useClipboard did not run');
    await api.copy('text');
    await flushFrames();
    expect(
      document.querySelector('[data-astryx-live-region="polite"]')?.textContent,
    ).toBe('Copied');
    wrapper.unmount();
  });

  it('快速再次复制会重启复位计时（确认状态保持完整时长）', async () => {
    stubClipboard(async () => {});
    const holder: {api: UseClipboardReturn | null} = {api: null};
    const Comp = defineComponent({
      setup() {
        holder.api = useClipboard({resetAfterMs: 80});
        return () => h('div');
      },
    });
    const wrapper = mount(Comp);
    const api = holder.api;
    if (api == null) throw new Error('useClipboard did not run');
    await api.copy('a');
    await new Promise(resolve => setTimeout(resolve, 50));
    await api.copy('b');
    // 第一次复制的计时（80ms）若未被重启，这里应该已经复位
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(api.isCopied.value).toBe(true);
    await new Promise(resolve => setTimeout(resolve, 60));
    expect(api.isCopied.value).toBe(false);
    wrapper.unmount();
  });

  it('写入失败：resolve false、isCopied 不变、isFailed 置 true 并调用 onError', async () => {
    stubClipboard(async () => {
      throw new DOMException('denied', 'NotAllowedError');
    });
    const onError = vi.fn();
    const holder: {api: UseClipboardCopyReturn | null} = {api: null};
    const Comp = defineComponent({
      setup() {
        holder.api = useClipboardCopy({
          resetAfterMs: 80,
          announceFailure: 'Copy failed',
          onError,
        });
        return () => h('div');
      },
    });
    const wrapper = mount(Comp);
    const api = holder.api;
    if (api == null) throw new Error('useClipboardCopy did not run');
    const result = await api.copy('nope');
    expect(result).toBe(false);
    expect(api.isCopied.value).toBe(false);
    expect(api.isFailed.value).toBe(true);
    expect(onError).toHaveBeenCalledTimes(1);
    await flushFrames();
    expect(
      document.querySelector('[data-astryx-live-region="assertive"]')?.textContent,
    ).toBe('Copy failed');
    await new Promise(resolve => setTimeout(resolve, 120));
    expect(api.isFailed.value).toBe(false);
    wrapper.unmount();
  });

  it('非 NotAllowedError 的写入错误也会 resolve false 并上报', async () => {
    stubClipboard(async () => {
      throw new Error('boom');
    });
    const onError = vi.fn();
    const holder: {api: UseClipboardCopyReturn | null} = {api: null};
    const Comp = defineComponent({
      setup() {
        holder.api = useClipboardCopy({onError});
        return () => h('div');
      },
    });
    const wrapper = mount(Comp);
    const api = holder.api;
    if (api == null) throw new Error('useClipboardCopy did not run');
    await expect(api.copy('x')).resolves.toBe(false);
    expect(onError).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it('SSR 渲染不触碰 clipboard 且不抛错', async () => {
    const Comp = defineComponent({
      setup() {
        const {isCopied} = useClipboard();
        return () => h('div', isCopied.value ? 'copied' : 'idle');
      },
    });
    const html = await renderToString(createSSRApp(Comp));
    expect(html).toContain('idle');
  });
});

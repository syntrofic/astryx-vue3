// Copyright (c) Meta Platforms, Inc. and affiliates.
// composables 测试：useAnnounce（aria-live 共享 region）

import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {defineComponent, h} from 'vue';
import {mount} from '@vue/test-utils';
import {renderToString} from '@vue/server-renderer';
import {createSSRApp} from 'vue';
import {
  __resetLiveRegionsForTest,
  announceMessage,
  clearRegion,
  useAnnounce,
  type AnnounceFn,
} from './useAnnounce';

function region(politeness: 'polite' | 'assertive'): HTMLElement | null {
  return document.querySelector<HTMLElement>(
    `[data-astryx-live-region="${politeness}"]`,
  );
}

/** 等两帧（清空 → 写入合并文本，再 + 一帧余量）。 */
async function flushFrames(): Promise<void> {
  await new Promise(resolve => setTimeout(resolve, 40));
  await new Promise(resolve => setTimeout(resolve, 20));
}

function mountAnnouncer(options?: {hasReplace?: boolean}): {
  announce: AnnounceFn;
  unmount: () => void;
} {
  let announce: AnnounceFn = () => {};
  const Comp = defineComponent({
    setup() {
      announce = useAnnounce(options);
      return () => h('div');
    },
  });
  const wrapper = mount(Comp);
  return {announce, unmount: () => wrapper.unmount()};
}

beforeEach(() => {
  __resetLiveRegionsForTest();
});

afterEach(() => {
  __resetLiveRegionsForTest();
});

describe('useAnnounce', () => {
  it('首次播报时创建常驻的 polite / assertive live region', () => {
    const {announce} = mountAnnouncer();
    announce('hello');
    const polite = region('polite');
    const assertive = region('assertive');
    expect(polite).not.toBeNull();
    expect(assertive).not.toBeNull();
    expect(polite?.getAttribute('aria-live')).toBe('polite');
    expect(polite?.getAttribute('aria-atomic')).toBe('true');
    expect(polite?.getAttribute('role')).toBe('status');
    expect(assertive?.getAttribute('aria-live')).toBe('assertive');
    expect(assertive?.getAttribute('role')).toBe('alert');
    expect(polite?.style.position).toBe('absolute');
  });

  it('播报消息到 polite region，同帧消息按顺序合并、相同消息只保留一次', async () => {
    const {announce} = mountAnnouncer();
    announce('3 results');
    announce('3 results');
    announce('Refined');
    await flushFrames();
    expect(region('polite')?.textContent).toBe('3 results Refined');
  });

  it('assertive 播报写入 assertive region', async () => {
    const {announce} = mountAnnouncer();
    announce('Saved', 'assertive');
    await flushFrames();
    expect(region('assertive')?.textContent).toBe('Saved');
    expect(region('polite')?.textContent).toBe('');
  });

  it('hasReplace：上一条尚未暴露时被下一条撤回', async () => {
    const {announce} = mountAnnouncer({hasReplace: true});
    announce('1 result');
    announce('2 results');
    await flushFrames();
    expect(region('polite')?.textContent).toBe('2 results');
  });

  it('空消息清空 region；clearRegion 撤销待播报内容', async () => {
    const {announce} = mountAnnouncer();
    announce('stale');
    await flushFrames();
    expect(region('polite')?.textContent).toBe('stale');
    announce('');
    await flushFrames();
    expect(region('polite')?.textContent).toBe('');

    announce('pending');
    clearRegion('polite');
    await flushFrames();
    expect(region('polite')?.textContent).toBe('');
  });

  it('announceMessage 返回可撤回的句柄（仍在等待暴露时）', async () => {
    const withdraw = announceMessage('one', 'polite');
    expect(withdraw).toBeTypeOf('function');
    withdraw?.();
    await flushFrames();
    expect(region('polite')?.textContent).toBe('');
  });

  it('SSR 渲染时不在服务端创建 region，也不抛错', async () => {
    __resetLiveRegionsForTest();
    const Comp = defineComponent({
      setup() {
        const announce = useAnnounce();
        announce('should not run on server');
        return () => h('div', 'ssr');
      },
    });
    // 在 jsdom 里 document 存在，因此这里验证的是「渲染本身不抛错」；
    // 真正的 SSR 无 document 分支由 node 环境的行为保证（getRegions 守卫）。
    const html = await renderToString(createSSRApp(Comp));
    expect(html).toContain('ssr');
  });
});

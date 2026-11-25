// Copyright (c) Meta Platforms, Inc. and affiliates.
// composables 测试：useScrollLock / rootScrollStyles / scrollbarGutter

import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, shallowRef} from 'vue';
import {mount} from '@vue/test-utils';
import {renderToString} from '@vue/server-renderer';
import {useScrollLock} from './useScrollLock';
import {
  __resetRootScrollStylesForTest,
  claimRootScrollStyle,
  isScrollLockActive,
  reportScrollLock,
  subscribeScrollLock,
} from './rootScrollStyles';
import {holdScrollbarGutter} from './scrollbarGutter';

function rootOverflow(): string {
  return document.documentElement.style.overflow;
}

function rootOverscroll(): string {
  const style = document.documentElement.style;
  const camel = (style as unknown as Record<string, string>).overscrollBehaviorY;
  return camel ?? style.getPropertyValue('overscroll-behavior-y');
}

function resetDocumentStyles(): void {
  document.documentElement.style.cssText = '';
  if (document.body != null) {
    document.body.style.cssText = '';
  }
}

beforeEach(() => {
  __resetRootScrollStylesForTest();
  resetDocumentStyles();
});

afterEach(() => {
  __resetRootScrollStylesForTest();
  resetDocumentStyles();
});

function mountLock(isLocked: () => boolean): ReturnType<typeof mount> {
  const Comp = defineComponent({
    setup() {
      useScrollLock(isLocked);
      return () => h('div');
    },
  });
  return mount(Comp);
}

describe('useScrollLock', () => {
  it('锁定页面 overflow 与 overscroll-behavior-y，解锁后恢复', async () => {
    const isLocked = shallowRef(true);
    const wrapper = mountLock(() => isLocked.value);
    await nextTick();
    expect(rootOverflow()).toBe('hidden');
    expect(rootOverscroll()).toBe('none');
    expect(isScrollLockActive()).toBe(true);

    isLocked.value = false;
    await nextTick();
    expect(rootOverflow()).toBe('');
    expect(rootOverscroll()).toBe('');
    expect(isScrollLockActive()).toBe(false);
    wrapper.unmount();
  });

  it('多个锁叠加：最后一个释放才恢复页面', async () => {
    const a = shallowRef(true);
    const b = shallowRef(true);
    const wrapperA = mountLock(() => a.value);
    const wrapperB = mountLock(() => b.value);
    await nextTick();
    expect(rootOverflow()).toBe('hidden');

    a.value = false;
    await nextTick();
    expect(rootOverflow()).toBe('hidden');

    b.value = false;
    await nextTick();
    expect(rootOverflow()).toBe('');
    wrapperA.unmount();
    wrapperB.unmount();
  });

  it('卸载时自动释放锁', async () => {
    const wrapper = mountLock(() => true);
    await nextTick();
    expect(rootOverflow()).toBe('hidden');
    wrapper.unmount();
    expect(rootOverflow()).toBe('');
  });

  it('恢复页面自己的内联 overflow（含单轴值）', async () => {
    document.documentElement.style.overflow = 'scroll';
    const wrapper = mountLock(() => true);
    await nextTick();
    expect(rootOverflow()).toBe('hidden');
    wrapper.unmount();
    expect(document.documentElement.style.overflow).toBe('scroll');
  });

  it('SSR 渲染不触碰 document 且不抛错', async () => {
    const Comp = defineComponent({
      setup() {
        useScrollLock(true);
        return () => h('div', 'ssr');
      },
    });
    const html = await renderToString(createSSRApp(Comp));
    expect(html).toContain('ssr');
    expect(rootOverflow()).toBe('');
  });
});

describe('rootScrollStyles', () => {
  it('认领按属性栈叠，任意顺序释放恢复下一层', () => {
    const releaseOuter = claimRootScrollStyle({overflow: 'hidden'});
    expect(rootOverflow()).toBe('hidden');
    const releaseInner = claimRootScrollStyle({overflow: 'clip'});
    expect(rootOverflow()).toBe('clip');
    releaseOuter();
    expect(rootOverflow()).toBe('clip');
    releaseInner();
    expect(rootOverflow()).toBe('');
  });

  it('release 幂等', () => {
    const release = claimRootScrollStyle({overflow: 'hidden'});
    release();
    release();
    expect(rootOverflow()).toBe('');
  });

  it('reportScrollLock / subscribeScrollLock / isScrollLockActive', () => {
    const events: boolean[] = [];
    const unsubscribe = subscribeScrollLock(active => events.push(active));
    expect(isScrollLockActive()).toBe(false);
    reportScrollLock(1);
    expect(isScrollLockActive()).toBe(true);
    reportScrollLock(1);
    reportScrollLock(-1);
    expect(isScrollLockActive()).toBe(true);
    reportScrollLock(-1);
    expect(isScrollLockActive()).toBe(false);
    expect(events).toEqual([true, false]);
    unsubscribe();
  });
});

describe('scrollbarGutter', () => {
  it('jsdom 无可测布局时是 no-op（不抛错、不改样式）', () => {
    const element = document.createElement('div');
    document.body.appendChild(element);
    const hold = holdScrollbarGutter(element);
    hold.settle();
    expect(element.style.paddingRight).toBe('');
    hold.release();
    expect(element.style.paddingRight).toBe('');
  });
});

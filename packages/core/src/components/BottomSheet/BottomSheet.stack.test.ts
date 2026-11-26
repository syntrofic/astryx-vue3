// Copyright (c) Meta Platforms, Inc. and affiliates.
// bottomSheetStack 的核心契约（Wave 9 batch B）：
// 叠放顺序 / 让位（recede + inert）/ 单一 scrim 交接 / 顶层 Escape 只关自身。

import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {defineComponent, h, nextTick, ref, type Component} from 'vue';
import {mount} from '@vue/test-utils';
import BottomSheet from './BottomSheet.vue';
import {__resetBottomSheetStackForTest} from './bottomSheetStack';

function stubMatchMedia(): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string): MediaQueryList =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  });
}

async function flush(): Promise<void> {
  await nextTick();
  await nextTick();
  await nextTick();
}

function dialogs(): HTMLDialogElement[] {
  return Array.from(document.body.querySelectorAll<HTMLDialogElement>('dialog'));
}

function dialogByLabel(label: string): HTMLDialogElement {
  const dialog = dialogs().find(
    candidate => candidate.getAttribute('aria-label') === label,
  );
  if (dialog == null) throw new Error(`dialog "${label}" missing`);
  return dialog;
}

beforeEach(stubMatchMedia);

afterEach(() => {
  document.body.innerHTML = '';
  __resetBottomSheetStackForTest();
});

describe('BottomSheet stack', () => {
  it('单层：不标记 data-sheet-stack，backdrop 不透明', async () => {
    const wrapper = mount(BottomSheet as Component, {
      attachTo: document.body,
      props: {isOpen: true, label: 'One'},
      slots: {default: () => 'one'},
    });
    await flush();
    const dialog = dialogByLabel('One');
    expect(dialog.getAttribute('data-sheet-stack')).toBeNull();
    // 官方 BottomSheetStacking.test.tsx「a sheet on its own carries no stack
    // state」：`scrim(dialog)` 为 '1'——非堆叠时 scrimOpacityForView 恒为 '1'，
    // show 与 rest 的 layout effect 都会写入。
    expect(dialog.style.getPropertyValue('--_sheet-scrim-opacity')).toBe('1');
    wrapper.unmount();
  });

  it('叠放：后打开的置顶，先打开的 covered + 后退类 + inert，单一 scrim 归栈底', async () => {
    const firstOpen = ref(false);
    const secondOpen = ref(false);
    const Host = defineComponent({
      setup() {
        return () =>
          h('div', [
            h(
              BottomSheet as Component,
              {
                isOpen: firstOpen.value,
                label: 'First',
                onOpenChange: (open: boolean) => {
                  firstOpen.value = open;
                },
              },
              {default: () => 'first'},
            ),
            h(
              BottomSheet as Component,
              {
                isOpen: secondOpen.value,
                label: 'Second',
                onOpenChange: (open: boolean) => {
                  secondOpen.value = open;
                },
              },
              {default: () => 'second'},
            ),
          ]);
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await flush();
    firstOpen.value = true;
    await flush();
    expect(dialogByLabel('First').getAttribute('data-sheet-stack')).toBeNull();

    secondOpen.value = true;
    await flush();
    const first = dialogByLabel('First');
    const second = dialogByLabel('Second');
    expect(first.getAttribute('data-sheet-stack')).toBe('covered');
    expect(second.getAttribute('data-sheet-stack')).toBe('top');
    expect(first.getAttribute('data-sheet-stack-depth')).toBe('1');
    expect(first.hasAttribute('inert')).toBe(true);
    expect(first.getAttribute('aria-hidden')).toBe('true');
    // 后退：第一层 receded-1 + stack-motion。
    expect(first.className).toContain('astryx-bottom-sheet__positioner--receded-1');
    expect(first.className).toContain('astryx-bottom-sheet__positioner--stack-motion');
    // 单一 scrim 归栈底（最早打开）的 sheet：底层 backdrop 是唯一可见的 scrim，
    // 上层透明（官方 BottomSheetStacking.test.tsx：A='1'、B='0'、C='0'，
    // scrimOwner = order.find(isOpen) 即 rank 最低者）。
    expect(first.style.getPropertyValue('--_sheet-scrim-opacity')).toBe('1');
    expect(second.style.getPropertyValue('--_sheet-scrim-opacity')).toBe('0');

    // 关闭顶层：jsdom 无 CSS 过渡，退出立即完成（官方 transitionMs<=0 同样同步
    // finish），栈塌缩回单层。官方 R12「a standalone sheet presented alone keeps
    // its full contract after a stack has come and gone」：data-sheet-stack 移除、
    // inert 移除、scrim 回 '1'、让位类移除。
    secondOpen.value = false;
    await flush();
    const below = dialogByLabel('First');
    await flush();
    expect(below.getAttribute('data-sheet-stack')).toBeNull();
    expect(below.className).not.toContain('astryx-bottom-sheet__positioner--receded-1');
    expect(below.hasAttribute('inert')).toBe(false);
    expect(below.style.getPropertyValue('--_sheet-scrim-opacity')).toBe('1');
    wrapper.unmount();
  });

  it('Escape 只关闭顶层 sheet，下层保持打开', async () => {
    const firstOpen = ref(false);
    const secondOpen = ref(false);
    const Host = defineComponent({
      setup() {
        return () =>
          h('div', [
            h(
              BottomSheet as Component,
              {
                isOpen: firstOpen.value,
                label: 'First',
                onOpenChange: (open: boolean) => {
                  firstOpen.value = open;
                },
              },
              {default: () => 'first'},
            ),
            h(
              BottomSheet as Component,
              {
                isOpen: secondOpen.value,
                label: 'Second',
                onOpenChange: (open: boolean) => {
                  secondOpen.value = open;
                },
              },
              {default: () => 'second'},
            ),
          ]);
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await flush();
    firstOpen.value = true;
    await flush();
    secondOpen.value = true;
    await flush();
    document.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}),
    );
    await flush();
    const first = dialogByLabel('First');
    expect(first.getAttribute('data-sheet-stack')).toBe('top');
    expect(first.hasAttribute('open')).toBe(true);
    wrapper.unmount();
  });
});

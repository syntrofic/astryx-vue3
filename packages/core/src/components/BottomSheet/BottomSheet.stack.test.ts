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
    expect(dialog.style.getPropertyValue('--_sheet-scrim-opacity')).toBe('');
    wrapper.unmount();
  });

  it('叠放：后打开的置顶，先打开的 covered + 后退类 + inert，scrim 只归顶层', async () => {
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
    // 单一 scrim：被覆盖的 backdrop 透明，顶层不透明。
    expect(first.style.getPropertyValue('--_sheet-scrim-opacity')).toBe('0');
    expect(second.style.getPropertyValue('--_sheet-scrim-opacity')).toBe('1');

    // 关闭顶层：下层重新成为 top，scrim 交接，让位类移除。
    secondOpen.value = false;
    await flush();
    const below = dialogByLabel('First');
    await flush();
    expect(below.getAttribute('data-sheet-stack')).toBe('top');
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

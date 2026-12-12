// Copyright (c) Meta Platforms, Inc. and affiliates.
// bottomSheetStack 的核心契约（Wave 9 batch B）：
// 叠放顺序 / 让位（recede + inert）/ 单一 scrim 交接 / 顶层 Escape 只关自身。

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {defineComponent, h, nextTick, ref, type Component} from 'vue';
import {mount} from '@vue/test-utils';
import BottomSheet from './BottomSheet.vue';
import {__resetBottomSheetStackForTest} from './bottomSheetStack';

function stubMatchMedia(matches: string[] = []): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string): MediaQueryList =>
      ({
        matches: matches.includes(query),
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


const nativeGetComputedStyle = window.getComputedStyle;

function useOneSecondSheetTransitions(): () => void {
  const original = nativeGetComputedStyle.bind(window);
  const spy = vi.spyOn(window, 'getComputedStyle').mockImplementation((element: Element, pseudo?: string | null) => {
    const base = original(element, pseudo);
    if (!(element instanceof HTMLElement) || !element.classList.contains('astryx-bottom-sheet') || pseudo != null) {
      return base;
    }
    return {
      ...base,
      transition: '',
      transitionProperty: 'transform, opacity',
      transitionDuration: '1s, 1s',
      transitionDelay: '0s, 0s',
      getPropertyValue: base.getPropertyValue.bind(base),
    } as CSSStyleDeclaration;
  });
  return () => spy.mockRestore();
}

function panelIn(dialog: HTMLDialogElement): HTMLElement {
  const panel = dialog.querySelector<HTMLElement>('.astryx-bottom-sheet');
  if (panel == null) throw new Error('panel missing');
  return panel;
}

function transitionEnd(panel: HTMLElement, propertyName: 'transform' | 'opacity'): void {
  panel.dispatchEvent(new TransitionEvent('transitionend', {propertyName, bubbles: false}));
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

beforeEach(() => stubMatchMedia());

afterEach(() => {
  document.body.innerHTML = '';
  __resetBottomSheetStackForTest();
});

describe('BottomSheet stack', () => {
  it.each([
    {coarse: true, theme: false, touch: false},
    {coarse: true, theme: true, touch: false},
    {coarse: false, theme: false, touch: true},
    {coarse: false, theme: true, touch: true},
  ])('waits for opacity on reduced-motion dismissal (coarse=$coarse theme=$theme touch=$touch)', async ({coarse, theme, touch}) => {
    stubMatchMedia([
      ...(coarse ? ['(pointer: coarse)'] : []),
      ...(theme ? [] : ['(prefers-reduced-motion: reduce)']),
    ]);
    const restoreStyle = useOneSecondSheetTransitions();
    const open = ref(true);
    const wrapper = mount(defineComponent(() => () => h(BottomSheet as Component, {
      label: 'Reduced', isOpen: open.value, onOpenChange: (next: boolean) => { open.value = next; },
    }, {default: () => 'content'})), {attachTo: document.body});
    try {
      await flush();
      const dialog = dialogByLabel('Reduced');
      if (theme) dialog.setAttribute('data-astryx-reduced-motion', '');
      const panel = panelIn(dialog);
      transitionEnd(panel, 'transform');
      await flush();
      if (touch) {
        Object.defineProperty(panel, 'offsetHeight', {configurable: true, value: 360});
        const handle = panel.querySelector('.astryx-bottom-sheet-handle')!;
        for (const [type, clientY] of [['pointerdown', 15], ['pointermove', 280], ['pointerup', 280]] as const) {
          handle.dispatchEvent(new PointerEvent(type, {
            pointerId: 1, pointerType: 'touch', isPrimary: true, clientY, bubbles: true,
          }));
        }
      } else {
        open.value = false;
      }
      await flush();
      expect(open.value).toBe(false);
      expect(panel.classList.contains('astryx-bottom-sheet--cross-fade')).toBe(true);
      if (touch) expect(panel.style.transform).toMatch(/^translateY\(\d/);
      expect(panel.style.transition).not.toBe('none');
      transitionEnd(panel, 'transform');
      await flush();
      expect(dialog.open).toBe(true);
      transitionEnd(panel, 'opacity');
      await flush();
      expect(dialog.open).toBe(false);
      expect(panel.style.transform).toBe('');
    } finally {
      restoreStyle();
      wrapper.unmount();
    }
  });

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
    const restoreStyle = useOneSecondSheetTransitions();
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
    restoreStyle();
  });


  it('同一提交的一对 close+open 且按压来自旧 sheet：识别为 replace，旧 host 先标记 replaced', async () => {
    const restoreStyle = useOneSecondSheetTransitions();
    const firstOpen = ref(true);
    const secondOpen = ref(false);
    const Host = defineComponent({
      setup() {
        return () => h('div', [
          h(BottomSheet as Component, {
            isOpen: firstOpen.value,
            label: 'Old',
            onOpenChange: (open: boolean) => { firstOpen.value = open; },
          }, {default: () => h('button', {class: 'old-press'}, 'replace')}),
          h(BottomSheet as Component, {
            isOpen: secondOpen.value,
            label: 'New',
            onOpenChange: (open: boolean) => { secondOpen.value = open; },
          }, {default: () => 'new'}),
        ]);
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await flush();
    const oldDialog = dialogByLabel('Old');
    const press = oldDialog.querySelector<HTMLElement>('.old-press');
    expect(press).not.toBeNull();
    press!.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}));

    firstOpen.value = false;
    secondOpen.value = true;
    await flush();

    expect(oldDialog.getAttribute('data-sheet-stack')).toBe('replaced');
    expect(oldDialog.hasAttribute('inert')).toBe(true);
    expect(dialogByLabel('New').hasAttribute('open')).toBe(true);

    transitionEnd(panelIn(dialogByLabel('New')), 'transform');
    await flush();
    transitionEnd(panelIn(oldDialog), 'transform');
    await flush();
    transitionEnd(panelIn(oldDialog), 'opacity');
    await flush();
    expect(panelIn(oldDialog).className).toContain('astryx-bottom-sheet--hidden');
    restoreStyle();
    wrapper.unmount();
  });

  it('同一提交关闭整个栈：closing group 只在最后一张退出后归还一次焦点', async () => {
    const restoreStyle = useOneSecondSheetTransitions();
    const firstOpen = ref(false);
    const secondOpen = ref(false);
    const Host = defineComponent({
      setup() {
        return () => h('div', [
          h('button', {class: 'opener'}, 'open'),
          h(BottomSheet as Component, {
            isOpen: firstOpen.value,
            label: 'Bottom',
            onOpenChange: (open: boolean) => { firstOpen.value = open; },
          }, {default: () => 'bottom'}),
          h(BottomSheet as Component, {
            isOpen: secondOpen.value,
            label: 'Top',
            onOpenChange: (open: boolean) => { secondOpen.value = open; },
          }, {default: () => 'top'}),
        ]);
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    const opener = document.body.querySelector<HTMLElement>('.opener')!;
    opener.focus();
    firstOpen.value = true;
    await flush();
    secondOpen.value = true;
    await flush();

    firstOpen.value = false;
    secondOpen.value = false;
    await flush();
    const bottom = dialogByLabel('Bottom');
    const top = dialogByLabel('Top');
    expect(bottom.getAttribute('data-sheet-stack')).toBe('exiting');
    expect(top.getAttribute('data-sheet-stack')).toBe('exiting');

    transitionEnd(panelIn(top), 'transform');
    await flush();
    expect(document.activeElement).not.toBe(opener);
    transitionEnd(panelIn(bottom), 'transform');
    await flush();
    expect(document.activeElement).toBe(opener);
    restoreStyle();
    wrapper.unmount();
  });
});

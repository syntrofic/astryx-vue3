// Copyright (c) Meta Platforms, Inc. and affiliates.
// BottomSheet 测试：SSR 结构 + snapOffsets + 打开/关闭/Escape/scrim + 拖拽吸附。

import {afterEach, describe, expect, it} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, ref, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import BottomSheet from './BottomSheet.vue';
import BottomSheetPanel from './BottomSheetPanel.vue';
import BottomSheetSwitcher from './BottomSheetSwitcher.vue';
import {__resetKeyboardHeightForTest} from '../../composables/keyboardHeight';
import {__resetKeyboardLayoutGuidesForTest} from '../../composables/keyboardLayoutGuide';
import {__resetLayoutViewportForTest} from '../../composables/layoutViewport';
import {
  installVisualViewportStub,
  type VisualViewportStub,
} from '../../composables/keyboardTestHarness';
import {
  computeDetentOffsets,
  isValidSnapPoint,
  nearestOffset,
  resolveSnapPoints,
} from './snapOffsets';

const BASE = {isOpen: true, label: 'Options'};

async function renderSSR(
  props: Record<string, unknown> = {},
  slot: string = 'Sheet content',
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(BottomSheet as Component, props, {
        default: () => h('div', {class: 'content'}, slot),
      }),
  });
  return renderToString(app);
}

function sheetDialog(): HTMLDialogElement | null {
  return document.body.querySelector<HTMLDialogElement>('dialog');
}

function sheetPanel(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>('.astryx-bottom-sheet');
}

async function flush(): Promise<void> {
  await nextTick();
  await nextTick();
  await nextTick();
}

function pointerEvent(type: string, clientY: number): Event {
  const event = new Event(type, {bubbles: true});
  Object.defineProperty(event, 'clientY', {value: clientY});
  Object.defineProperty(event, 'button', {value: 0});
  Object.defineProperty(event, 'pointerId', {value: 1});
  return event;
}

/**
 * tall sheet 的 jsdom 布局 mock：滚动区底边 = 布局视口底边 800；输入位于
 * 700-740。输入的 rect 跟随滚动区 scrollTop 与内容盒的骑乘 translate（真实
 * 浏览器里 getBoundingClientRect 同时反映滚动与 transform）。静态 mock 会让
 * 键盘 reveal 的第二次幂等扫描重复滚动同一段距离——官方实现依赖 rect 反映
 * 滚动后的位置（focusin / resize 都会再调度一次 reveal）。
 * 返回恢复函数。
 */
function stubScrollAwareSheetLayout(): () => void {
  const prototype = HTMLElement.prototype;
  const originalRect = prototype.getBoundingClientRect;
  prototype.getBoundingClientRect = function (this: HTMLElement): DOMRect {
    if (this.classList.contains('astryx-bottom-sheet__body')) {
      return {
        x: 0, y: 200, top: 200, bottom: 800, left: 0, right: 480,
        width: 480, height: 600, toJSON: () => ({}),
      } as DOMRect;
    }
    if (this.classList.contains('keyboard-test-input')) {
      const body = this.closest('.astryx-bottom-sheet__body');
      const scroll = body?.scrollTop ?? 0;
      const content = body?.firstElementChild as HTMLElement | null;
      const ride =
        Number.parseFloat((content?.style.translate ?? '').split(' ')[1] ?? '0') || 0;
      const top = 700 - scroll + ride;
      return {
        x: 0, y: top, top, bottom: top + 40, left: 0, right: 300,
        width: 300, height: 40, toJSON: () => ({}),
      } as DOMRect;
    }
    return originalRect.call(this);
  };
  return () => {
    prototype.getBoundingClientRect = originalRect;
  };
}

let keyboardStub: VisualViewportStub | null = null;
let restoreRect: (() => void) | null = null;

afterEach(() => {
  document.body.innerHTML = '';
  keyboardStub?.restore();
  keyboardStub = null;
  restoreRect?.();
  restoreRect = null;
  __resetKeyboardLayoutGuidesForTest();
  __resetKeyboardHeightForTest();
  __resetLayoutViewportForTest();
});

/** 轮询到软键盘的异步布局落地（Vue 渲染 + 键盘上报）。 */
async function waitForKeyboard(predicate: () => boolean, label: string): Promise<void> {
  const deadline = Date.now() + 2000;
  while (!predicate()) {
    if (Date.now() > deadline) {
      throw new Error(`waitFor timeout: ${label}`);
    }
    await new Promise(resolve => setTimeout(resolve, 10));
  }
}

describe('snapOffsets', () => {
  it('validates and resolves snap points', () => {
    expect(resolveSnapPoints([0.5, '320px', '50%'], 800)).toEqual([400, 320, 400]);
    expect(isValidSnapPoint(0.5)).toBe(true);
    expect(isValidSnapPoint(1)).toBe(true);
    expect(isValidSnapPoint(2)).toBe(false);
    expect(isValidSnapPoint('50%')).toBe(true);
    expect(isValidSnapPoint('50vh')).toBe(false);
    expect(isValidSnapPoint('0.5')).toBe(false);
  });

  it('computes ascending deduped detent offsets', () => {
    expect(computeDetentOffsets(800, [400, 320, 900])).toEqual([0, 400, 480]);
    expect(nearestOffset(390, [0, 400, 480])).toBe(400);
  });
});

describe('BottomSheet (SSR)', () => {
  it('renders the official panel DOM with height budget variables', async () => {
    const html = await renderSSR(BASE);
    expect(html).toContain('<dialog');
    expect(html).toContain('data-astryx-layer-root');
    expect(html).toContain('astryx-bottom-sheet');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('--_sheet-budget:62dvh');
    expect(html).toContain('--_sheet-reserve:48px');
    expect(html).toContain('astryx-bottom-sheet-handle');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Options"');
    expect(html).toContain('data-scroll-axis="both"');
    expect(html).toContain('data-scroll-block-end="true"');
    expect(html).toContain('data-scroll-content');
    expect(html).toContain('Sheet content');
    expect(html).not.toContain('aria-modal');
  });

  it('uses the hug / tall budgets', async () => {
    expect(await renderSSR({...BASE, height: 'hug'})).toContain('--_sheet-budget:92dvh');
    expect(await renderSSR({...BASE, height: 'tall'})).toContain('--_sheet-budget:92dvh');
    expect(await renderSSR({...BASE, height: 420})).toContain('--_sheet-budget:420px');
  });

  it('renders non-modal sheets as a manual popover', async () => {
    expect(await renderSSR({...BASE, hasScrim: false})).toContain('popover="manual"');
  });

  it('maps purpose=required to role=alertdialog for modal sheets', async () => {
    expect(await renderSSR({...BASE, purpose: 'required'})).toContain('role="alertdialog"');
  });

  it('renders the switcher flow wrapper with a contents class', async () => {
    const app = createSSRApp({
      render: () =>
        h(BottomSheetSwitcher as Component, {activeSheet: null}, {
          default: () => h('div', {class: 'step'}, 'Step'),
        }),
    });
    const html = await renderToString(app);
    expect(html).toContain('astryx-bottom-sheet-switcher__flow');
    expect(html).toContain('Step');
  });

  it('server-renders children-prop switcher sheets as hidden closed dialogs', async () => {
    // Census/factory projection of the official `{children}` prop. Even when
    // activeSheet is set on the server, hydration reads the flow as closed;
    // every step still contributes its dialog and text to SSR markup.
    const app = createSSRApp({
      render: () =>
        h(BottomSheetSwitcher as Component, {
          activeSheet: 'details',
          children: [
            h(BottomSheet as Component, {sheetId: 'details', label: 'Details'}, {
              default: () => h('p', 'Details text'),
            }),
            h(BottomSheet as Component, {sheetId: 'confirm', label: 'Confirm'}, {
              default: () => h('p', 'Confirm text'),
            }),
          ],
        }),
    });
    const html = await renderToString(app);
    expect(html).toContain('Details text');
    expect(html).toContain('Confirm text');

    const dialogs = [...html.matchAll(/<dialog\b([^>]*)>/g)].map(match => match[1]);
    expect(dialogs).toHaveLength(2);
    for (const attrs of dialogs) {
      expect(attrs).not.toContain(' open');
      expect(attrs).not.toContain('aria-modal');
      expect(attrs).not.toContain('aria-hidden');
      expect(attrs).not.toContain('inert');
    }

    const positioners = [...html.matchAll(/<div\b([^>]*astryx-bottom-sheet__positioner[^>]*)>/g)]
      .map(match => match[1]);
    expect(positioners).toHaveLength(2);
    for (const attrs of positioners) {
      expect(attrs).toContain('hidden');
      // A never-presented step is hidden by the closed dialog + hidden
      // positioner, exactly as upstream; it is not aria-hidden/inert unless
      // it is retained or blocked during a transition.
      expect(attrs).not.toContain('aria-hidden');
      expect(attrs).not.toContain('inert');
    }
  });
});

describe('BottomSheet (client)', () => {
  it('opens the native host after mount and sets modal ARIA', async () => {
    const wrapper = mount(BottomSheet, {
      attachTo: document.body,
      props: {...BASE},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    const dialog = sheetDialog();
    expect(dialog).not.toBeNull();
    expect(dialog?.hasAttribute('open')).toBe(true);
    expect(dialog?.getAttribute('aria-modal')).toBe('true');
    expect(dialog?.getAttribute('aria-label')).toBe('Options');
    wrapper.unmount();
  });

  it('focuses the panel when it opens', async () => {
    const wrapper = mount(BottomSheet, {
      attachTo: document.body,
      props: {...BASE},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    expect(document.activeElement).toBe(sheetPanel());
    wrapper.unmount();
  });

  it('closes on Escape for purpose=info', async () => {
    const wrapper = mount(BottomSheet, {
      attachTo: document.body,
      props: {...BASE},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    await flush();
    expect(wrapper.emitted('openChange')?.at(-1)).toEqual([false]);
    wrapper.unmount();
  });

  it('swallows Escape for purpose=required', async () => {
    const wrapper = mount(BottomSheet, {
      attachTo: document.body,
      props: {...BASE, purpose: 'required'},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    await flush();
    expect(wrapper.emitted('openChange')).toBeUndefined();
    wrapper.unmount();
  });

  it('closes on a scrim press only for purpose=info', async () => {
    const wrapper = mount(BottomSheet, {
      attachTo: document.body,
      props: {...BASE},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    sheetDialog()!.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await flush();
    expect(wrapper.emitted('openChange')?.at(-1)).toEqual([false]);
    wrapper.unmount();
  });

  it('does not close on a scrim press for purpose=form', async () => {
    const wrapper = mount(BottomSheet, {
      attachTo: document.body,
      props: {...BASE, purpose: 'form'},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    sheetDialog()!.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await flush();
    expect(wrapper.emitted('openChange')).toBeUndefined();
    wrapper.unmount();
  });

  it('locks page scroll while a modal sheet is presented', async () => {
    const wrapper = mount(BottomSheet, {
      attachTo: document.body,
      props: {...BASE},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    expect(
      document.documentElement.style.overflow || document.body.style.overflow,
    ).toBe('hidden');
    wrapper.unmount();
  });

  it('drags the handle: follows the pointer and settles on a detent', async () => {
    const wrapper = mount(BottomSheet, {
      attachTo: document.body,
      props: {...BASE, snapPoints: [0.5]},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    const panel = sheetPanel()!;
    const handle = panel.querySelector<HTMLElement>('.astryx-bottom-sheet-handle')!;
    handle.dispatchEvent(pointerEvent('pointerdown', 100));
    handle.dispatchEvent(pointerEvent('pointermove', 180));
    expect(panel.style.transform).toBe('translateY(80px)');
    handle.dispatchEvent(pointerEvent('pointerup', 180));
    // jsdom 中 offsetHeight 为 0：拖拽越过 dismiss line → 请求关闭；受控父级
    // 保持 isOpen（拒绝关闭）→ 回落到 offset 0（transform 清空）。
    // 官方 React 在同一任务内同步重渲染读出拒绝；Vue 的 prop 回写必经一次
    // microtask flush（平台差异，见 parity 文档），故先 await flush 再断言。
    await flush();
    expect(panel.style.transform).toBe('');
    wrapper.unmount();
  });

  it('requests dismissal when the drag passes the threshold', async () => {
    const wrapper = mount(BottomSheet, {
      attachTo: document.body,
      props: {...BASE},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    const panel = sheetPanel()!;
    const handle = panel.querySelector<HTMLElement>('.astryx-bottom-sheet-handle')!;
    handle.dispatchEvent(pointerEvent('pointerdown', 100));
    handle.dispatchEvent(pointerEvent('pointermove', 400));
    handle.dispatchEvent(pointerEvent('pointerup', 400));
    await flush();
    expect(wrapper.emitted('openChange')?.at(-1)).toEqual([false]);
    wrapper.unmount();
  });

  it('promotes a downward mouse pull on the body only after the drag slop', async () => {
    const wrapper = mount(BottomSheet, {
      attachTo: document.body,
      props: {...BASE},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    const panel = sheetPanel()!;
    const body = panel.querySelector<HTMLElement>('.astryx-bottom-sheet__body')!;
    body.dispatchEvent(pointerEvent('pointerdown', 100));
    body.dispatchEvent(pointerEvent('pointermove', 104));
    expect(panel.style.transform).toBe('');
    body.dispatchEvent(pointerEvent('pointermove', 180));
    expect(panel.style.transform).toBe('translateY(80px)');
    body.dispatchEvent(pointerEvent('pointermove', 400));
    body.dispatchEvent(pointerEvent('pointerup', 400));
    await flush();
    expect(wrapper.emitted('openChange')?.at(-1)).toEqual([false]);
    wrapper.unmount();
  });

  it('leaves an upward mouse move on the body to the scrolling content', async () => {
    const wrapper = mount(BottomSheet, {
      attachTo: document.body,
      props: {...BASE},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    const panel = sheetPanel()!;
    const body = panel.querySelector<HTMLElement>('.astryx-bottom-sheet__body')!;
    body.dispatchEvent(pointerEvent('pointerdown', 100));
    body.dispatchEvent(pointerEvent('pointermove', 90));
    body.dispatchEvent(pointerEvent('pointermove', 400));
    body.dispatchEvent(pointerEvent('pointerup', 400));
    await flush();
    expect(panel.style.transform).toBe('');
    expect(wrapper.emitted('openChange')).toBeUndefined();
    wrapper.unmount();
  });
});

describe('BottomSheetSwitcher (client)', () => {
  it('presents only the active step and switches on activeSheet change', async () => {
    const active = ref<string | null>('a');
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            BottomSheetSwitcher as Component,
            {
              activeSheet: active.value,
              onActiveSheetChange: (next: string | null) => {
                active.value = next;
              },
            },
            {
              default: () => [
                h(BottomSheet as Component, {sheetId: 'a', label: 'A'}, {default: () => h('div', 'A')}),
                h(BottomSheet as Component, {sheetId: 'b', label: 'B'}, {default: () => h('div', 'B')}),
              ],
            },
          );
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await flush();
    const dialogs = [...document.body.querySelectorAll<HTMLDialogElement>('dialog')];
    expect(dialogs).toHaveLength(2);
    expect(dialogs[0]?.hasAttribute('open')).toBe(true);
    expect(dialogs[1]?.hasAttribute('open')).toBe(false);

    active.value = 'b';
    await flush();
    expect(dialogs[0]?.hasAttribute('open')).toBe(false);
    expect(dialogs[1]?.hasAttribute('open')).toBe(true);
    wrapper.unmount();
  });

  it('reports null when the active step requests dismissal', async () => {
    const active = ref<string | null>('a');
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            BottomSheetSwitcher as Component,
            {
              activeSheet: active.value,
              onActiveSheetChange: (next: string | null) => {
                active.value = next;
              },
            },
            {
              default: () =>
                h(BottomSheet as Component, {sheetId: 'a', label: 'A'}, {default: () => h('div', 'A')}),
            },
          );
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await flush();
    document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    await flush();
    expect(active.value).toBeNull();
    wrapper.unmount();
  });
});


describe('BottomSheetPanel — software keyboard inset', () => {
  it('tall sheet 在键盘弹起时写 inset 变量并给内容盒加 keyboard-inset 类', async () => {
    keyboardStub = installVisualViewportStub({innerHeight: 800, height: 800});
    // jsdom 不做布局：滚动区底边 = 布局视口底边 800；内容输入位于 700-740。
    // 输入的 rect 必须跟随滚动与骑乘位移（真实浏览器行为）：静态 mock 会让
    // 第二次幂等 reveal 重复滚动（官方实现依赖 rect 反映滚动后的位置）。
    restoreRect = stubScrollAwareSheetLayout();

    const wrapper = mount(BottomSheetPanel, {
      attachTo: document.body,
      props: {
        state: {kind: 'open', entering: false},
        isEntrySettled: true,
        isDismissRequestedOpen: false,
        height: 'tall',
        label: 'Options',
      },
      slots: {default: () => h('input', {class: 'keyboard-test-input'})},
    });
    await flush();

    const input = document.body.querySelector<HTMLInputElement>('.keyboard-test-input');
    const body = document.body.querySelector<HTMLElement>('.astryx-bottom-sheet__body');
    const content = document.body.querySelector<HTMLElement>('.astryx-bottom-sheet__content');
    expect(input).not.toBeNull();
    expect(body?.classList.contains('astryx-bottom-sheet__body--tall')).toBe(true);
    expect(content?.classList.contains('astryx-bottom-sheet__content--tall')).toBe(true);

    input?.focus();
    keyboardStub.setHeight(500); // 键盘 300px
    keyboardStub.fire();

    // inset = body.bottom 800 - (键盘上沿 500 - 48) = 348。
    await waitForKeyboard(
      () => content?.classList.contains('astryx-bottom-sheet__content--keyboard-inset') === true,
      'keyboard inset class',
    );
    expect(content?.style.getPropertyValue('--astryx-bottom-sheet-keyboard-inset')).toBe('348px');
    // reveal 把聚焦输入滚动进键盘上方的安全带：700+40-(500-48)=288。
    expect(body?.scrollTop).toBe(288);

    // 键盘落下：inset 归零、类移除。
    keyboardStub.setHeight(800);
    keyboardStub.fire();
    await waitForKeyboard(
      () => content?.classList.contains('astryx-bottom-sheet__content--keyboard-inset') === false,
      'keyboard inset cleared',
    );
    wrapper.unmount();
  });
});

describe('BottomSheetPanel — keyboard ride（Gboard slide / UIKit 弹簧）', () => {
  let keyboardStub: VisualViewportStub | null = null;
  let restoreRect: (() => void) | null = null;
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    document.body.innerHTML = '';
    window.matchMedia = originalMatchMedia;
    keyboardStub?.restore();
    keyboardStub = null;
    restoreRect?.();
    restoreRect = null;
    __resetKeyboardLayoutGuidesForTest();
    __resetKeyboardHeightForTest();
    __resetLayoutViewportForTest();
  });

  function stubCoarsePointer(): void {
    window.matchMedia = ((query: string) => ({
      matches: query.includes('(pointer: coarse)'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  }

  async function waitFor(
    predicate: () => boolean,
    label: string,
    timeout = 2500,
  ): Promise<void> {
    const deadline = Date.now() + timeout;
    while (!predicate()) {
      if (Date.now() > deadline) {
        throw new Error(`waitFor timeout: ${label}`);
      }
      await new Promise(resolve => setTimeout(resolve, 10));
    }
  }

  function stubTallSheetLayout(): void {
    restoreRect = stubScrollAwareSheetLayout();
  }

  it('Chrome + 粗指针：内容骑 Gboard 的滑上曲线，slide 结束后落回 0', async () => {
    stubCoarsePointer();
    keyboardStub = installVisualViewportStub({
      innerHeight: 800,
      height: 800,
      virtualKeyboard: true,
    });
    stubTallSheetLayout();
    const wrapper = mount(BottomSheetPanel, {
      attachTo: document.body,
      props: {
        state: {kind: 'open', entering: false},
        isEntrySettled: true,
        isDismissRequestedOpen: false,
        height: 'tall',
        label: 'Options',
      },
      slots: {default: () => h('input', {class: 'keyboard-test-input'})},
    });
    await flush();
    const input = document.body.querySelector<HTMLInputElement>(
      '.keyboard-test-input',
    );
    const body = document.body.querySelector<HTMLElement>(
      '.astryx-bottom-sheet__body',
    );
    const content = document.body.querySelector<HTMLElement>(
      '.astryx-bottom-sheet__content',
    );
    input?.focus();
    keyboardStub.setHeight(500); // 键盘 300px
    keyboardStub.fire();

    // reveal 把 body 滚到 288；内容先画回旧位置（translate ≈ +288）再骑到 0。
    await waitFor(
      () => /-?\d+(\.\d+)?px/.test(content?.style.translate ?? ''),
      'content rides the slide',
    );
    expect(body?.scrollTop).toBeCloseTo(288, 8);
    // 在 slide 中途：呈现值在 (0, 288) 之间（不是瞬移）。
    const midway = Number.parseFloat(
      (content?.style.translate ?? '').split(' ')[1] ?? '0',
    );
    expect(midway).toBeGreaterThan(0);
    expect(midway).toBeLessThan(289);
    // slide（Gboard show 267ms）结束后 translate 清掉，inset 保留。
    await waitFor(
      () => (content?.style.translate ?? '') === '',
      'ride settles to 0',
    );
    expect(
      content?.classList.contains('astryx-bottom-sheet__content--keyboard-inset'),
    ).toBe(true);

    // 键盘落下：slide 期间保持 inset（内容骑下去），slide 结束后一次性提交。
    keyboardStub.setHeight(800);
    keyboardStub.fire();
    await waitFor(
      () =>
        content?.classList.contains(
          'astryx-bottom-sheet__content--keyboard-inset',
        ) === false,
      'inset cleared after hide slide',
    );
    expect(content?.style.translate ?? '').toBe('');
    wrapper.unmount();
  });

  it('没有 guide 的触摸浏览器（iOS）：隐藏时内容骑 UIKit 键盘 spring', async () => {
    stubCoarsePointer();
    // 没有 VirtualKeyboard API：guide 为 null，走 KEYBOARD_SPRING 路径。
    keyboardStub = installVisualViewportStub({innerHeight: 800, height: 800});
    stubTallSheetLayout();
    const wrapper = mount(BottomSheetPanel, {
      attachTo: document.body,
      props: {
        state: {kind: 'open', entering: false},
        isEntrySettled: true,
        isDismissRequestedOpen: false,
        height: 'tall',
        label: 'Options',
      },
      slots: {default: () => h('input', {class: 'keyboard-test-input'})},
    });
    await flush();
    const input = document.body.querySelector<HTMLInputElement>(
      '.keyboard-test-input',
    );
    const content = document.body.querySelector<HTMLElement>(
      '.astryx-bottom-sheet__content',
    );
    input?.focus();
    keyboardStub.setHeight(500);
    keyboardStub.fire();
    await waitFor(
      () =>
        content?.classList.contains(
          'astryx-bottom-sheet__content--keyboard-inset',
        ) === true,
      'inset applied',
    );

    keyboardStub.setHeight(800);
    keyboardStub.fire();
    // 内容朝静止位置骑（translate 为正），spring 落定后清掉。
    await waitFor(
      () => /-?\d+(\.\d+)?px/.test(content?.style.translate ?? ''),
      'content rides the UIKit spring',
    );
    await waitFor(
      () =>
        content?.classList.contains(
          'astryx-bottom-sheet__content--keyboard-inset',
        ) === false,
      'inset cleared after spring',
    );
    wrapper.unmount();
  });
});

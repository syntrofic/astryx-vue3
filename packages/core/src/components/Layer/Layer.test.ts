// Copyright (c) Meta Platforms, Inc. and affiliates.
// Layer 测试：SSR 冒烟 + context/fixed 变体 + Teleport/锚点名 + 关闭栈。

import {afterEach, describe, expect, it} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, ref, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import Layer from './Layer.vue';
import LayerProvider from './LayerProvider.vue';
import {useLayerDismissal} from './useLayerDismissal';
import {__resetKeyboardHeightForTest} from '../../composables/keyboardHeight';
import {__resetKeyboardLayoutGuidesForTest} from '../../composables/keyboardLayoutGuide';
import {__resetLayoutViewportForTest} from '../../composables/layoutViewport';
import {
  installVisualViewportStub,
  type VisualViewportStub,
} from '../../composables/keyboardTestHarness';

async function renderSSR(
  props: Record<string, unknown> = {},
  slot = 'Layer content',
): Promise<string> {
  const app = createSSRApp({
    render: () => h(Layer as Component, props, {default: () => slot}),
  });
  return renderToString(app);
}

interface HostHandle {
  state: {value: boolean};
  trigger: {value: HTMLElement | null};
  wrapper: ReturnType<typeof mount>;
}

function mountHost(initialOpen = false, extraProps: Record<string, unknown> = {}): HostHandle {
  const state = ref(initialOpen);
  const trigger = ref<HTMLElement | null>(null);
  const Host = defineComponent({
    setup() {
      return () =>
        h('div', [
          h('button', {ref: trigger, type: 'button'}, 'Trigger'),
          h(
            Layer as Component,
            {
              open: state.value,
              anchor: trigger.value,
              role: 'tooltip',
              'onUpdate:open': (next: boolean) => {
                state.value = next;
              },
              ...extraProps,
            },
            {default: () => h('span', {class: 'layer-content'}, 'Tip text')},
          ),
        ]);
    },
  });
  const wrapper = mount(Host, {attachTo: document.body});
  return {state, trigger, wrapper};
}

function layerEl(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>('[data-astryx-layer-root]');
}

let keyboardStub: VisualViewportStub | null = null;
let restoreRect: (() => void) | null = null;

afterEach(() => {
  document.body.innerHTML = '';
  keyboardStub?.restore();
  keyboardStub = null;
  restoreRect?.();
  restoreRect = null;
  // 先清 guide 订阅，再清键盘模块的 store（否则早前测试泄漏的订阅会保留旧 store）。
  __resetKeyboardLayoutGuidesForTest();
  __resetKeyboardHeightForTest();
  __resetLayoutViewportForTest();
});

async function flushKeyboard(): Promise<void> {
  for (let index = 0; index < 6; index++) {
    await nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
  }
}

/** 轮询到条件成立（软键盘 cap 经过微任务 + 可能的通知计时器，异步落地）。 */
async function waitFor(predicate: () => boolean, label: string): Promise<void> {
  const deadline = Date.now() + 2000;
  while (!predicate()) {
    if (Date.now() > deadline) {
      throw new Error(`waitFor timeout: ${label}`);
    }
    await new Promise(resolve => setTimeout(resolve, 10));
  }
}

describe('Layer (SSR)', () => {
  it('hydrates a closed context layer without replacing its template marker', async () => {
    const host = document.createElement('div');
    host.innerHTML = await renderSSR();
    const marker = host.querySelector('template');
    expect(marker).not.toBeNull();
    const app = createSSRApp({render: () => h(Layer, {}, {default: () => 'Layer content'})});
    app.mount(host);
    try {
      expect(host.querySelector('template')).toBe(marker);
    } finally {
      app.unmount();
    }
  });

  it('renders only the inert <template> marker for a closed context layer', async () => {
    const html = await renderSSR();
    expect(html).toMatch(/<template/);
    expect(html).not.toContain('data-astryx-layer-root');
    expect(html).not.toContain('Tip');
  });

  it('renders the fixed layer container on the server', async () => {
    const html = await renderSSR({mode: 'fixed', x: 16, y: 32, open: true});
    expect(html).toContain('data-astryx-layer-root');
    expect(html).toContain('popover="manual"');
    expect(html).toContain('astryx-layer__mode-fixed');
    expect(html).toContain('top:32px');
    expect(html).toContain('left:16px');
  });

  it('renders a closed fixed layer container and its content on the server', async () => {
    const html = await renderSSR({mode: 'fixed', x: 16, y: 32, open: false}, 'Static fixed card');
    expect(html).toContain('data-astryx-layer-root');
    expect(html).toContain('astryx-layer__mode-fixed');
    expect(html).toContain('Static fixed card');
    expect(html).not.toMatch(/display\s*:\s*none/);
  });
});

describe('Layer (client)', () => {
  it('teleports the layer, marks it as a layer root, and anchors the trigger', async () => {
    const host = mountHost();
    host.state.value = true;
    await nextTick();
    await nextTick();

    const el = layerEl();
    expect(el).not.toBeNull();
    expect(el?.getAttribute('popover')).toBe('manual');
    expect(el?.getAttribute('role')).toBe('tooltip');
    expect(el?.classList.contains('astryx-layer__root')).toBe(true);
    // 无 Popover API 时回退 display:block
    expect(el?.style.display).toBe('block');
    // 触发元素获得 anchor-name
    const anchorName = (host.trigger.value as HTMLElement & {style: CSSStyleDeclaration})
      .style as unknown as Record<string, string>;
    expect(anchorName.anchorName).toContain('--astryx-layer-');

    host.state.value = false;
    await nextTick();
    await nextTick();
    expect(layerEl()).toBeNull();
  });

  it('keeps the no-popover fallback visible when a keeps-mounted layer opens', async () => {
    const host = mountHost(false, {keepsMounted: true});
    await nextTick();
    await nextTick();
    const el = layerEl();
    expect(el).not.toBeNull();
    expect(el?.style.display).toBe('none');

    host.state.value = true;
    await nextTick();
    await nextTick();
    expect(layerEl()).toBe(el);
    expect(el?.style.display).toBe('block');

    host.state.value = false;
    await nextTick();
    await nextTick();
    expect(layerEl()).toBe(el);
    expect(el?.style.display).toBe('none');

    host.state.value = true;
    await nextTick();
    await nextTick();
    expect(layerEl()).toBe(el);
    expect(el?.style.display).toBe('block');
  });

  it('keeps a fixed keeps-mounted layer resident while the no-popover fallback hides it', async () => {
    const host = mountHost(false, {mode: 'fixed', x: 16, y: 32, keepsMounted: true});
    await nextTick();
    await nextTick();
    const el = layerEl();
    expect(el).not.toBeNull();
    expect(el?.classList.contains('astryx-layer__mode-fixed')).toBe(true);
    expect(el?.textContent).toContain('Tip text');
    expect(el?.style.display).toBe('none');

    host.state.value = true;
    await nextTick();
    await nextTick();
    expect(layerEl()).toBe(el);
    expect(el?.style.display).toBe('block');

    host.state.value = false;
    await nextTick();
    await nextTick();
    expect(layerEl()).toBe(el);
    expect(el?.style.display).toBe('none');
  });

  it('closes on Escape through the shared dismissal stack and emits update:open', async () => {
    const host = mountHost();
    host.state.value = true;
    await nextTick();
    await nextTick();
    expect(layerEl()).not.toBeNull();

    document.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}),
    );
    await nextTick();
    expect(host.state.value).toBe(false);
  });

  it('closes on an outside press but not on a press inside the layer', async () => {
    const host = mountHost();
    host.state.value = true;
    await nextTick();
    await nextTick();

    layerEl()?.dispatchEvent(
      new MouseEvent('pointerdown', {bubbles: true}) as unknown as PointerEvent,
    );
    await nextTick();
    expect(host.state.value).toBe(true);

    // 官方 outside-press 语义：按下与抬起都在外部才关闭（native light dismiss）。
    document.body.dispatchEvent(
      new MouseEvent('pointerdown', {bubbles: true}) as unknown as PointerEvent,
    );
    await nextTick();
    expect(host.state.value).toBe(true);
    document.body.dispatchEvent(
      new MouseEvent('pointerup', {bubbles: true}) as unknown as PointerEvent,
    );
    await nextTick();
    expect(host.state.value).toBe(false);
  });

  it('does not let one Escape close two nested layers', async () => {
    const first = ref(true);
    const second = ref(true);
    const Host = defineComponent({
      setup() {
        return () =>
          h('div', [
            h(
              Layer as Component,
              {
                open: first.value,
                role: 'dialog',
                'onUpdate:open': (next: boolean) => {
                  first.value = next;
                },
              },
              {default: () => h('span', 'First')},
            ),
            h(
              Layer as Component,
              {
                open: second.value,
                role: 'dialog',
                'onUpdate:open': (next: boolean) => {
                  second.value = next;
                },
              },
              {default: () => h('span', 'Second')},
            ),
          ]);
      },
    });
    mount(Host, {attachTo: document.body});
    await nextTick();
    await nextTick();

    document.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}),
    );
    await nextTick();
    // 只有栈顶（后注册的第二层）被关闭。
    expect(second.value).toBe(false);
    expect(first.value).toBe(true);
  });

  it('applies the LayerProvider inset as inline custom properties', async () => {
    const trigger = ref<HTMLElement | null>(null);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            LayerProvider as Component,
            {inset: {blockEnd: 12, inlineStart: 'var(--bar-w, 8px)'}},
            {
              default: () =>
                h('div', [
                  h('button', {ref: trigger}, 'Trigger'),
                  h(
                    Layer as Component,
                    {open: true, anchor: trigger.value, role: 'dialog'},
                    {default: () => h('span', 'Inset layer')},
                  ),
                ]),
            },
          );
      },
    });
    mount(Host, {attachTo: document.body});
    await nextTick();
    await nextTick();
    const el = layerEl();
    expect(el?.style.getPropertyValue('--astryx-layer-inset-block-end')).toBe('12px');
    expect(el?.style.getPropertyValue('--astryx-layer-inset-inline-start')).toBe(
      'var(--bar-w, 8px)',
    );
  });
});

describe('Layer (client) — software keyboard clearance', () => {
  it('键盘弹起时 cap 住 anchored 层：写 cap / overflow / inset / lift 变量', async () => {
    // 键盘在层打开前已经弹起（keyboard 300px）：层打开时在微任务内 cap。
    keyboardStub = installVisualViewportStub({innerHeight: 800, height: 500, virtualKeyboard: true});

    // jsdom 不做布局：让层元素在被 cap 后返回「bottom 收到键盘上沿之上」的盒子。
    const prototype = HTMLElement.prototype;
    const originalRect = prototype.getBoundingClientRect;
    prototype.getBoundingClientRect = function (this: HTMLElement): DOMRect {
      if (this.hasAttribute('data-astryx-layer-root')) {
        const capText = this.style.getPropertyValue('--_layer-keyboard-max-block-size');
        const cap = capText.endsWith('px') ? Number.parseFloat(capText) : null;
        const top = 100;
        const bottom = cap == null ? 700 : top + cap;
        return {
          x: 0,
          y: top,
          top,
          bottom,
          left: 0,
          right: 320,
          width: 320,
          height: bottom - top,
          toJSON: () => ({}),
        } as DOMRect;
      }
      return originalRect.call(this);
    };
    restoreRect = () => {
      prototype.getBoundingClientRect = originalRect;
    };

    const host = mountHost();
    host.state.value = true;
    await flushKeyboard();

    const el = layerEl();
    expect(el).not.toBeNull();
    // anchor 定位的层带官方属性；cap 从已提交元素上读它。
    expect(el?.getAttribute('data-layer-anchored')).toBe('');
    await waitFor(
      () => layerEl()?.style.getPropertyValue('--_layer-keyboard-max-block-size') === '390px',
      'layer capped',
    );
    // 视口 800、键盘 300、clearance 10、盒子 top 100 → cap = 800-300-10-100 = 390。
    expect(el?.style.getPropertyValue('--_layer-keyboard-max-block-size')).toBe('390px');
    expect(el?.style.getPropertyValue('--_layer-keyboard-overflow')).toBe('auto');
    expect(el?.style.getPropertyValue('--_layer-keyboard-inset-block-end')).toBe('310px');
    expect(el?.style.getPropertyValue('--_astryx-layer-lift')).toBe('0px');

    // 键盘落下：cap 解除，但 inset 保留最大值（官方：层关闭前保留）。
    keyboardStub.setHeight(800);
    keyboardStub.fire();
    await waitFor(
      () => layerEl()?.style.getPropertyValue('--_layer-keyboard-max-block-size') === '100vh',
      'layer uncapped',
    );
    expect(el?.style.getPropertyValue('--_layer-keyboard-max-block-size')).toBe('100vh');
    expect(el?.style.getPropertyValue('--_layer-keyboard-overflow')).toBe('visible');
    expect(el?.style.getPropertyValue('--_layer-keyboard-inset-block-end')).toBe('310px');

    host.state.value = false;
    await nextTick();
    await nextTick();
  });

  it('fixed 模式层不带 data-layer-anchored，也不被 cap', async () => {
    keyboardStub = installVisualViewportStub({innerHeight: 800, height: 500});
    const html = await renderSSR({mode: 'fixed', x: 16, y: 32, open: true});
    expect(html).toContain('--_layer-keyboard-max-block-size:100vh');
    expect(html).not.toContain('data-layer-anchored');
  });
});

describe('useLayerDismissal', () => {
  it('routes Escape to the top-most registered layer only', async () => {
    const calls: string[] = [];
    const Host = defineComponent({
      setup() {
        useLayerDismissal({
          isActive: () => true,
          onDismiss: () => calls.push('first'),
        });
        useLayerDismissal({
          isActive: () => true,
          onDismiss: () => calls.push('second'),
        });
        return () => h('div');
      },
    });
    mount(Host, {attachTo: document.body});
    document.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}),
    );
    expect(calls).toEqual(['second']);
  });
});

// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Toast.test.ts
 * @output Toast 的 SSR 结构/主题反射、自动消失计时（含 hover/focus/window 暂停）、
 *   renderContent、ToastViewport 队列/去重/role=region、F6、焦点交接、
 *   useToast 兜底视口与 app 级插件
 * @position 契约 §7；重点锁定「命令式 API + 视口宿主 + 计时暂停 + live region」契约。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Toast/Toast.test.ts`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createApp, createSSRApp, defineComponent, h, nextTick, ref} from 'vue';
import type {App} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import Toast from './Toast.vue';
import ToastViewport from './ToastViewport.vue';
import {useToast} from './useToast';
import {createToastPlugin} from './useToast';
import {__resetLiveRegionsForTest} from '../../composables';
import {__resetToastHostForTest} from './useToast';
import type {ToastType} from './Toast.types';

const TOAST_SURFACE_VUE_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/Toast/ToastSurface.vue'),
  'utf8',
);
const STACK_VUE_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/Toast/ToastStack.vue'),
  'utf8',
);

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(
  props: Record<string, unknown>,
  slots?: Record<string, () => unknown>,
  component: typeof Toast | typeof ToastViewport = Toast,
): Promise<string> {
  const app = createSSRApp({
    render: () => h(component as never, props as never, slots as never),
  });
  return stripComments(await renderToString(app));
}

const mounted: {unmount: () => void}[] = [];

function track<T extends {unmount: () => void}>(wrapper: T): T {
  mounted.push(wrapper);
  return wrapper;
}

beforeEach(() => {
  vi.spyOn(document, 'hasFocus').mockReturnValue(true);
});

afterEach(() => {
  for (const wrapper of mounted.splice(0)) {
    try {
      wrapper.unmount();
    } catch {
      /* already unmounted */
    }
  }
  __resetToastHostForTest();
  __resetLiveRegionsForTest();
  document.body.innerHTML = '';
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Toast — SSR 结构与主题反射', () => {
  it('info：根 .astryx-toast[data-type=info] + MediaTheme 表面 + 关闭按钮', async () => {
    const html = await renderSsr({
      type: 'info',
      body: 'Changes saved',
      isAutoHide: true,
      autoHideDuration: 5000,
    });
    expect(html).toContain('class="astryx-toast');
    expect(html).toContain('data-type="info"');
    expect(html).toContain('data-astryx-media="dark"');
    expect(html).toContain('>Changes saved</div>');
    expect(html).toContain('astryx-button');
    expect(html).toContain('astryx-toast-close');
    expect(html).toContain('aria-label="Dismiss notification"');
    // 卡片本身不是 live region（播报由视口的共享通道负责）。
    expect(html).not.toMatch(/class="astryx-toast[^"]*"[^>]*role="(status|alert)"/);
  });

  it.each<ToastType>(['info', 'error'])(
    'type="%s" → data-type 反射（error 拥有独立主题 target）',
    async type => {
      const html = await renderSsr({
        type,
        body: 'M',
        isAutoHide: false,
        autoHideDuration: 5000,
      });
      expect(html).toContain(`data-type="${type}"`);
    },
  );

  it('error 与 info 的 MediaTheme 表面一致（默认主题下均为 dark）', async () => {
    for (const type of ['info', 'error'] as const) {
      const html = await renderSsr({
        type,
        body: 'M',
        isAutoHide: type === 'info',
        autoHideDuration: 5000,
      });
      expect(html).toContain('data-astryx-media="dark"');
    }
  });

  it('endContent 文本渲染在关闭按钮之前', async () => {
    const html = await renderSsr({
      type: 'info',
      body: 'Message sent',
      endContent: 'Undo',
      isAutoHide: true,
      autoHideDuration: 5000,
    });
    const undoAt = html.indexOf('>Undo<');
    const closeAt = html.indexOf('astryx-toast-close');
    expect(undoAt).toBeGreaterThan(-1);
    expect(closeAt).toBeGreaterThan(undoAt);
  });

  it('数字 body 渲染为文本节点', async () => {
    const html = await renderSsr({
      type: 'info',
      body: 42,
      isAutoHide: true,
      autoHideDuration: 5000,
    });
    expect(html).toContain('>42</div>');
  });

  it('样式契约：@layer astryx-base / 官方令牌 / 稳定类名', () => {
    expect(TOAST_SURFACE_VUE_SOURCE).toContain('@layer astryx-base');
    expect(TOAST_SURFACE_VUE_SOURCE).toContain("themeProps('toast'");
    expect(TOAST_SURFACE_VUE_SOURCE).toContain('var(--color-background-inverted)');
    expect(TOAST_SURFACE_VUE_SOURCE).toContain('var(--color-background-error-inverted)');
    expect(TOAST_SURFACE_VUE_SOURCE).not.toMatch(/<style\s+scoped/);
    expect(STACK_VUE_SOURCE).toContain('@layer astryx-base');
    expect(STACK_VUE_SOURCE).toContain('var(--astryx-layer-inset-inline-start, 0px)');
  });
});

describe('Toast — 自动消失计时与暂停', () => {
  function mountToast(props: Record<string, unknown>, slots?: Record<string, () => unknown>) {
    return track(
      mount(Toast, {
        props: props as never,
        slots: slots as never,
        attachTo: document.body,
      }),
    );
  }

  it('默认 5000ms 后以 auto 原因 dismiss', async () => {
    vi.useFakeTimers();
    const wrapper = mountToast({
      type: 'info',
      body: 'Saved',
      isAutoHide: true,
      autoHideDuration: 5000,
    });
    await nextTick();
    vi.advanceTimersByTime(4999);
    expect(wrapper.emitted('dismiss')).toBeUndefined();
    vi.advanceTimersByTime(1);
    expect(wrapper.emitted('dismiss')?.[0]).toEqual(['auto']);
  });

  it('isAutoHide=false 永不自动消失', async () => {
    vi.useFakeTimers();
    const wrapper = mountToast({
      type: 'error',
      body: 'Failed',
      isAutoHide: false,
      autoHideDuration: 1000,
    });
    await nextTick();
    vi.advanceTimersByTime(60_000);
    expect(wrapper.emitted('dismiss')).toBeUndefined();
  });

  it('hover 暂停、移出后按剩余时间恢复', async () => {
    vi.useFakeTimers();
    const wrapper = mountToast({
      type: 'info',
      body: 'Saved',
      isAutoHide: true,
      autoHideDuration: 5000,
    });
    await nextTick();
    await wrapper.trigger('mouseenter');
    vi.advanceTimersByTime(10_000);
    expect(wrapper.emitted('dismiss')).toBeUndefined();
    await wrapper.trigger('mouseleave');
    // 暂停发生在计时开始后极短时间内，剩余时间仍约 5000ms（下限保护 1000ms）。
    vi.advanceTimersByTime(5000);
    expect(wrapper.emitted('dismiss')?.[0]).toEqual(['auto']);
  });

  it('焦点进入卡片暂停、焦点移出恢复', async () => {
    vi.useFakeTimers();
    const wrapper = mountToast({
      type: 'info',
      body: 'Saved',
      isAutoHide: true,
      autoHideDuration: 5000,
    });
    await nextTick();
    await wrapper.trigger('focusin');
    vi.advanceTimersByTime(10_000);
    expect(wrapper.emitted('dismiss')).toBeUndefined();
    await wrapper.trigger('focusout', {relatedTarget: null});
    vi.advanceTimersByTime(5000);
    expect(wrapper.emitted('dismiss')?.[0]).toEqual(['auto']);
  });

  it('窗口失焦暂停、重新聚焦恢复', async () => {
    vi.useFakeTimers();
    const wrapper = mountToast({
      type: 'info',
      body: 'Saved',
      isAutoHide: true,
      autoHideDuration: 5000,
    });
    await nextTick();
    window.dispatchEvent(new Event('blur'));
    vi.advanceTimersByTime(10_000);
    expect(wrapper.emitted('dismiss')).toBeUndefined();
    window.dispatchEvent(new Event('focus'));
    vi.advanceTimersByTime(5000);
    expect(wrapper.emitted('dismiss')?.[0]).toEqual(['auto']);
  });

  it('isAutoHide 由 true 变 false 时取消已排队的计时器', async () => {
    vi.useFakeTimers();
    const wrapper = mountToast({
      type: 'info',
      body: 'Saved',
      isAutoHide: true,
      autoHideDuration: 5000,
    });
    await nextTick();
    await wrapper.setProps({isAutoHide: false});
    vi.advanceTimersByTime(60_000);
    expect(wrapper.emitted('dismiss')).toBeUndefined();
  });

  it('点击关闭按钮 → manual dismiss', async () => {
    vi.useFakeTimers();
    const wrapper = mountToast({
      type: 'info',
      body: 'Saved',
      isAutoHide: false,
      autoHideDuration: 5000,
    });
    await nextTick();
    await wrapper.find('.astryx-toast-close').trigger('click');
    expect(wrapper.emitted('dismiss')?.[0]).toEqual(['manual']);
  });
});

describe('Toast — renderContent 自定义布局', () => {
  it('替换卡片内容，dismiss 回调以 manual 原因触发', async () => {
    const wrapper = track(
      mount(Toast, {
        props: {
          type: 'info',
          body: 'Saved',
          isAutoHide: false,
          autoHideDuration: 5000,
          renderContent: (toast: {body: unknown; dismiss: () => void}) =>
            h('div', {class: 'custom-toast-content'}, [
              h('span', String(toast.body)),
              h(
                'button',
                {
                  class: 'custom-dismiss',
                  onClick: () => toast.dismiss(),
                },
                'Close',
              ),
            ]),
        } as never,
        attachTo: document.body,
      }),
    );
    await nextTick();
    expect(wrapper.find('.custom-toast-content').exists()).toBe(true);
    // 自定义布局取代默认内容：没有默认关闭按钮。
    expect(wrapper.find('.astryx-toast-close').exists()).toBe(false);
    await wrapper.find('.custom-dismiss').trigger('click');
    expect(wrapper.emitted('dismiss')?.[0]).toEqual(['manual']);
  });
});

describe('ToastViewport — 视口/队列/去重/无障碍', () => {
  const Host = defineComponent({
    name: 'ToastTestHost',
    setup() {
      const toast = useToast();
      const lastDismiss = ref<(() => void) | null>(null);
      return {toast, lastDismiss};
    },
    template: '<div class="host">host</div>',
  });

  function mountViewport(
    props: Record<string, unknown> = {},
  ): ReturnType<typeof mount> {
    const root = defineComponent({
      components: {ToastViewport, Host},
      setup() {
        return {props};
      },
      template:
        '<ToastViewport v-bind="props"><Host /></ToastViewport>',
    });
    return track(mount(root, {attachTo: document.body}));
  }

  it('SSR：children 先渲染，顶层视口不落 SSR DOM，无 toast 时无 region role', async () => {
    const html = await renderSsr(
      {position: 'bottomEnd'},
      {default: () => 'App content'},
      ToastViewport,
    );
    expect(html).toContain('App content');
    expect(html).not.toContain('role="region"');
    expect(html).not.toContain('aria-label="Notifications"');
  });

  it('showToast → 视口 region + role/aria-label/tabindex + 卡片出现', async () => {
    const wrapper = mountViewport();
    await nextTick();
    const host = wrapper.findComponent(Host);
    const toast = (host.vm as unknown as {toast: ReturnType<typeof useToast>})
      .toast;
    toast({body: 'Hello there'});
    await nextTick();
    await nextTick();
    const viewport = wrapper.find('.astryx-toast__viewport');
    expect(viewport.exists()).toBe(true);
    expect(viewport.attributes('role')).toBe('region');
    expect(viewport.attributes('aria-label')).toBe('Notifications');
    expect(viewport.attributes('tabindex')).toBe('-1');
    expect(wrapper.text()).toContain('Hello there');
  });

  it('共享 live region：info → role=status/polite，error → role=alert/assertive', async () => {
    const wrapper = mountViewport();
    await nextTick();
    const toast = (
      wrapper.findComponent(Host).vm as unknown as {
        toast: ReturnType<typeof useToast>;
      }
    ).toast;
    toast({body: 'Saved'});
    toast({body: 'Failed', type: 'error'});
    await new Promise(resolve => setTimeout(resolve, 40));
    const polite = document.querySelector(
      '[data-astryx-live-region][role="status"]',
    );
    const assertive = document.querySelector(
      '[data-astryx-live-region][role="alert"]',
    );
    expect(polite?.getAttribute('aria-live')).toBe('polite');
    expect(assertive?.getAttribute('aria-live')).toBe('assertive');
  });

  it('uniqueID overwrite：同一 uniqueID 只保留一条并原地更新', async () => {
    const wrapper = mountViewport();
    await nextTick();
    const toast = (
      wrapper.findComponent(Host).vm as unknown as {
        toast: ReturnType<typeof useToast>;
      }
    ).toast;
    toast({body: 'First', uniqueID: 'dedupe'});
    toast({body: 'Second', uniqueID: 'dedupe'});
    await nextTick();
    await nextTick();
    expect(wrapper.findAll('.astryx-toast')).toHaveLength(1);
    expect(wrapper.text()).toContain('Second');
    expect(wrapper.text()).not.toContain('First');
  });

  it('collisionBehavior=ignore：保留先到的一条', async () => {
    const wrapper = mountViewport();
    await nextTick();
    const toast = (
      wrapper.findComponent(Host).vm as unknown as {
        toast: ReturnType<typeof useToast>;
      }
    ).toast;
    toast({
      body: 'First',
      uniqueID: 'ignore-me',
      collisionBehavior: 'ignore',
    });
    toast({
      body: 'Second',
      uniqueID: 'ignore-me',
      collisionBehavior: 'ignore',
    });
    await nextTick();
    await nextTick();
    expect(wrapper.findAll('.astryx-toast')).toHaveLength(1);
    expect(wrapper.text()).toContain('First');
    expect(wrapper.text()).not.toContain('Second');
  });

  it('返回的 dismiss 函数以 manual 原因移除 toast', async () => {
    const wrapper = mountViewport();
    await nextTick();
    const toast = (
      wrapper.findComponent(Host).vm as unknown as {
        toast: ReturnType<typeof useToast>;
      }
    ).toast;
    const dismiss = toast({body: 'Bye'});
    await nextTick();
    await nextTick();
    expect(wrapper.findAll('.astryx-toast')).toHaveLength(1);
    dismiss();
    await nextTick();
    await nextTick();
    // 退场动画期间行保留（官方语义），transitionend 后才离开列表。
    const row = wrapper.find('[data-toast-id]');
    expect(row.exists()).toBe(true);
    expect(row.classes()).toContain('astryx-toast__row--exiting');
    await row.trigger('transitionend', {propertyName: 'grid-template-rows'});
    await nextTick();
    await nextTick();
    expect(wrapper.findAll('.astryx-toast')).toHaveLength(0);
  });

  it('F6 把焦点移进最新 toast 的第一个控件', async () => {
    const wrapper = mountViewport();
    await nextTick();
    const toast = (
      wrapper.findComponent(Host).vm as unknown as {
        toast: ReturnType<typeof useToast>;
      }
    ).toast;
    toast({body: 'Focus me', isAutoHide: false});
    await nextTick();
    await nextTick();
    document.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'F6', bubbles: true}),
    );
    const active = document.activeElement;
    expect(active?.classList.contains('astryx-toast-close')).toBe(true);
  });

  it('关闭持有焦点的 toast 后，焦点交接给下一条可见 toast', async () => {
    const wrapper = mountViewport();
    await nextTick();
    const toast = (
      wrapper.findComponent(Host).vm as unknown as {
        toast: ReturnType<typeof useToast>;
      }
    ).toast;
    toast({body: 'First', isAutoHide: false});
    toast({body: 'Second', isAutoHide: false});
    await nextTick();
    await nextTick();
    const rows = wrapper.findAll('[data-toast-id]');
    expect(rows).toHaveLength(2);
    const firstRow = rows[0];
    const secondRow = rows[1];
    expect(firstRow).toBeDefined();
    expect(secondRow).toBeDefined();
    const firstClose = firstRow!.find('.astryx-toast-close');
    (firstClose.element as HTMLElement).focus();
    await firstClose.trigger('click');
    await nextTick();
    await nextTick();
    // 退场动画在 jsdom 里不会自然结束：手动派发行自己的 transitionend。
    await rows[0]!.trigger('transitionend', {propertyName: 'grid-template-rows'});
    await nextTick();
    await nextTick();
    const active = document.activeElement as HTMLElement | null;
    expect(active?.classList.contains('astryx-toast-close')).toBe(true);
    expect(secondRow!.element.contains(active)).toBe(true);
  });
});

describe('useToast — 无 provider 兜底视口 / app 级插件', () => {
  it('无 provider：首个 toast 在 body 上挂兜底视口', async () => {
    const app: App = createApp({
      setup() {
        const toast = useToast();
        toast({body: 'Fallback toast', isAutoHide: false});
        return () => h('div', 'app');
      },
    });
    const container = document.createElement('div');
    document.body.appendChild(container);
    app.mount(container);
    await nextTick();
    await nextTick();
    const fallback = document.querySelector('[data-astryx-toast-fallback]');
    expect(fallback).not.toBeNull();
    expect(fallback?.textContent).toContain('Fallback toast');
    app.unmount();
  });

  it('createToastPlugin：app 级 provide 后子组件可直接 useToast', async () => {
    const child = defineComponent({
      setup() {
        const toast = useToast();
        toast({body: 'Plugin toast', isAutoHide: false});
        return () => h('span', 'child');
      },
    });
    const app = createApp(child);
    app.use(createToastPlugin({position: 'topStart'}));
    const container = document.createElement('div');
    document.body.appendChild(container);
    app.mount(container);
    await nextTick();
    await nextTick();
    expect(document.body.textContent).toContain('Plugin toast');
    expect(
      document.querySelector(
        '[data-astryx-toast-fallback] .astryx-toast__viewport--top-start',
      ),
    ).not.toBeNull();
    app.unmount();
  });
});

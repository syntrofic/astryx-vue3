// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Toast/useToast.tsx

/**
 * @file useToast.ts
 * @input 最近的 toast 上下文（ToastViewport / createToastPlugin），否则挂兜底视口
 * @output `useToast()`（返回 show 函数本身）、`createToastPlugin()`、`ToastPlugin`、
 *   `__resetToastHostForTest`
 * @position Toast 的命令式入口。官方语义：`const showToast = useToast()`——
 *   返回的是 show 函数本身而不是对象；调用它显示 toast 并返回 dismiss 函数。
 *
 * 与官方一致的语义：
 * - 无 provider 也能工作：首个 toast 在 `document.body` 上挂兜底视口并给出
 *   开发期警告（官方 fallback React root）；在 `ToastViewport` /
 *   `LayerProvider`（Vue 版由插件模拟）内则用现有视口；
 * - SSR 中无 provider 时显示 toast 会抛官方同款错误（不允许服务端创建兜底视口）；
 * - id 全局自增（`astryx-toast-<n>`），dismiss 以 `manual` 原因移除。
 *
 * Vue 增补（官方只有 `useToast` hook）：
 * - `createToastPlugin(options?)`：`app.use(...)` 在 app 级 provide 上下文并挂
 *   全局视口，适合「根组件之外也要 toast」的应用；
 * - `ToastPlugin`：默认配置的插件实例。
 *
 * 兜底视口回放调用组件的响应式 Theme。
 */

import {createApp, h, hasInjectionContext, inject} from 'vue';
import type {App, Plugin} from 'vue';
import {warnOnce} from '../../composables';
import {ThemeContextKey} from '../../theme/useTheme';
import {TOAST_CONTEXT_KEY, createToastQueue, useToastContext} from './toastContext';
import type {ToastContextValue} from './Toast.types';
import type {
  ShowToastFn,
  ToastDismissFn,
  ToastOptions,
  ToastPosition,
  ToastViewportProps,
} from './Toast.types';
import {createToastStore, generateToastId, TOAST_VIEWPORT_DEFAULTS} from './toastStore';
import type {ToastStore} from './toastStore';
import ToastViewportHost from './ToastViewportHost.vue';

/** 兜底视口 / 插件的配置面（= ToastViewport 的 props，不含 isTopLayer 以外的内部项）。 */
export interface ToastHostOptions {
  position?: ToastPosition;
  maxVisible?: number;
  inset?: ToastViewportProps['inset'];
  layerInset?: ToastViewportProps['layerInset'];
  /** @default true */
  isTopLayer?: boolean;
}

interface FallbackHost {
  store: ToastStore;
  context: ToastContextValue;
  app: App;
  container: HTMLElement;
}

let fallbackHost: FallbackHost | null = null;

/**
 * 官方 `getFallbackContext`：每个页面一个兜底视口。Vue 版 app.mount 是同步的，
 * 挂载完成即返回可直接使用的上下文。
 */
function getFallbackHost(options: ToastHostOptions = {}): FallbackHost {
  if (fallbackHost != null) {
    return fallbackHost;
  }

  if (typeof document === 'undefined') {
    throw new Error(
      'useToast: Cannot create fallback viewport during SSR. ' +
        'Wrap your app with <ToastViewport> or install createToastPlugin().',
    );
  }

  warnOnce(
    'toast-fallback-viewport',
    'useToast',
    'No ToastViewport found. Using fallback viewport. ' +
      'Wrap your app with <ToastViewport> (or app.use(createToastPlugin())) for full control.',
  );

  const container = document.createElement('div');
  container.setAttribute('data-astryx-toast-fallback', '');
  document.body.appendChild(container);

  const maxVisible =
    options.maxVisible ?? TOAST_VIEWPORT_DEFAULTS.maxVisible;
  const store = createToastStore({getMaxVisible: () => maxVisible});
  const app = createApp({
    render: () =>
      h(ToastViewportHost, {
        store,
        position: options.position ?? TOAST_VIEWPORT_DEFAULTS.position,
        isTopLayer: options.isTopLayer ?? true,
        inset: options.inset,
        layerInset: options.layerInset,
      }),
  });
  app.mount(container);

  fallbackHost = {store, context: store.context, app, container};
  return fallbackHost;
}

/**
 * Hook to show toast notifications.
 *
 * Returns an imperative function that shows a toast and returns a dismiss
 * function. Works with or without a provider — falls back to a self-mounting
 * viewport.
 *
 * @example
 * ```
 * const toast = useToast();
 * try {
 *   await saveData();
 *   toast({body: 'Saved successfully'});
 * } catch {
 *   toast({body: 'Failed to save', type: 'error'});
 * }
 * ```
 */
export function useToast(): ShowToastFn {
  const canInject = hasInjectionContext();
  const contextFromProvider = canInject ? useToastContext() : null;
  const callerTheme = canInject && contextFromProvider == null
    ? inject(ThemeContextKey, null)
    : null;

  return (options: ToastOptions): ToastDismissFn => {
    const ctx = contextFromProvider ?? getFallbackHost().context;
    const id = generateToastId();
    ctx.addToast({
      id,
      options,
      createdAt: Date.now(),
      ...(callerTheme?.value != null ? {callerTheme} : {}),
    });
    return () => ctx.removeToast(id, 'manual');
  };
}

/**
 * 创建「app 级 toast」插件：安装时在 app 级 provide toast 上下文，并挂载一份
 * 全局视口（与 `useToast()` 的兜底视口是同一个单例）。
 *
 * Vue 增补（官方由 LayerProvider 的 toast outlet 承担）。
 */
export function createToastPlugin(options: ToastHostOptions = {}): Plugin {
  return {
    install(app: App) {
      if (typeof document === 'undefined') {
        // SSR：只提供可排队的上下文，不在服务端挂视口。
        app.provide(TOAST_CONTEXT_KEY, createToastQueue().context);
        return;
      }
      const host = getFallbackHost(options);
      app.provide(TOAST_CONTEXT_KEY, host.context);
    },
  };
}

/** 默认配置的 toast 插件。 */
export const ToastPlugin: Plugin = createToastPlugin();

/** 测试专用：卸载兜底视口并重置单例。 @internal */
export function __resetToastHostForTest(): void {
  if (fallbackHost == null) {
    return;
  }
  const host = fallbackHost;
  fallbackHost = null;
  try {
    host.app.unmount();
  } catch {
    /* already unmounted */
  }
  host.container.remove();
}

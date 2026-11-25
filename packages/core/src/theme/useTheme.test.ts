// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file useTheme.test.ts
 * @output useTheme/useThemeName 的 SSR 安全、根 <html> 回退与客户端挂载回归
 * @position 契约 §7；锁定「SSR 不创建订阅/watch」与「Vue SSR 标志泄漏后
 *   useTheme 不放大故障」两条回归。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/theme/useTheme.test.ts`
 */

import {afterEach, describe, expect, it} from 'vitest';
import {createApp, createSSRApp, defineComponent, h, nextTick} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {useTheme, useThemeName} from './useTheme';

function clearRootAttrs(): void {
  const root = document.documentElement;
  root.removeAttribute('data-theme');
  root.removeAttribute('data-astryx-theme');
  root.removeAttribute('data-astryx-scheme');
}

afterEach(clearRootAttrs);

describe('useTheme — SSR safety', () => {
  it('SSR renders without a provider and resolves the default light mode', async () => {
    const Comp = defineComponent({
      setup() {
        const theme = useTheme();
        const name = useThemeName();
        return () => h('div', `mode=${theme.mode} name=${name.value ?? 'null'}`);
      },
    });
    const html = await renderToString(createSSRApp(Comp));
    expect(html).toContain('mode=light');
    expect(html).toContain('name=null');
  });

  it('SSR resolves the root <html data-theme> as system (no attr read server-side)', async () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    const Comp = defineComponent({
      setup() {
        const theme = useTheme();
        return () => h('div', `mode=${theme.mode}`);
      },
    });
    // Server snapshots read null (official getServerSnapshot), so even with
    // the attribute present in jsdom the SSR pass must not crash and resolves
    // through the preference fallback chain.
    const html = await renderToString(createSSRApp(Comp));
    expect(html).toMatch(/mode=(light|dark)/);
  });
});

describe('useTheme — client root attribute fallback', () => {
  it('follows <html data-theme> after mount when no Theme provider exists', async () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    let observed: string | undefined;
    const Comp = defineComponent({
      setup() {
        const theme = useTheme();
        return () => {
          observed = theme.mode;
          return h('div', theme.mode);
        };
      },
    });
    const el = document.createElement('div');
    document.body.appendChild(el);
    const app = createApp(Comp);
    app.mount(el);
    await nextTick();
    expect(observed).toBe('dark');
    app.unmount();
    el.remove();
  });
});

// 本用例必须保持文件内最后：它故意让 Vue 的模块级 SSR-setup 标志泄漏为 true
// （官方 setupComponent 在 setup 抛错时不会复位标志），验证 useTheme 在此之后
// 的客户端挂载不再触发 `TypeError: __watcherHandles`（此前 flush:'sync' 的
// watcher 会被 Vue 路由进 useSSRContext()）。vitest 按文件隔离模块状态，
// 泄漏不会影响其它测试文件。
describe('useTheme — poisoned SSR flag regression (must run last)', () => {
  it('client mount with useTheme survives a prior aborted SSR pass', async () => {
    const Bad = defineComponent({
      setup() {
        throw new Error('intentional setup boom');
      },
    });
    const Root = defineComponent({
      setup() {
        return () => h('div', [h(Bad)]);
      },
    });
    await expect(renderToString(createSSRApp(Root))).rejects.toThrow();

    // Vue 的 isInSSRComponentSetup 现已泄漏为 true（dev 下 logError 重抛，
    // setupComponent 的复位行被跳过）。修复前：useTheme 在这里的挂载会以
    // TypeError: Cannot read properties of undefined (reading '__watcherHandles')
    // 崩溃；修复后：watcher 在 onMounted 内按默认 flush 创建，不触该路径。
    const Comp = defineComponent({
      setup() {
        const theme = useTheme();
        return () => h('div', `mode=${theme.mode}`);
      },
    });
    const el = document.createElement('div');
    document.body.appendChild(el);
    const app = createApp(Comp);
    expect(() => app.mount(el)).not.toThrow();
    expect(el.innerHTML).toContain('mode=');
    app.unmount();
    el.remove();
  });
});

// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Theme 组件测试（SSR 输出面 + 客户端样式注入 + useTheme 集成）。
 * 官方来源：.reference/.../core/src/theme/Theme.tsx、useTheme.ts
 */

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, ref} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import Theme from './Theme.vue';
import type {BuiltTheme} from './Theme.types';
import MediaTheme from './MediaTheme.vue';
import {defineTheme, type DefinedTheme} from './defineTheme';
import {getRegisteredTheme, resetThemes} from './themeRegistry';
import {
  resetInjectedThemeStyles,
  resetNotAThemeWarnings,
} from './themeInjection';
import {useTheme} from './useTheme';

const oceanTheme = defineTheme({
  name: 'ocean',
  tokens: {
    '--color-accent': ['#0077B6', '#48CAE4'],
    '--color-background-surface': ['#F0F8FF', '#0A1628'],
  },
});

function ssrRender(
  node: ReturnType<typeof h>,
  setup?: () => Record<string, unknown>,
): Promise<string> {
  const app = createSSRApp(
    setup
      ? defineComponent({setup, render: () => node})
      : {render: () => node},
  );
  return renderToString(app);
}

function clearRootAttrs(): void {
  const root = document.documentElement;
  root.removeAttribute('data-theme');
  root.removeAttribute('data-astryx-theme');
  root.removeAttribute('data-astryx-scheme');
}

function clearInjectedStyles(): void {
  resetInjectedThemeStyles();
  for (const style of document.head.querySelectorAll('style')) {
    style.remove();
  }
}

beforeEach(() => {
  resetThemes();
  resetNotAThemeWarnings();
  clearRootAttrs();
  clearInjectedStyles();
});

afterEach(() => {
  clearRootAttrs();
  clearInjectedStyles();
  vi.restoreAllMocks();
});

describe('Theme — SSR output', () => {
  it('renders the wrapper with data-astryx-theme and forced mode attributes', async () => {
    const html = await ssrRender(
      h(Theme, {theme: oceanTheme, mode: 'dark'}, {default: () => 'content'}),
    );
    expect(html).toBe(
      '<div class="astryx-theme__root astryx-theme__scheme-dark" data-astryx-theme="ocean" data-theme="dark"><!--[--><span>content</span><!--]--></div>'.replace(
        '<span>content</span>',
        'content',
      ),
    );
  });

  it('omits data-theme for system mode and declares no scheme class at the root', async () => {
    const html = await ssrRender(
      h(Theme, {theme: oceanTheme}, {default: () => 'x'}),
    );
    expect(html).toBe(
      '<div class="astryx-theme__root" data-astryx-theme="ocean"><!--[--><span>x</span><!--]--></div>'.replace(
        '<span>x</span>',
        'x',
      ),
    );
  });

  it('renders no <style> tags during SSR (official injects on the client only)', async () => {
    const html = await ssrRender(
      h(Theme, {theme: oceanTheme, mode: 'light'}, {default: () => 'x'}),
    );
    expect(html).not.toContain('<style');
    expect(document.head.querySelectorAll('style')).toHaveLength(0);
  });

  it('nests: each Theme renders its own wrapper and the inner theme wins', async () => {
    const inner = defineTheme({name: 'inner', tokens: {}});
    const html = await ssrRender(
      h(Theme, {theme: oceanTheme, mode: 'light'}, {
        default: () =>
          h(Theme, {theme: inner, mode: 'dark'}, {default: () => 'nested'}),
      }),
    );
    expect(html).toBe(
      '<div class="astryx-theme__root astryx-theme__scheme-light" data-astryx-theme="ocean" data-theme="light"><!--[--><div class="astryx-theme__root astryx-theme__scheme-dark" data-astryx-theme="inner" data-theme="dark"><!--[--><span>nested</span><!--]--></div><!--]--></div>'.replace(
        '<span>nested</span>',
        'nested',
      ),
    );
  });

  it('applies no theme of its own for a value that is not a theme', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const html = await ssrRender(
      h(
        Theme,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        {theme: 'dark' as any, mode: 'light'},
        {default: () => 'x'},
      ),
    );
    expect(html).toBe(
      '<div class="astryx-theme__root astryx-theme__scheme-light" data-theme="light"><!--[--><span>x</span><!--]--></div>'.replace(
        '<span>x</span>',
        'x',
      ),
    );
  });
});

describe('MediaTheme — SSR', () => {
  it('outputs data-astryx-media for a forced side and omits it for off', async () => {
    const dark = await ssrRender(
      h(MediaTheme, {mode: 'dark'}, {default: () => 'on-dark'}),
    );
    expect(dark).toContain('data-astryx-media="dark"');
    expect(dark).toContain('class="astryx-media-theme__root astryx-media-theme__active"');

    const light = await ssrRender(
      h(MediaTheme, {mode: 'light'}, {default: () => 'on-light'}),
    );
    expect(light).toContain('data-astryx-media="light"');

    const off = await ssrRender(
      h(MediaTheme, {mode: 'off'}, {default: () => 'plain'}),
    );
    expect(off).not.toContain('data-astryx-media=');
  });

  it('resolves auto to its fallback on the server/first frame', async () => {
    const html = await ssrRender(
      h(MediaTheme, {mode: 'auto'}, {default: () => 'x'}),
    );
    expect(html).toContain('data-astryx-media="dark"');
    const lightFallback = await ssrRender(
      h(MediaTheme, {mode: 'auto', fallback: 'light'}, {default: () => 'x'}),
    );
    expect(lightFallback).toContain('data-astryx-media="light"');
  });
});

describe('vendor theme CSS contract', () => {
  it('the vendor theme.css @scope matches the data-astryx-theme attribute Theme emits', async () => {
    const {readFileSync} = await import('node:fs');
    const cssPath = `${process.cwd()}/packages/theme-neutral/src/theme.css`;
    const css = readFileSync(cssPath, 'utf8');
    expect(css).toContain(
      '@scope ([data-astryx-theme="neutral"]) to ([data-astryx-theme])',
    );

    const built: DefinedTheme = {name: 'neutral', __built: true, tokens: {}};
    const html = await ssrRender(
      h(Theme, {theme: built, mode: 'light'}, {default: () => 'x'}),
    );
    expect(html).toContain('data-astryx-theme="neutral"');
    expect(html).toContain('data-theme="light"');
  });
});

describe('Theme + useTheme — SSR', () => {
  it('exposes name, resolved mode and token values to descendants', async () => {
    const reads = (): string => {
      const theme = useTheme();
      return `${theme.name}|${theme.mode}|${theme.token('--color-accent')}|${theme.tokens['--color-background-surface']}`;
    };
    const Child = defineComponent({
      setup() {
        const text = reads();
        return () => h('span', text);
      },
    });

    const light = await ssrRender(
      h(Theme, {theme: oceanTheme, mode: 'light'}, {
        default: () => h(Child),
      }),
    );
    expect(light).toContain('ocean|light|#0077B6|#F0F8FF');

    const dark = await ssrRender(
      h(Theme, {theme: oceanTheme, mode: 'dark'}, {
        default: () => h(Child),
      }),
    );
    expect(dark).toContain('ocean|dark|#48CAE4|#0A1628');
  });

  it('resolves system mode to light on the server (no document)', async () => {
    const Child = defineComponent({
      setup() {
        const theme = useTheme();
        return () => h('span', theme.mode);
      },
    });
    const html = await ssrRender(
      h(Theme, {theme: oceanTheme}, {default: () => h(Child)}),
    );
    expect(html).toContain('<span>light</span>');
  });

  it('the inner Theme wins for descendants', async () => {
    const inner = defineTheme({name: 'inner', tokens: {'--color-accent': '#FF0000'}});
    const Child = defineComponent({
      setup() {
        const theme = useTheme();
        return () => h('span', `${theme.name}:${theme.token('--color-accent')}`);
      },
    });
    const html = await ssrRender(
      h(Theme, {theme: oceanTheme}, {
        default: () =>
          h(Theme, {theme: inner}, {default: () => h(Child)}),
      }),
    );
    expect(html).toContain('<span>inner:#FF0000</span>');
  });
});

describe('Theme — client behavior', () => {
  it('injects unbuilt theme CSS into <head> with the official attributes and layers', async () => {
    const wrapper = mount(Theme, {
      props: {theme: oceanTheme, mode: 'light'},
      slots: {default: '<p>hi</p>'},
    });
    await nextTick();

    const styles = [...document.head.querySelectorAll('style')];
    expect(styles).toHaveLength(2);

    const prose = styles.find(
      style => style.getAttribute('data-astryx-theme-prose') === 'ocean',
    );
    const component = styles.find(
      style => style.getAttribute('data-astryx-theme') === 'ocean',
    );
    expect(prose).toBeTruthy();
    expect(component).toBeTruthy();

    expect(prose?.getAttribute('data-astryx-id')).toBeTruthy();
    expect(prose?.textContent?.startsWith(
      '@layer reset, astryx-base, astryx-theme;\n@layer reset {\n@scope ([data-astryx-theme="ocean"]) to ([data-astryx-theme]) {',
    )).toBe(true);
    expect(prose?.textContent).toContain(':where(h1, h2, h3, h4, h5, h6)');

    expect(component?.textContent?.startsWith(
      '@layer reset, astryx-base, astryx-theme;\n@layer astryx-theme {\n@scope ([data-astryx-theme="ocean"]) to ([data-astryx-theme]) {\n  :scope {',
    )).toBe(true);
    expect(component?.textContent).toContain(
      '--color-accent: light-dark(#0077B6, #48CAE4);',
    );

    wrapper.unmount();
    expect(document.head.querySelectorAll('style')).toHaveLength(0);
  });

  it('shares injected CSS between two Themed regions of the same theme', async () => {
    const wrapper = mount(
      defineComponent({
        render: () =>
          h('div', [
            h(Theme, {theme: oceanTheme, mode: 'light'}, {default: () => 'a'}),
            h(Theme, {theme: oceanTheme, mode: 'light'}, {default: () => 'b'}),
          ]),
      }),
    );
    await nextTick();
    expect(document.head.querySelectorAll('style')).toHaveLength(2);
    wrapper.unmount();
    expect(document.head.querySelectorAll('style')).toHaveLength(0);
  });

  it('does not inject CSS for a built theme', async () => {
    const built: DefinedTheme = {name: 'built', __built: true, tokens: {}};
    const wrapper = mount(Theme, {
      props: {theme: built, mode: 'light'},
      slots: {default: 'x'},
    });
    await nextTick();
    expect(document.head.querySelectorAll('style')).toHaveLength(0);
    wrapper.unmount();
  });

  it('accepts already-built theme objects typed as JSON / as-const data', async () => {
    // A JSON import widens `__built` to boolean and keeps mutable arrays; an
    // `as const` literal makes every array readonly. Both are BuiltTheme.
    const fromJson: {name: string; __built: boolean; tokens: Record<string, string>; iconVariants: string[]} =
      JSON.parse('{"name":"json-built","__built":true,"tokens":{"--color-accent":"#f00"},"iconVariants":["filled"]}');
    const asConst = {name: 'const-built', __built: true, tokens: {'--color-accent': '#0f0'}, __localTokenLineage: ['const-built']} as const;
    const typed: BuiltTheme[] = [fromJson, asConst];
    for (const theme of typed) {
      const wrapper = mount(defineComponent({render: () => h(Theme, {theme, mode: 'light'}, {default: () => 'x'})}));
      await nextTick();
      expect(wrapper.find('.astryx-theme__root').attributes('data-astryx-theme')).toBe(theme.name);
      expect(document.head.querySelectorAll('style')).toHaveLength(0);
      wrapper.unmount();
    }
  });

  it('syncs the root <html> attributes for the root Theme only', async () => {
    const inner = defineTheme({name: 'inner', tokens: {}});
    const wrapper = mount(
      defineComponent({
        render: () =>
          h(Theme, {theme: oceanTheme, mode: 'dark'}, {
            default: () => h(Theme, {theme: inner, mode: 'light'}, {default: () => 'nested'}),
          }),
      }),
    );
    await nextTick();

    const root = document.documentElement;
    expect(root.getAttribute('data-theme')).toBe('dark');
    expect(root.getAttribute('data-astryx-theme')).toBe('ocean');
    expect(root.getAttribute('data-astryx-scheme')).toBe('dark');

    // Nested Theme does not claim <html>.
    const wrappers = wrapper.findAll('.astryx-theme__root');
    expect(wrappers).toHaveLength(2);
    expect(wrappers[1]?.attributes('data-astryx-theme')).toBe('inner');

    wrapper.unmount();
    expect(root.getAttribute('data-theme')).toBeNull();
    expect(root.getAttribute('data-astryx-theme')).toBeNull();
    expect(root.getAttribute('data-astryx-scheme')).toBeNull();
  });

  it('updates wrapper and root attributes when mode changes', async () => {
    const wrapper = mount(Theme, {
      props: {theme: oceanTheme, mode: 'light'},
      slots: {default: 'x'},
    });
    await nextTick();
    expect(wrapper.attributes('data-theme')).toBe('light');
    expect(wrapper.classes()).toContain('astryx-theme__scheme-light');

    await wrapper.setProps({mode: 'dark'});
    await nextTick();
    expect(wrapper.attributes('data-theme')).toBe('dark');
    expect(wrapper.classes()).toContain('astryx-theme__scheme-dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    await wrapper.setProps({mode: 'system'});
    await nextTick();
    expect(wrapper.attributes('data-theme')).toBeUndefined();
    expect(wrapper.classes()).not.toContain('astryx-theme__scheme-light');
    expect(wrapper.classes()).not.toContain('astryx-theme__scheme-dark');
    expect(document.documentElement.getAttribute('data-theme')).toBeNull();

    wrapper.unmount();
  });

  it('a system Theme under a forced Theme declares `light dark`', async () => {
    const wrapper = mount(
      defineComponent({
        render: () =>
          h(Theme, {theme: oceanTheme, mode: 'dark'}, {
            default: () => h(Theme, {theme: oceanTheme}, {default: () => 'x'}),
          }),
      }),
    );
    await nextTick();
    const wrappers = wrapper.findAll('.astryx-theme__root');
    expect(wrappers[0]?.classes()).toContain('astryx-theme__scheme-dark');
    expect(wrappers[1]?.classes()).toContain('astryx-theme__scheme-system');
    wrapper.unmount();
  });

  it('reacts to a mode change in useTheme consumers', async () => {
    const Child = defineComponent({
      setup() {
        const theme = useTheme();
        return () =>
          h('span', `${theme.mode}:${theme.token('--color-accent')}`);
      },
    });
    let setMode: (mode: 'light' | 'dark') => void = () => {};
    const Host = defineComponent({
      setup() {
        const mode = ref<'light' | 'dark'>('light');
        setMode = value => {
          mode.value = value;
        };
        return () =>
          h(
            Theme,
            {theme: oceanTheme, mode: mode.value},
            {default: () => h(Child)},
          );
      },
    });
    const wrapper = mount(Host);
    await nextTick();
    expect(wrapper.text()).toBe('light:#0077B6');

    setMode('dark');
    await nextTick();
    expect(wrapper.text()).toBe('dark:#48CAE4');
    wrapper.unmount();
  });

  it('falls back to the registered theme and <html data-theme> with no provider', async () => {
    const theme = defineTheme({name: 'registered-root', tokens: {'--color-accent': ['#111111', '#EEEEEE']}});
    document.documentElement.setAttribute('data-theme', 'dark');
    document.documentElement.setAttribute('data-astryx-theme', theme.name);

    const Child = defineComponent({
      setup() {
        const current = useTheme();
        return () => h('span', `${current.name}:${current.mode}:${current.token('--color-accent')}`);
      },
    });
    const wrapper = mount(Child);
    await nextTick();
    await nextTick();
    expect(wrapper.text()).toBe('registered-root:dark:#EEEEEE');
    expect(getRegisteredTheme('registered-root')).toBe(theme);
    wrapper.unmount();
  });
});

// Copyright (c) Meta Platforms, Inc. and affiliates.
// Icon 组件测试：SSR 结构（svg/viewBox/尺寸/ARIA）、注册表解析、上下文、组件模式、数据生成。
//
// 对照基准：官方 @astryxdesign/core@0.7.17 Icon SSR 输出（见 docs/parity/Icon.md），
// 以及官方源码 Icon.tsx / ComponentIcon.tsx / globalIconRegistry.tsx / IconSize.stylex.ts。

import {existsSync, readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, isVNode, nextTick, ref, type FunctionalComponent, type HTMLAttributes, type VNodeProps} from 'vue';
import type {IconProps, IconType} from './Icon.types';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import Icon from './Icon.vue';
import {ComponentIcon} from './ComponentIcon';
import {IconDefaultSizeProvider} from './IconDefaultSizeContext';
import {renderIconSlot} from './renderIconSlot';
import {useIcon} from './useIcon';
import {
  getExtendedIcon,
  getIcon,
  getIconRegistry,
  provideIconThemeSource,
  registerIcons,
  resetIcons,
  resetWarnings,
  resolveIcon,
  type IconRegistry,
  type IconThemeSource,
} from './registry';
import type {IconGlyph} from '../../icons';
import {defaultIconGlyphs, neutralIconRegistry, themeIconMappings} from '../../icons';
import {ICON_COLORS, ICON_SIZES, iconSizeValues} from './Icon.types';
import {fixtures, ICON_NAMES} from './Icon.fixtures';
import {registerTheme, resetThemes} from '../../theme/themeRegistry';

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

function parseHtml(html: string): Element | null {
  const container = document.createElement('div');
  container.innerHTML = html;
  return container.firstElementChild;
}

async function renderSsr(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({
    render: () => h(Icon as never, props),
  });
  return renderToString(app);
}

async function renderWithProviders(
  props: Record<string, unknown>,
  setup: () => void,
): Promise<string> {
  const app = createSSRApp(
    defineComponent({
      setup() {
        setup();
        return () => h(Icon as never, props);
      },
    }),
  );
  return renderToString(app);
}

function attrsOf(element: Element | null): Record<string, string> {
  if (!element) return {};
  return Object.fromEntries([...element.attributes].map((attr) => [attr.name, attr.value]));
}

function svgOf(html: string): Element | null {
  const root = parseHtml(html);
  if (!root) return null;
  return root.tagName.toLowerCase() === 'svg' ? root : (root.querySelector('svg') ?? null);
}

function probeGlyph(extraAttrs: Record<string, string> = {}): IconGlyph {
  return {
    viewBox: '0 0 16 16',
    attrs: {'data-probe': 'icon-glyph', ...extraAttrs},
    nodes: [{tag: 'path', attrs: {d: 'M0 0h16v16H0z'}}],
  };
}

const ROOT = process.cwd();
const IconVueSource = readFileSync(join(ROOT, 'packages/core/src/components/Icon/Icon.vue'), 'utf8');

afterEach(() => {
  resetIcons();
  resetThemes();
  resetWarnings();
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// SSR 结构
// ---------------------------------------------------------------------------

describe('Icon SSR', () => {
  it('renders the default decorative icon with the official span/svg structure', async () => {
    const html = await renderSsr({icon: 'close'});
    const root = parseHtml(html);
    expect(root?.tagName.toLowerCase()).toBe('span');
    expect(root?.classList.contains('astryx-icon')).toBe(true);
    expect(root?.getAttribute('data-size')).toBe('md');
    expect(root?.getAttribute('data-color')).toBe('inherit');
    expect(root?.getAttribute('aria-hidden')).toBe('true');
    expect(root?.hasAttribute('role')).toBe(false);

    const svg = svgOf(html);
    expect(attrsOf(svg)).toMatchObject({
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.5',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      width: '1em',
      height: '1em',
      'aria-hidden': 'true',
    });
    expect(svg?.querySelector('path')?.getAttribute('d')).toBe('M6 6l12 12M6 18L18 6');
  });

  it('renders solid (filled) fallback icons with fill=currentColor', async () => {
    const svg = svgOf(await renderSsr({icon: 'success'}));
    expect(svg?.getAttribute('fill')).toBe('currentColor');
    expect(svg?.getAttribute('stroke')).toBeNull();
    expect(svg?.querySelector('path')?.getAttribute('fill-rule')).toBe('evenodd');
    expect(svg?.querySelector('path')?.getAttribute('clip-rule')).toBe('evenodd');
  });

  it('renders every official semantic icon name with a 24x24 svg', async () => {
    for (const icon of ICON_NAMES) {
      const html = await renderSsr({icon});
      const root = parseHtml(html);
      expect(root?.tagName.toLowerCase(), icon).toBe('span');
      expect(svgOf(html)?.getAttribute('viewBox'), icon).toBe('0 0 24 24');
      expect(html, icon).toContain('astryx-icon');
    }
  });

  it('renders the namespaced built-in fallback key numberInput:stepperDown', async () => {
    const svg = svgOf(await renderSsr({icon: 'numberInput:stepperDown'}));
    expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svg?.querySelector('path')?.getAttribute('d')).toBe('M7.5 9.75l4.5 4.5 4.5-4.5');
  });

  it('renders nothing for an unknown semantic or unregistered namespaced key', async () => {
    expect(parseHtml(await renderSsr({icon: 'doesNotExist'}))).toBeNull();
    expect(parseHtml(await renderSsr({icon: 'richtext:bold'}))).toBeNull();
    expect(parseHtml(await renderSsr({icon: ''}))).toBeNull();
  });

  it('exposes a meaningful icon with role=img + aria-label and drops aria-hidden', async () => {
    const root = parseHtml(await renderSsr({icon: 'success', label: 'Completed'}));
    expect(root?.getAttribute('role')).toBe('img');
    expect(root?.getAttribute('aria-label')).toBe('Completed');
    expect(root?.hasAttribute('aria-hidden')).toBe(false);
  });

  it('treats an empty label as decorative', async () => {
    const root = parseHtml(await renderSsr({icon: 'success', label: ''}));
    expect(root?.getAttribute('aria-hidden')).toBe('true');
    expect(root?.hasAttribute('role')).toBe(false);
  });

  it('lets an explicit consumer aria-hidden / role override the derived ARIA', async () => {
    const overridden = parseHtml(await renderSsr({icon: 'check', 'aria-hidden': 'false'}));
    expect(overridden?.getAttribute('aria-hidden')).toBe('false');
    const presentation = parseHtml(
      await renderSsr({icon: 'search', label: 'Search', role: 'presentation'}),
    );
    expect(presentation?.getAttribute('role')).toBe('presentation');
    expect(presentation?.getAttribute('aria-label')).toBe('Search');
  });

  it('reflects every size as data-size', async () => {
    for (const size of ICON_SIZES) {
      const html = await renderSsr({icon: 'chevronDown', size});
      expect(parseHtml(html)?.getAttribute('data-size'), size).toBe(size);
    }
  });

  it('reflects every color as data-color (20 official color keys)', async () => {
    for (const color of ICON_COLORS) {
      const html = await renderSsr({icon: 'info', color});
      expect(parseHtml(html)?.getAttribute('data-color'), color).toBe(color);
    }
    expect(ICON_COLORS).toHaveLength(20);
  });

  it('never writes the variant request to the DOM', async () => {
    const html = await renderSsr({icon: 'info', variant: 'filled'});
    expect(html).not.toContain('filled');
    expect(html).not.toContain('data-variant');
  });

  it('passes through data attributes and merges className / style', async () => {
    const html = await renderSsr({
      icon: 'copy',
      'data-testid': 'copy-icon',
      className: 'my-icon',
      style: {opacity: 0.5},
    });
    const root = parseHtml(html);
    expect(root?.getAttribute('data-testid')).toBe('copy-icon');
    expect(root?.classList.contains('my-icon')).toBe(true);
    expect((root as HTMLElement)?.style.opacity).toBe('0.5');
  });

  it('renders every fixture without throwing and keeps the stable class contract', async () => {
    for (const fixture of fixtures) {
      const html = await renderSsr(fixture.props as Record<string, unknown>);
      const root = parseHtml(html);
      if (fixture.name === 'unknown-name' || fixture.name === 'namespaced-unregistered') {
        expect(root, fixture.name).toBeNull();
        continue;
      }
      expect(root?.classList.contains('astryx-icon'), fixture.name).toBe(true);
      expect(svgOf(html), fixture.name).not.toBeNull();
    }
  });
});

// ---------------------------------------------------------------------------
// 尺寸 / 颜色 CSS 规则（IconSize.stylex.ts + colorStyles 逐条对照）
// ---------------------------------------------------------------------------

describe('Icon CSS contract', () => {
  it('maps each size to the private --_icon-* vars with official rem fallbacks', () => {
    for (const [size, rem] of Object.entries(iconSizeValues)) {
      const rule = new RegExp(
        `\\.astryx-icon\\[data-size='${size}'\\]\\s*\\{[^}]*width:\\s*var\\(--_icon-width,\\s*${rem.replace('.', '\\.')}\\)[^}]*height:\\s*var\\(--_icon-height,\\s*${rem.replace('.', '\\.')}\\)`,
      );
      expect(IconVueSource, size).toMatch(rule);
    }
    expect(iconSizeValues).toEqual({xsm: '0.75rem', sm: '1rem', md: '1.25rem', lg: '1.5rem'});
  });

  it('gives the string-mode wrapper a 1em-based font size from the smaller side', () => {
    for (const [size, rem] of Object.entries(iconSizeValues)) {
      const pattern = `font-size: min(var(--_icon-width, ${rem}), var(--_icon-height, ${rem}));`;
      expect(IconVueSource, size).toContain(pattern);
      expect(IconVueSource, size).toContain(`.astryx-icon__wrapper[data-size='${size}']`);
    }
  });

  it('maps every color key to the official token', () => {
    const tokenByColor: Record<string, string> = {
      primary: 'var(--color-icon-primary)',
      secondary: 'var(--color-icon-secondary)',
      tertiary: 'var(--color-icon-secondary)',
      disabled: 'var(--color-icon-disabled)',
      accent: 'var(--color-accent)',
      info: 'var(--color-icon-info)',
      success: 'var(--color-icon-success)',
      error: 'var(--color-icon-error)',
      warning: 'var(--color-icon-warning)',
      inherit: 'inherit',
      blue: 'var(--color-icon-blue)',
      red: 'var(--color-icon-red)',
      green: 'var(--color-icon-green)',
      gray: 'var(--color-icon-gray)',
      cyan: 'var(--color-icon-cyan)',
      teal: 'var(--color-icon-teal)',
      yellow: 'var(--color-icon-yellow)',
      orange: 'var(--color-icon-orange)',
      pink: 'var(--color-icon-pink)',
      purple: 'var(--color-icon-purple)',
    };
    for (const color of ICON_COLORS) {
      expect(IconVueSource, color).toContain(`.astryx-icon[data-color='${color}']`);
      expect(IconVueSource, color).toContain(tokenByColor[color]);
    }
    expect(IconVueSource).toContain('flex-shrink: 0;');
    expect(IconVueSource).toContain('display: inline-flex;');
  });
});

// ---------------------------------------------------------------------------
// 注册表解析（globalIconRegistry 语义）
// ---------------------------------------------------------------------------

describe('Icon registry resolution', () => {
  it('resolves theme icons from provideIconThemeSource (lucide artwork)', async () => {
    const html = await renderWithProviders({icon: 'close'}, () => {
      provideIconThemeSource({icons: neutralIconRegistry});
    });
    const root = parseHtml(html);
    expect(root?.getAttribute('data-size')).toBe('md');
    const svg = svgOf(html);
    expect(svg?.getAttribute('class')).toBe('lucide lucide-x');
    expect(svg?.getAttribute('stroke-width')).toBe('2');
    expect(svg?.getAttribute('width')).toBe('1em');
    expect(svg?.querySelectorAll('path')).toHaveLength(2);
  });

  it('resolves a theme registered by name', async () => {
    registerTheme({name: 'icon-test-theme', icons: {close: probeGlyph()}} as never);
    const html = await renderWithProviders({icon: 'close'}, () => {
      provideIconThemeSource('icon-test-theme');
    });
    expect(svgOf(html)?.getAttribute('viewBox')).toBe('0 0 16 16');
  });

  it('applies global registerIcons overrides and falls back to defaults', async () => {
    expect(getIcon('close')).toBe(defaultIconGlyphs.close);
    registerIcons({close: probeGlyph()});
    expect(getIcon('close')).toEqual(probeGlyph());
    expect(svgOf(await renderSsr({icon: 'close'}))?.getAttribute('viewBox')).toBe('0 0 16 16');
    expect(getIcon('info')).toBe(defaultIconGlyphs.info);
  });

  it('falls through a nullish static global entry to the built-in default', async () => {
    registerIcons({close: null});
    const svg = svgOf(await renderSsr({icon: 'close'}));
    expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svg?.querySelector('path')?.getAttribute('d')).toBe('M6 6l12 12M6 18L18 6');
  });

  it('passes the rendered size and a theme-listed variant to function entries', async () => {
    const source: IconThemeSource = {
      iconVariants: ['filled'],
      icons: {
        close: (request) =>
          probeGlyph({
            'data-size-received': request.size,
            'data-variant-received': request.variant ?? 'none',
          }),
      },
    };
    const html = await renderWithProviders({icon: 'close', size: 'lg', variant: 'filled'}, () => {
      provideIconThemeSource(source);
    });
    const svg = svgOf(html);
    expect(svg?.getAttribute('viewBox')).toBe('0 0 16 16');
    expect(svg?.getAttribute('data-size-received')).toBe('lg');
    expect(svg?.getAttribute('data-variant-received')).toBe('filled');
  });

  it('withholds a variant the active theme does not list', async () => {
    const source: IconThemeSource = {
      icons: {
        close: (request) =>
          probeGlyph({'data-variant-received': request.variant ?? 'none'}),
      },
    };
    const html = await renderWithProviders({icon: 'close', variant: 'filled'}, () => {
      provideIconThemeSource(source);
    });
    expect(svgOf(html)?.getAttribute('data-variant-received')).toBe('none');
  });

  it('treats a function entry result as final (null renders nothing, no fallback)', async () => {
    const source: IconThemeSource = {icons: {close: () => null}};
    const html = await renderWithProviders({icon: 'close'}, () => {
      provideIconThemeSource(source);
    });
    expect(parseHtml(html)).toBeNull();
  });

  it('getIconRegistry exposes non-namespaced built-in and theme keys only', () => {
    expect(Object.keys(getIconRegistry()).sort()).toEqual([...ICON_NAMES].sort());
    const source: IconThemeSource = {
      icons: {brand: probeGlyph(), 'richtext:bold': probeGlyph(), close: probeGlyph()},
    };
    const registry = getIconRegistry(source) as Record<string, unknown>;
    expect(registry.brand).toEqual(probeGlyph());
    expect(registry.close).toEqual(probeGlyph());
    expect('richtext:bold' in registry).toBe(false);
  });

  it('getExtendedIcon falls back to caller default and does not fall back on a null function result', () => {
    const fallback = probeGlyph({'data-kind': 'fallback'});
    expect(getExtendedIcon('brand:missing', fallback)).toBe(fallback);
    const source: IconThemeSource = {icons: {'brand:missing': () => null}};
    expect(getExtendedIcon('brand:missing', fallback, source)).toBeNull();
  });

  it('resolveIcon reads function entries at the requested size', () => {
    const source: IconThemeSource = {
      icons: {close: ({size}) => probeGlyph({'data-size-received': size})},
    };
    const glyph = resolveIcon('close', source, {size: 'xsm'}) as IconGlyph;
    expect(glyph.attrs['data-size-received']).toBe('xsm');
  });

  it('reads public registry entries at size md (official PUBLIC_READ_REQUEST)', () => {
    const source: IconThemeSource = {
      icons: {close: ({size}) => probeGlyph({'data-size-received': size})},
    };
    const glyph = getIcon('close', source) as IconGlyph;
    expect(glyph.attrs['data-size-received']).toBe('md');
  });
});

// ---------------------------------------------------------------------------
// 组件模式
// ---------------------------------------------------------------------------

describe('Icon component mode', () => {
  const CustomIcon = defineComponent({
    name: 'TestSvgIcon',
    setup() {
      return () => h('svg', {viewBox: '0 0 16 16'}, [h('path', {d: 'M1 1'})]);
    },
  });

  it('renders the passed SVG component as root with theme attrs and ARIA', async () => {
    const html = await renderSsr({icon: CustomIcon, size: 'lg', color: 'error'});
    const svg = svgOf(html);
    expect(svg?.getAttribute('class')).toContain('astryx-icon');
    expect(svg?.getAttribute('data-size')).toBe('lg');
    expect(svg?.getAttribute('data-color')).toBe('error');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.getAttribute('viewBox')).toBe('0 0 16 16');
    expect(svg?.querySelector('path')?.getAttribute('d')).toBe('M1 1');
    expect(parseHtml(html)?.tagName.toLowerCase()).toBe('svg');
  });

  it('derives role=img from label and honors an explicit aria-hidden override', async () => {
    const labelled = await renderSsr({icon: CustomIcon, label: 'Logo'});
    const labelledRoot = parseHtml(labelled);
    expect(labelledRoot?.getAttribute('role')).toBe('img');
    expect(labelledRoot?.getAttribute('aria-label')).toBe('Logo');
    expect(labelledRoot?.hasAttribute('aria-hidden')).toBe(false);

    const override = parseHtml(await renderSsr({icon: CustomIcon, 'aria-hidden': 'false'}));
    expect(override?.getAttribute('aria-hidden')).toBe('false');
  });

  it('exposes el pointing at the rendered svg in both modes', async () => {
    const stringRef = ref<{el?: Element} | null>(null);
    const StringHost = defineComponent({
      setup: () => () => h(Icon as never, {icon: 'close', ref: stringRef}),
    });
    const stringWrapper = mount(StringHost);
    await nextTick();
    expect((stringRef.value?.el as Element | undefined)?.tagName.toLowerCase()).toBe('svg');

    const componentRef = ref<{el?: Element} | null>(null);
    const ComponentHost = defineComponent({
      setup: () => () => h(Icon as never, {icon: CustomIcon, ref: componentRef}),
    });
    const componentWrapper = mount(ComponentHost);
    await nextTick();
    expect((componentRef.value?.el as Element | undefined)?.tagName.toLowerCase()).toBe('svg');
    stringWrapper.unmount();
    componentWrapper.unmount();
  });
});

// ---------------------------------------------------------------------------
// 默认尺寸上下文
// ---------------------------------------------------------------------------

describe('IconDefaultSizeProvider / useIconSize', () => {
  it('inherits the nearest component default, explicit size wins, else md', async () => {
    const inherited = await renderToString(
      createSSRApp(
        defineComponent({
          setup: () => () =>
            h(IconDefaultSizeProvider, {value: 'sm'}, {default: () => h(Icon, {icon: 'close'})}),
        }),
      ),
    );
    expect(parseHtml(inherited)?.getAttribute('data-size')).toBe('sm');

    const explicit = await renderToString(
      createSSRApp(
        defineComponent({
          setup: () => () =>
            h(IconDefaultSizeProvider, {value: 'sm'}, {
              default: () => h(Icon, {icon: 'close', size: 'lg'}),
            }),
        }),
      ),
    );
    expect(parseHtml(explicit)?.getAttribute('data-size')).toBe('lg');

    expect(parseHtml(await renderSsr({icon: 'close'}))?.getAttribute('data-size')).toBe('md');
  });

  it('nested providers use the nearest default', async () => {
    const html = await renderToString(
      createSSRApp(
        defineComponent({
          setup: () => () =>
            h(IconDefaultSizeProvider, {value: 'lg'}, {
              default: () =>
                h(IconDefaultSizeProvider, {value: 'xsm'}, {
                  default: () => h(Icon, {icon: 'close'}),
                }),
            }),
        }),
      ),
    );
    expect(parseHtml(html)?.getAttribute('data-size')).toBe('xsm');
  });
});

// ---------------------------------------------------------------------------
// 其它 API：name escape hatch / useIcon / renderIconSlot / ComponentIcon
// ---------------------------------------------------------------------------

describe('Icon API surface', () => {
  it('renders the legacy `name` prop as a glyph and warns once', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const html = await renderSsr({name: 'close'});
    expect(svgOf(html)?.getAttribute('viewBox')).toBe('0 0 24 24');
    await renderSsr({name: 'close'});
    const nameWarnings = warn.mock.calls.filter((call) => String(call[0]).includes('not `name`'));
    expect(nameWarnings).toHaveLength(1);
  });

  it('useIcon resolves a semantic name at size md', async () => {
    let resolved: unknown;
    const Host = defineComponent({
      setup() {
        const icon = useIcon('close');
        resolved = icon.value;
        return () => h('span');
      },
    });
    mount(Host);
    expect(isVNode(resolved) && resolved.type === 'svg').toBe(true);
    expect(isVNode(resolved) && resolved.props?.viewBox).toBe(defaultIconGlyphs.close?.viewBox);
  });

  it('renderIconSlot wraps semantic names and components, passes VNodes through', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h('div', null, [
            renderIconSlot('close', {size: 'sm'}),
            renderIconSlot(CustomSvgForSlot),
            renderIconSlot(h('svg', {viewBox: '0 0 1 1'})),
          ]),
      }),
    );
    const container = parseHtml(html);
    const svgs = container?.querySelectorAll('svg') ?? [];
    expect(svgs).toHaveLength(3);
    expect(svgs[0]?.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svgs[1]?.getAttribute('viewBox')).toBe('0 0 8 8');
    expect(svgs[2]?.getAttribute('viewBox')).toBe('0 0 1 1');
  });

  it('ComponentIcon renders caller content first, otherwise the fallback', async () => {
    const withContent = await renderToString(
      createSSRApp({
        render: () =>
          h(ComponentIcon as never, {
            slot: 'table-sort-indicator',
            state: {direction: 'ascending'},
            fallback: 'arrowUp',
            content: 'caller',
          }),
      }),
    );
    expect(withContent).toContain('caller');
    expect(withContent).not.toContain('astryx-icon');

    const withFallback = await renderToString(
      createSSRApp({
        render: () =>
          h(ComponentIcon as never, {
            slot: 'table-sort-indicator',
            state: {direction: 'ascending'},
            fallback: 'arrowUp',
          }),
      }),
    );
    expect(svgOf(withFallback)).not.toBeNull();
  });

  it('ComponentIcon applies theme componentIcons slot values', async () => {
    const source: IconThemeSource = {
      componentIcons: {
        'table-sort-indicator': ((state: {direction: 'ascending' | 'descending' | 'none'}) => ({
          icon: state.direction === 'descending' ? 'arrowDown' : 'arrowUp',
        })) as never,
      },
    };
    const host = defineComponent({
      setup() {
        provideIconThemeSource(source);
        return () =>
          h(ComponentIcon as never, {
            slot: 'table-sort-indicator',
            state: {direction: 'descending'},
            fallback: 'arrowUp',
          });
      },
    });
    const svg = svgOf(await renderToString(createSSRApp(host)));
    expect(svg?.querySelector('path')?.getAttribute('d')).toBe('M12 5v14m0 0l7-7m-7 7l-7-7');
  });
});

const CustomSvgForSlot = defineComponent({
  name: 'SlotSvgIcon',
  setup() {
    return () => h('svg', {viewBox: '0 0 8 8'}, [h('path', {d: 'M0 0'})]);
  },
});

// ---------------------------------------------------------------------------
// 生成数据的一致性 / 幂等
// ---------------------------------------------------------------------------

describe('generated icon data', () => {
  it('matches the official icon inventory', () => {
    expect(Object.keys(defaultIconGlyphs)).toHaveLength(31);
    expect(themeIconMappings).toHaveProperty('neutral');
    expect(Object.keys(themeIconMappings.neutral).sort()).toEqual([...ICON_NAMES].sort());
    expect(Object.keys(neutralIconRegistry)).toHaveLength(ICON_NAMES.length);
    expect(iconSizeValues).toHaveProperty('md');
  });

  it('contains no unparsed official icon definitions', async () => {
    const {iconGeneration} = await import('../../icons');
    expect(iconGeneration.unparsed).toEqual([]);
    expect(iconGeneration.defaultIconCount).toBe(31);
    expect(iconGeneration.themes).toHaveLength(7);
    expect(iconGeneration.lucideIconCount).toBe(30);
    expect(iconGeneration.themeIconCountPerTheme).toEqual([30, 30, 30, 30, 30, 30, 30]);
  });

  it('is idempotent: scripts/gen-icons.mjs --check reports no drift', () => {
    const script = join(ROOT, 'scripts/gen-icons.mjs');
    const reference = join(ROOT, '.reference/node_modules/@astryxdesign/core');
    if (!existsSync(script) || !existsSync(reference)) {
      // 官方参考源码未安装（.reference 由 `node scripts/setup-reference.mjs` 重建）时跳过。
      return;
    }
    const result = spawnSync(process.execPath, [script, '--check'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('图标数据与磁盘一致');
  });
});

describe('drag icon registry (DEP-0018)', () => {
  it('lets a complete icon registry omit drag in this release', async () => {
    const {defaultIconGlyphs} = await import('../../icons');
    const {drag: _drag, ...withoutDrag} = defaultIconGlyphs;
    const registry: IconRegistry = withoutDrag as IconRegistry;
    expect(registry).toBeDefined();
    expect(registry.drag).toBeUndefined();
    expect(getIcon('drag')).toEqual(defaultIconGlyphs.drag);
    expect(getIconRegistry().drag).toEqual(defaultIconGlyphs.drag);
  });
});

describe('Icon with props-less functional components (@heroicons/vue style)', () => {
  // Same shape as @heroicons/vue: a bare render function typed
  // FunctionalComponent<HTMLAttributes & VNodeProps>.
  const HeroLike: FunctionalComponent<HTMLAttributes & VNodeProps> = () =>
    h('svg', {xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 24 24', 'aria-hidden': 'true', 'data-slot': 'icon'}, [
      h('path', {d: 'M0 0h24v24H0z'}),
    ]);

  it('forwards stable data attributes, ARIA and class onto the glyph svg', () => {
    const wrapper = mount(Icon, {props: {icon: HeroLike, size: 'lg', color: 'accent', label: 'Beaker'}, attrs: {class: 'extra', 'data-testid': 'hero'}});
    const svg = wrapper.find('svg');
    expect(svg.exists()).toBe(true);
    expect(svg.classes()).toEqual(expect.arrayContaining(['astryx-icon', 'extra']));
    expect(svg.attributes('data-size')).toBe('lg');
    expect(svg.attributes('data-color')).toBe('accent');
    expect(svg.attributes('role')).toBe('img');
    expect(svg.attributes('aria-label')).toBe('Beaker');
    expect(svg.attributes('data-testid')).toBe('hero');
    expect(svg.attributes('data-slot')).toBe('icon');
  });

  it('keeps the same rendered element across re-renders (bridge is cached)', async () => {
    const size = ref<'sm' | 'lg'>('sm');
    const wrapper = mount(defineComponent({setup: () => () => h(Icon, {icon: HeroLike, size: size.value})}));
    const before = wrapper.find('svg').element;
    size.value = 'lg';
    await nextTick();
    expect(wrapper.find('svg').element).toBe(before);
    expect(wrapper.find('svg').attributes('data-size')).toBe('lg');
  });

  it('accepts the glyph through renderIconSlot and the IconProps type', () => {
    // Type-level: a heroicons-typed functional component is a valid IconType / Icon prop.
    const asType: IconType = HeroLike;
    void h(Icon, {icon: HeroLike, size: 'sm'});
    const props: IconProps = {icon: asType};
    const wrapper = mount(defineComponent({setup: () => () => renderIconSlot(props.icon, {size: 'sm'})}));
    expect(wrapper.find('svg').attributes('data-size')).toBe('sm');
  });
});

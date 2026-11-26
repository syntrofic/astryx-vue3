// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Spinner.test.ts
 * @output Spinner 的 SSR 冒烟 + 几何/尺寸/色调 + label 命名规则 + attrs/xstyle +
 *   动画 keyframes + 复用接口（Button 等组合场景）
 * @position 契约 §7；同时锁定「被 Button 复用」所需的公开接口。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Spinner/Spinner.test.ts`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import Spinner from './Spinner.vue';
import type {SpinnerShade, SpinnerSize} from './Spinner.types';
import {SPINNER_SHADES, SPINNER_SIZES} from './Spinner.fixtures';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/Spinner/Spinner.vue'),
  'utf8',
);
const ROTOR_CSS = readFileSync(
  join(process.cwd(), 'packages/core/src/components/Spinner/spinnerRotor.css'),
  'utf8',
);

async function renderSsr(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({render: () => h(Spinner, props)});
  return renderToString(app);
}

describe('Spinner — SSR 结构与 a11y', () => {
  it('默认：单 span role="progressbar" + aria-label="Loading" + data-size/shade', async () => {
    const html = await renderSsr();
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-label="Loading"');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('data-shade="default"');
    expect(html).toContain('class="astryx-spinner astryx-spinner__spinner"');
  });

  it('盒尺寸 = 直径 + 两侧描边（md: 14 + 3×2 = 20px），走内联 var 兜底', async () => {
    const html = await renderSsr();
    expect(html).toContain('width:var(--_spinner-box-size, 20px)');
    expect(html).toContain('height:var(--_spinner-box-size, 20px)');
  });

  it.each<[SpinnerSize, number, number, number]>([
    ['sm', 10, 2, 14],
    ['md', 14, 3, 20],
    ['lg', 18, 3, 24],
    ['xl', 28, 4, 36],
  ])('size=%s → r=%s stroke-width=%s box=%s', async (size, diameter, border, box) => {
    const html = await renderSsr({size});
    expect(html).toContain(`data-size="${size}"`);
    expect(html).toContain(`r="${diameter / 2}"`);
    expect(html).toContain(`stroke-width="${border}"`);
    expect(html).toContain(`width:var(--_spinner-box-size, ${box}px)`);
    // 无样式表时的默认 dash：弧长 = π·d·0.375
    const circumference = Math.PI * diameter;
    const arc = circumference * 0.375;
    expect(html).toContain(`stroke-dasharray="${arc} ${circumference - arc}"`);
  });

  it.each(SPINNER_SHADES)('shade=%s → data-shade 逐字符反射', async (shade: SpinnerShade) => {
    expect(await renderSsr({shade})).toContain(`data-shade="${shade}"`);
  });

  it('显式 aria-label 覆盖兜底文案', async () => {
    const html = await renderSsr({ariaLabel: 'Fetching'});
    expect(html).toContain('aria-label="Fetching"');
    expect(html).not.toContain('aria-label="Loading"');
  });

  it('aria-hidden 组合场景（Button/Thumbnail 内）：透传到 progressbar', async () => {
    const html = await renderSsr({'aria-hidden': 'true'});
    expect(html).toContain('aria-hidden="true"');
  });
});

describe('Spinner — label 分支（visible label）', () => {
  it('字符串 label：外层 wrapper 是主题 target，内层 progressbar 用 aria-labelledby 命名', async () => {
    const html = await renderSsr({label: 'Loading...'});
    expect(html).toContain('class="astryx-spinner astryx-spinner__wrapper"');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-labelledby="');
    expect(html).not.toContain('aria-label="Loading"');
    // 官方 Text：data-type="body" + data-color="primary" + 同一个 id
    expect(html).toContain('class="astryx-text');
    expect(html).toContain('data-type="body"');
    expect(html).toContain('Loading...');
    // id / aria-labelledby 连线正确
    const labelledBy = html.match(/aria-labelledby="([^"]+)"/)?.[1];
    expect(labelledBy).toBeTruthy();
    expect(html).toContain(`id="${labelledBy}"`);
  });

  it('字符串 label + 显式 aria-label：仍然用 aria-label（官方 namedByVisibleLabel=false）', async () => {
    const html = await renderSsr({label: 'Fetching', ariaLabel: 'Fetching data'});
    expect(html).toContain('aria-label="Fetching data"');
    expect(html).not.toContain('aria-labelledby=');
  });

  it('label 插槽渲染富内容（ReactNode 的 Vue 映射）', async () => {
    const app = createSSRApp({
      render: () =>
        h(Spinner, {}, {label: () => h('strong', {class: 'rich'}, 'Rich label')}),
    });
    const html = await renderToString(app);
    expect(html).toContain('Rich label');
    expect(html).toContain('astryx-spinner__wrapper');
  });
});

describe('Spinner — attrs / xstyle / 样式顺序', () => {
  it('class / data-* / 原生事件透传并合并', async () => {
    const onClick = vi.fn();
    const wrapper = mount(Spinner, {
      attrs: {class: 'consumer', 'data-testid': 'spinner', onClick},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.classList.contains('astryx-spinner')).toBe(true);
    expect(root.classList.contains('consumer')).toBe(true);
    expect(root.getAttribute('data-testid')).toBe('spinner');
    await wrapper.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('xstyle 合并进根元素内联样式；盒尺寸最后写入（覆盖调用方 width）', () => {
    const wrapper = mount(Spinner, {
      props: {xstyle: {marginTop: '4px'}},
      attrs: {style: 'width: 100px'},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.style.getPropertyValue('margin-top')).toBe('4px');
    // 官方 `{...style, width: var(...)}` → 组件自身盒尺寸覆盖调用方 width
    expect(root.style.getPropertyValue('width')).toBe('var(--_spinner-box-size, 20px)');
  });

  it('size / shade 响应式更新', async () => {
    const wrapper = mount(Spinner, {props: {size: 'sm', shade: 'default'}});
    await wrapper.setProps({size: 'xl', shade: 'onMedia'});
    expect(wrapper.attributes('data-size')).toBe('xl');
    expect(wrapper.attributes('data-shade')).toBe('onMedia');
  });
});

describe('Spinner — 样式契约（SFC <style> 字符串）', () => {
  it('公开几何变量 + 私有 calc 变量逐条复刻官方', () => {
    for (const declaration of [
      '--_spinner-ring-diameter: var(--spinner-diameter);',
      '--_spinner-ring-stroke: var(--spinner-stroke-width);',
      '--_spinner-box-size: calc(var(--_spinner-ring-diameter) + var(--_spinner-ring-stroke) * 2);',
      'grid-area: 1 / 1;',
      'place-items: center;',
      'r: calc(var(--_spinner-ring-diameter) / 2);',
      'stroke-width: var(--_spinner-ring-stroke);',
      'stroke: var(--spinner-color);',
      'stroke: var(--spinner-track-color);',
    ]) {
      expect(SFC_SOURCE).toContain(declaration);
    }
  });

  it('每个 size 声明三个公开变量（sm/md/lg/xl 逐尺寸）', () => {
    for (const [size, diameter, stroke] of [
      ['sm', '10px', '2px'],
      ['md', '14px', '3px'],
      ['lg', '18px', '3px'],
      ['xl', '28px', '4px'],
    ] as const) {
      expect(SFC_SOURCE).toContain(
        `.astryx-spinner[data-size='${size}'] {\n    --spinner-diameter: ${diameter};\n    --spinner-stroke-width: ${stroke};\n    --spinner-arc-fraction: 0.375;`,
      );
    }
  });

  it('每个 shade 声明颜色变量（onMedia 白、inherit currentColor）', () => {
    expect(SFC_SOURCE).toContain('.astryx-spinner[data-shade=\'onMedia\'] {\n    --spinner-color: var(--color-on-dark);');
    expect(SFC_SOURCE).toContain('.astryx-spinner[data-shade=\'inherit\'] {\n    --spinner-color: currentColor;');
    expect(SFC_SOURCE).toContain('stroke-opacity: 0.30196078431372547;');
    expect(SFC_SOURCE).toContain('stroke-opacity: 0.3;');
  });

  it('动画 keyframes 逐帧照抄官方 rotation（0deg → 36000deg = 100 圈）', () => {
    expect(ROTOR_CSS).toContain('@keyframes spinner-rotation {');
    expect(ROTOR_CSS).toContain('transform: rotate(0deg);');
    expect(ROTOR_CSS).toContain('transform: rotate(36000deg);');
    expect(ROTOR_CSS).toContain(
      'animation-duration: calc(var(--_astryx-pre-tempo-duration-slow-min, var(--duration-slow-min)) * 100);',
    );
    expect(ROTOR_CSS).toContain(
      '@media (prefers-reduced-motion: reduce)',
    );
    expect(ROTOR_CSS).toContain('animation-duration: calc(3s * 100);');
    expect(ROTOR_CSS).toContain('will-change: transform;');
    expect(ROTOR_CSS).toContain('animation-timing-function: linear;');
    expect(ROTOR_CSS).toContain('animation-iteration-count: infinite;');
  });

  it('样式包裹在 @layer astryx-base、非 scoped、无 !important', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base {');
    expect(SFC_SOURCE).not.toMatch(/<style[^>]*\bscoped\b/);
    expect(SFC_SOURCE).not.toContain('!important');
  });
});

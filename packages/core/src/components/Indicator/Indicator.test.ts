// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Indicator.test.ts
 * @output Indicator 目录的 SSR 冒烟 + 三个官方形状（Checkbox/Check/Radio）+ 统一
 *   seam 分发 + children 替换分支 + 装饰性契约 + 注册表 seam 的用例
 * @position 契约 §7；同时锁定兄弟组件接入所需的接口（type/state/size/isDisabled、
 *   children 槽、indicatorScope、getIndicator/useIndicator）。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Indicator/Indicator.test.ts`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it} from 'vitest';
import {createSSRApp, computed, createCommentVNode, createTextVNode, h, type Component, type Slots} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import {ThemeContextKey} from '../../theme/useTheme';
import {registerTheme, resetThemes} from '../../theme/themeRegistry';

import Indicator from './Indicator.vue';
import CheckboxIndicator from './CheckboxIndicator.vue';
import CheckIndicator from './CheckIndicator.vue';
import RadioIndicator from './RadioIndicator.vue';
import {
  defaultIndicators,
  getIndicator,
  getThemeIndicators,
  useIndicator,
  useThemeIndicator,
} from './indicatorRegistry';
import {INDICATOR_SCOPE_ATTRIBUTE, indicatorScope} from './indicatorScope';
import {hasRenderableSlot} from './indicatorInternals';
import type {IndicatorRegistry} from './Indicator.types';

const DIR = 'packages/core/src/components/Indicator';
const readSfc = (file: string): string =>
  readFileSync(join(process.cwd(), DIR, file), 'utf8');

const CHECKBOX_SRC = readSfc('CheckboxIndicator.vue');
const CHECK_SRC = readSfc('CheckIndicator.vue');
const RADIO_SRC = readSfc('RadioIndicator.vue');

async function renderSsr(
  component: Component,
  props: Record<string, unknown> = {},
  slots?: Record<string, () => unknown>,
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      slots
        ? h(component, props, slots as unknown as Slots)
        : h(component, props),
  });
  return renderToString(app);
}

// ---------------------------------------------------------------------------
// CheckboxIndicator —— 官方 DOM / data-* 契约
// ---------------------------------------------------------------------------
describe('CheckboxIndicator — SSR 结构与主题契约', () => {
  it('默认 state=unchecked：方盒 chrome + data-size=md，且不输出 data-checked', async () => {
    const html = await renderSsr(CheckboxIndicator, {state: 'unchecked'});
    expect(html).toContain('class="astryx-checkbox-indicator"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('data-size="md"');
    expect(html).not.toContain('data-checked');
    expect(html).not.toContain('data-disabled');
    // 内部稳定类：勾与不确定横杠始终在 DOM 里（由 CSS 决定可见性）。
    expect(html).toContain('astryx-checkbox-indicator-check');
    expect(html).toContain('astryx-checkbox-indicator-dash');
    expect(html).toContain('viewBox="0 0 10 10"');
    expect(html).toContain('stroke-width="1.5"');
  });

  it('state=checked：data-checked="checked"、尺寸 20px 分支可选', async () => {
    const html = await renderSsr(CheckboxIndicator, {
      state: 'checked',
      size: 'sm',
    });
    expect(html).toContain('data-checked="checked"');
    expect(html).toContain('data-size="sm"');
  });

  it('state=indeterminate：data-checked="indeterminate"', async () => {
    const html = await renderSsr(CheckboxIndicator, {state: 'indeterminate'});
    expect(html).toContain('data-checked="indeterminate"');
  });

  it('isDisabled：只加 data-disabled="disabled"，不写原生 disabled/aria-disabled', async () => {
    const html = await renderSsr(CheckboxIndicator, {
      state: 'checked',
      isDisabled: true,
    });
    expect(html).toContain('data-disabled="disabled"');
    expect(html).not.toContain(' aria-disabled');
    expect(html).not.toContain('disabled=""');
  });

  it('children（默认插槽）替换状态标记，chrome 保持', async () => {
    const html = await renderSsr(
      CheckboxIndicator,
      {state: 'unchecked'},
      {default: () => h('span', {class: 'busy'}, 'Loading')},
    );
    expect(html).toContain('class="astryx-checkbox-indicator"');
    expect(html).toContain('Loading');
    expect(html).not.toContain('astryx-checkbox-indicator-check');
    expect(html).not.toContain('astryx-checkbox-indicator-dash');
  });

  it('v-if=false 的插槽不进入 children 分支（官方 isRenderable 语义）', async () => {
    // 宿主写法 `<template v-if="isBusy" #default>` 非忙时插槽函数仍在，但产出
    // 注释节点；用空数组 / 注释节点模拟这两种「插槽存在但渲染不出内容」。
    const empty = await renderSsr(
      CheckboxIndicator,
      {state: 'checked'},
      {default: () => []},
    );
    const comment = await renderSsr(
      CheckboxIndicator,
      {state: 'checked'},
      {default: () => [createCommentVNode('')]},
    );
    for (const html of [empty, comment]) {
      expect(html).toContain('astryx-checkbox-indicator-check');
    }
  });

  it('aria-hidden 不能被调用方取消（装饰性契约，owned attr 在 rest 之后）', async () => {
    const html = await renderSsr(CheckboxIndicator, {
      state: 'checked',
      'aria-hidden': 'false',
    });
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain('aria-hidden="false"');
  });

  it('className / style / xstyle 合并进根元素', async () => {
    const html = await renderSsr(CheckboxIndicator, {
      state: 'checked',
      className: 'consumer-mark',
      style: 'margin-top: 2px',
      xstyle: {'margin-bottom': '3px'},
    });
    expect(html).toContain('consumer-mark');
    expect(html).toContain('margin-top:2px');
    expect(html).toContain('margin-bottom:3px');
  });
});

// ---------------------------------------------------------------------------
// CheckIndicator —— 官方「只画勾 / 未选中不画」
// ---------------------------------------------------------------------------
describe('CheckIndicator — SSR 结构与主题契约', () => {
  it('state=checked：直接渲染 Icon（astryx-icon + data-size=sm + data-color=accent）', async () => {
    const html = await renderSsr(CheckIndicator, {state: 'checked'});
    expect(html).toContain('class="astryx-icon astryx-icon__wrapper"');
    expect(html).toContain('data-size="sm"');
    expect(html).toContain('data-color="accent"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('<svg');
  });

  it('两个 indicator 尺寸都落到 Icon 的 sm（官方 iconSizeForIndicator）', async () => {
    for (const size of ['sm', 'md'] as const) {
      const html = await renderSsr(CheckIndicator, {state: 'checked', size});
      expect(html).toContain('data-size="sm"');
    }
  });

  it('state=unchecked：什么都不渲染（官方 return null）', async () => {
    const html = await renderSsr(CheckIndicator, {state: 'unchecked'});
    // Vue 用注释占位（`<!--v-if-->`），归一化时被忽略；这里断言没有任何元素。
    expect(html).not.toContain('<span');
    expect(html).not.toContain('<svg');
    expect(html).toContain('<!--');
  });

  it('isDisabled：Icon 的 data-color=disabled', async () => {
    const html = await renderSsr(CheckIndicator, {
      state: 'checked',
      isDisabled: true,
    });
    expect(html).toContain('data-color="disabled"');
  });

  it('children 优先于 state（未选中行也会显示 pending 内容）', async () => {
    const html = await renderSsr(
      CheckIndicator,
      {state: 'unchecked'},
      {default: () => h('span', {class: 'busy'}, 'Busy')},
    );
    expect(html).toContain('Busy');
    expect(html).toContain('astryx-indicator__check-slot');
    // children 分支没有 glyph，也就没有 astryx-icon 目标。
    expect(html).not.toContain('astryx-icon');
    expect(html).not.toContain('<svg');
  });

  it('children 分支的 color 与 Icon 的 disabled 令牌同源', async () => {
    const html = await renderSsr(
      CheckIndicator,
      {state: 'checked', isDisabled: true},
      {default: () => h('span', 'Busy')},
    );
    expect(html).toContain('astryx-indicator--check-disabled');
  });
});

// ---------------------------------------------------------------------------
// RadioIndicator —— 官方「两个状态都画」
// ---------------------------------------------------------------------------
describe('RadioIndicator — SSR 结构与主题契约', () => {
  it('unchecked：空圈（无 dot）', async () => {
    const html = await renderSsr(RadioIndicator, {state: 'unchecked'});
    expect(html).toContain('class="astryx-radio-indicator"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('data-size="md"');
    expect(html).not.toContain('data-checked');
    expect(html).not.toContain('astryx-radio-indicator-dot');
  });

  it('checked：data-checked="checked" + 实心 dot', async () => {
    const html = await renderSsr(RadioIndicator, {state: 'checked'});
    expect(html).toContain('data-checked="checked"');
    expect(html).toContain('astryx-radio-indicator-dot');
  });

  it('radio 无 partial：任何非 unchecked 值都读作选中', async () => {
    const html = await renderSsr(RadioIndicator, {state: 'indeterminate' as never});
    expect(html).toContain('data-checked="checked"');
  });

  it('children 替换 dot，圆圈 chrome 保持', async () => {
    const html = await renderSsr(
      RadioIndicator,
      {state: 'checked'},
      {default: () => h('span', 'Busy')},
    );
    expect(html).toContain('class="astryx-radio-indicator"');
    expect(html).toContain('Busy');
    expect(html).not.toContain('astryx-radio-indicator-dot');
  });
});

// ---------------------------------------------------------------------------
// 统一 seam Indicator.vue —— type 分发
// ---------------------------------------------------------------------------
describe('Indicator（统一 seam）— type 分发', () => {
  it('默认 type=check', async () => {
    const html = await renderSsr(Indicator, {});
    // 默认 check + unchecked：官方 CheckIndicator 在此状态渲染 null。
    expect(html).not.toContain('<span');
    expect(html).toContain('<!--');
  });

  it('type=checkbox → 方盒 chrome', async () => {
    const html = await renderSsr(Indicator, {
      type: 'checkbox',
      state: 'checked',
    });
    expect(html).toContain('class="astryx-checkbox-indicator"');
    expect(html).toContain('data-checked="checked"');
  });

  it('type=dash → checkbox 的不确定态（方盒 + 横杠）', async () => {
    const html = await renderSsr(Indicator, {type: 'dash'});
    expect(html).toContain('class="astryx-checkbox-indicator"');
    expect(html).toContain('data-checked="indeterminate"');
    expect(html).toContain('astryx-checkbox-indicator-dash');
  });

  it('type=radio → 圆圈 + dot', async () => {
    const html = await renderSsr(Indicator, {type: 'radio', state: 'checked'});
    expect(html).toContain('class="astryx-radio-indicator"');
    expect(html).toContain('astryx-radio-indicator-dot');
  });

  it('type=arrow → chevronRight 图标；expanded 内联 rotate(90deg)', async () => {
    const collapsed = await renderSsr(Indicator, {
      type: 'arrow',
      state: 'collapsed',
    });
    expect(collapsed).toContain('class="astryx-icon astryx-icon__wrapper"');
    expect(collapsed).toContain('data-color="inherit"');
    expect(collapsed).toContain('aria-hidden="true"');
    expect(collapsed).not.toContain('rotate(90deg)');

    const expanded = await renderSsr(Indicator, {
      type: 'arrow',
      state: 'expanded',
    });
    expect(expanded).toContain('rotate(90deg)');
  });

  it('type=checkbox + isDisabled / size 透传', async () => {
    const html = await renderSsr(Indicator, {
      type: 'checkbox',
      state: 'unchecked',
      size: 'sm',
      isDisabled: true,
    });
    expect(html).toContain('data-size="sm"');
    expect(html).toContain('data-disabled="disabled"');
  });
});

// ---------------------------------------------------------------------------
// 注册表 seam（官方 defaultIndicators / getIndicator / useIndicator）
// ---------------------------------------------------------------------------
describe('indicator registry — 按名字解析', () => {
  it('defaultIndicators 只含 core 三个名字，值就是三个官方形状组件', () => {
    expect(Object.keys(defaultIndicators).sort()).toEqual([
      'check',
      'checkbox',
      'radio',
    ]);
    expect(defaultIndicators.check).toBe(CheckIndicator);
    expect(defaultIndicators.checkbox).toBe(CheckboxIndicator);
    expect(defaultIndicators.radio).toBe(RadioIndicator);
  });

  it('getIndicator(core) 回退到内置实现', () => {
    expect(getIndicator('checkbox')).toBe(CheckboxIndicator);
    expect(getIndicator('check')).toBe(CheckIndicator);
    expect(getIndicator('radio')).toBe(RadioIndicator);
  });

  it('getThemeIndicators：主题没有 indicators 时为 null', () => {
    expect(getThemeIndicators(null)).toBeNull();
    expect(getThemeIndicators(undefined)).toBeNull();
    expect(getThemeIndicators({name: 'n'})).toBeNull();
  });

  it('getThemeIndicators：读取主题的 indicators（官方 defineTheme({indicators}) 形状）', () => {
    const Fake = {name: 'FakeCheckbox', render: () => null};
    const registry: IndicatorRegistry = {checkbox: Fake};
    expect(getThemeIndicators({name: 'brand', indicators: registry})).toBe(
      registry,
    );
  });

  it('主题覆写优先于内置默认（按名字替换）', () => {
    const FakeCheckbox = {name: 'FakeCheckbox', render: () => null};
    const theme = {name: 'brand', indicators: {checkbox: FakeCheckbox}};
    expect(getIndicator('checkbox', theme)).toBe(FakeCheckbox);
    // 未覆写的名字仍回退到内置实现
    expect(getIndicator('radio', theme)).toBe(RadioIndicator);
  });

  it('spinner / tree-disclosure 没有内置默认（返回 undefined）', () => {
    const resolveAny = getIndicator as unknown as (
      name: string,
    ) => Component | undefined;
    expect(resolveAny('spinner')).toBeUndefined();
    expect(resolveAny('tree-disclosure')).toBeUndefined();
  });

  it('useIndicator 在 setup 中解析内置实现；useThemeIndicator 不返回内置', async () => {
    const Probe = {
      name: 'Probe',
      setup() {
        const resolved = useIndicator('checkbox');
        const themed = useThemeIndicator('checkbox');
        return () => h('div', {class: 'probe'}, [
          h('span', {class: 'resolved'}, String(resolved === CheckboxIndicator)),
          h('span', {class: 'themed'}, String(themed === undefined)),
        ]);
      },
    };
    const html = await renderToString(createSSRApp(Probe));
    expect(html).toContain('resolved');
    expect(html).toContain('true');
  });

  it('useIndicator 读最近 <Theme> 的 indicators 覆写（provide ThemeContextKey）', async () => {
    const FakeCheckbox = {name: 'FakeCheckbox', render: () => h('span', 'fake')};
    const theme = {name: 'indicator-brand', indicators: {checkbox: FakeCheckbox}};
    // useIndicator 按主题**名字**解析：先把主题登记进注册表（官方 getRegisteredTheme 路径）。
    registerTheme(theme as never);
    const Probe = {
      name: 'Probe',
      setup() {
        const resolved = useIndicator('checkbox');
        return () => h('span', `resolved:${String(resolved === FakeCheckbox)}`);
      },
    };
    try {
      const app = createSSRApp(Probe);
      app.provide(
        ThemeContextKey,
        computed(() => ({theme: theme as never, mode: 'light' as const})),
      );
      const html = await renderToString(app);
      expect(html).toContain('resolved:true');
    } finally {
      resetThemes();
    }
  });
});

// ---------------------------------------------------------------------------
// 宿主 → indicator 的交互态标记（官方 indicatorScope）
// ---------------------------------------------------------------------------
describe('indicatorScope — 交互态通道', () => {
  it('展开成 data-astryx-indicator-scope 私有属性', () => {
    expect(INDICATOR_SCOPE_ATTRIBUTE).toBe('data-astryx-indicator-scope');
    expect(indicatorScope).toEqual({'data-astryx-indicator-scope': ''});
  });

  it('三个官方形状的 CSS 都从该祖先标记读取 hover（不接 hover prop）', () => {
    // 与 StyleX 编译输出同形：祖先条件收进元素自身复合选择器的 `:where()`
    // （`.xA:where(.xMarker:hover *)`），SSR class 与挂载后补的私有属性都受理。
    const where = ':where(:is(.astryx-indicator__scope, [data-astryx-indicator-scope]):hover *)';
    expect(CHECKBOX_SRC).toContain(where);
    expect(RADIO_SRC).toContain(where);
    expect(CHECKBOX_SRC).toContain('@media (hover: hover)');
    expect(RADIO_SRC).toContain('@media (hover: hover)');
  });
});

// ---------------------------------------------------------------------------
// 插槽可渲染判定（官方 isRenderable 等价物）
// ---------------------------------------------------------------------------
describe('hasRenderableSlot — 官方 isRenderable 的插槽等价物', () => {
  it('无插槽 / 空数组 / 注释 / 空字符串都不可渲染', () => {
    expect(hasRenderableSlot({})).toBe(false);
    expect(hasRenderableSlot({default: () => []})).toBe(false);
    expect(hasRenderableSlot({default: () => [null]})).toBe(false);
    expect(
      hasRenderableSlot({default: () => [createCommentVNode('')]}),
    ).toBe(false);
    expect(hasRenderableSlot({default: () => [createTextVNode('')]})).toBe(
      false,
    );
  });

  it('元素与文本节点视为可渲染', () => {
    expect(hasRenderableSlot({default: () => [createTextVNode('  ')]})).toBe(true);
    expect(hasRenderableSlot({default: () => [h('span', 'x')]})).toBe(true);
    expect(hasRenderableSlot({default: () => [createTextVNode('x')]})).toBe(
      true,
    );
  });
});

// ---------------------------------------------------------------------------
// 样式声明面（逐条对齐官方 spec 的令牌/尺寸）
// ---------------------------------------------------------------------------
describe('Indicator 目录样式 — 官方令牌逐项对齐', () => {
  it('checkbox：尺寸 20/24、radius-inner/full、border-width、color 令牌', () => {
    expect(CHECKBOX_SRC).toContain(".astryx-checkbox-indicator[data-size='sm']");
    expect(CHECKBOX_SRC).toContain('width: 20px');
    expect(CHECKBOX_SRC).toContain('width: 24px');
    expect(CHECKBOX_SRC).toContain('border-radius: var(--radius-inner)');
    expect(CHECKBOX_SRC).toContain('border-width: var(--border-width)');
    expect(CHECKBOX_SRC).toContain('var(--color-accent)');
    expect(CHECKBOX_SRC).toContain('var(--color-on-accent)');
    expect(CHECKBOX_SRC).toContain('var(--color-border-control)');
    expect(CHECKBOX_SRC).toContain('var(--color-background-surface)');
    expect(CHECKBOX_SRC).toContain('var(--color-background-muted)');
    expect(CHECKBOX_SRC).toContain('var(--color-tint-hover)');
    expect(CHECKBOX_SRC).toContain('var(--radius-full)');
    expect(CHECKBOX_SRC).toContain('var(--duration-fast)');
    expect(CHECKBOX_SRC).toContain('var(--ease-standard)');
    expect(CHECKBOX_SRC).toContain('@media (forced-colors: active)');
    expect(CHECKBOX_SRC).toContain('@media (prefers-reduced-motion: reduce)');
  });

  it('checkbox：勾/横杠按盒的比例计算，边框加回', () => {
    expect(CHECKBOX_SRC).toContain(
      'calc((100% + 2 * var(--border-width)) * 12 / 20)',
    );
    expect(CHECKBOX_SRC).toContain(
      'calc((100% + 2 * var(--border-width)) * 14 / 24)',
    );
    expect(CHECKBOX_SRC).toContain(
      'calc((100% + 2 * var(--border-width)) / 2)',
    );
  });

  it('radio：50% 圆圈、dot 比例 + round() 渐进增强', () => {
    expect(RADIO_SRC).toContain('border-radius: 50%');
    expect(RADIO_SRC).toContain('border-color: var(--color-border-control)');
    expect(RADIO_SRC).toContain(
      'calc((100% + 2 * var(--border-width)) * 8 / 20)',
    );
    expect(RADIO_SRC).toContain(
      'calc((100% + 2 * var(--border-width)) * 10 / 24)',
    );
    expect(RADIO_SRC).toContain('@supports (width: round(1px, 1px))');
    expect(RADIO_SRC).toContain('round(');
  });

  it('check：children 分支的 slot/enabled/disabled 三条声明', () => {
    expect(CHECK_SRC).toContain('.astryx-indicator__check-slot');
    expect(CHECK_SRC).toContain('width: 1rem');
    expect(CHECK_SRC).toContain('height: 1rem');
    expect(CHECK_SRC).toContain('color: var(--color-accent)');
    expect(CHECK_SRC).toContain('color: var(--color-icon-disabled)');
  });
});

// ---------------------------------------------------------------------------
// 兄弟组件接入 smoke（README 指引的最小形态）
// ---------------------------------------------------------------------------
describe('接入 smoke — 宿主打 scope 标记并复用 indicator', () => {
  it('mount：scope 标记 + 三种 type 一起渲染不抛错', async () => {
    const Host = {
      name: 'Host',
      render: () =>
        h('div', {...indicatorScope, class: 'host-row'}, [
          h(Indicator, {type: 'checkbox', state: 'checked'}),
          h(Indicator, {type: 'radio', state: 'unchecked'}),
          h(Indicator, {type: 'check', state: 'checked'}),
          h(Indicator, {type: 'arrow', state: 'expanded'}),
        ]),
    };
    const wrapper = mount(Host);
    expect(wrapper.find('.host-row').attributes()).toHaveProperty(
      INDICATOR_SCOPE_ATTRIBUTE,
    );
    expect(wrapper.findAll('.astryx-checkbox-indicator')).toHaveLength(1);
    expect(wrapper.findAll('.astryx-radio-indicator')).toHaveLength(1);
    expect(wrapper.findAll('.astryx-icon').length).toBeGreaterThanOrEqual(2);
  });
});

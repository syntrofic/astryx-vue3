// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Indicator/indicatorRegistry.ts
// + src/Indicator/themeIndicators.ts + useIndicator.ts + useThemeIndicator.ts

/**
 * @file indicatorRegistry.ts
 * @input 主题来源 / indicator 名字
 * @output `defaultIndicators` · `getIndicator` · `useIndicator` ·
 *   `getThemeIndicators` · `useThemeIndicator` —— indicator 注册表 seam
 * @position Indicator 目录唯一的「按名字取组件」入口；宿主组件（现在的
 *   CheckboxInput / RadioList / DropdownMenu 接入后）通过它渲染默认 visual，
 *   主题则可以按名字整体替换（官方 `defineTheme({indicators})`）。
 *
 * 两个名字空间在此分开（与官方一致）：
 *
 * - {@link CoreIndicatorName} —— Astryx 自带默认实现的 indicator。封闭集合，
 *   每个都有默认值，解析一定得到组件。
 * - {@link IndicatorName} —— 所有存在的 indicator 名字，包括外部包通过模块增强
 *   加进来的。开放集合；core 对自己没听过的名字没有默认实现。
 *
 * `getIndicator` 在这条缝上重载：core 名字解析为组件；增强出来的名字解析为
 * 组件**或** undefined，调用方必须自己决定回退。
 *
 */

import {computed, type ComputedRef} from 'vue';
import CheckboxIndicator from './CheckboxIndicator.vue';
import CheckIndicator from './CheckIndicator.vue';
import RadioIndicator from './RadioIndicator.vue';
import {getRegisteredTheme} from '../../theme/themeRegistry';
import {useThemeDefinition} from '../../theme/useTheme';
import type {
  CoreIndicatorName,
  IndicatorComponent,
  IndicatorMap,
  IndicatorName,
  IndicatorRegistry,
  IndicatorRegistrySource,
} from './Indicator.types';

/** 主题来源：主题对象，或已注册主题的名字。 */
export type {IndicatorRegistrySource};

/**
 * Astryx 自带默认实现的 indicator 名字。
 *
 * 与官方一样写死而不从 {@link IndicatorMap} 推导：`IndicatorMap` 可被模块增强，
 * 而这个集合只等于 {@link defaultIndicators} 的键。
 */
export type {CoreIndicatorName};

/**
 * Astryx 自带的 indicator。主题的 `indicators` 条目按名字覆盖它们。
 */
export const defaultIndicators: {
  [N in CoreIndicatorName]: IndicatorComponent<IndicatorMap[N]>;
} = {
  check: CheckIndicator,
  checkbox: CheckboxIndicator,
  radio: RadioIndicator,
};

/**
 * 主题提供的 indicator 覆写；主题没有提供时为 null。
 *
 * @param source 主题对象或已注册主题名
 */
export function getThemeIndicators(
  source: IndicatorRegistrySource,
): IndicatorRegistry | null {
  if (source == null) {
    return null;
  }
  const theme =
    typeof source === 'string' ? getRegisteredTheme(source) : source;
  if (theme == null) {
    return null;
  }
  return theme.indicators ?? null;
}

/**
 * 按名字解析 indicator 组件，优先取主题覆写、回退到内置实现。
 *
 * @example
 * ```ts
 * const Checkbox = getIndicator('checkbox');
 * ```
 *
 * 由模块增强贡献的名字没有内置回退，因此结果是 `undefined`，除非主题提供——
 * 该名字由添加它的包自己负责默认实现：
 *
 * @example
 * ```ts
 * const Star = getIndicator('brand-star', themeName) ?? BrandStar;
 * ```
 */
export function getIndicator<N extends CoreIndicatorName>(
  name: N,
  source?: IndicatorRegistrySource,
): IndicatorComponent<IndicatorMap[N]>;
export function getIndicator<N extends IndicatorName>(
  name: N,
  source?: IndicatorRegistrySource,
): IndicatorComponent<IndicatorMap[N]> | undefined;
export function getIndicator(
  name: IndicatorName,
  source?: IndicatorRegistrySource,
): IndicatorComponent | undefined {
  const override = getThemeIndicators(source)?.[name];
  return (
    override ??
    // `name` 可能是增强出来的名字，这张表里没有它的条目 —— 因此对这类调用方
    // 暴露的是 `| undefined`。
    (defaultIndicators as Partial<Record<IndicatorName, IndicatorComponent>>)[name]
  );
}

/**
 * 从最近的 `<Theme>` 解析 indicator 组件（官方 `useIndicator` 的 Vue 等价物）。
 *
 * 只能在 `setup()` 里调用。传入 `{reactive: true}` 可让组件随主题切换更新。
 *
 * @example
 * ```ts
 * const Checkbox = useIndicator('checkbox');
 * return () => h(Checkbox, {state: isChecked ? 'checked' : 'unchecked', size});
 * ```
 */
export function useIndicator<N extends CoreIndicatorName>(
  name: N,
): IndicatorComponent<IndicatorMap[N]>;
export function useIndicator<N extends IndicatorName>(
  name: N,
): IndicatorComponent<IndicatorMap[N]> | undefined;
export function useIndicator<N extends CoreIndicatorName>(
  name: N,
  options: {reactive: true},
): ComputedRef<IndicatorComponent<IndicatorMap[N]>>;
export function useIndicator<N extends IndicatorName>(
  name: N,
  options: {reactive: true},
): ComputedRef<IndicatorComponent<IndicatorMap[N]> | undefined>;
export function useIndicator(
  name: IndicatorName,
  options?: {reactive: true},
): IndicatorComponent | ComputedRef<IndicatorComponent | undefined> | undefined {
  const indicator = useIndicatorComponent(name);
  return options?.reactive ? indicator : indicator.value;
}

export function useIndicatorComponent<N extends CoreIndicatorName>(
  name: N,
): ComputedRef<IndicatorComponent<IndicatorMap[N]>>;
export function useIndicatorComponent<N extends IndicatorName>(
  name: N,
): ComputedRef<IndicatorComponent<IndicatorMap[N]> | undefined>;
export function useIndicatorComponent(
  name: IndicatorName,
): ComputedRef<IndicatorComponent | undefined> {
  const theme = useThemeDefinition();
  return computed(() => getIndicator(name, theme.value));
}

/**
 * 只取「主题自己提供的」indicator（不含内置默认），官方 `useThemeIndicator`
 * 的 Vue 等价物。供「没有主题条目时自己画图」的宿主使用（Spinner、TreeList）。
 *
 * 只能在 `setup()` 里调用。
 */
export function useThemeIndicator<N extends IndicatorName>(
  name: N,
): IndicatorComponent<IndicatorMap[N]> | undefined {
  return useThemeIndicatorComponent(name).value;
}

export function useThemeIndicatorComponent<N extends IndicatorName>(
  name: N,
): ComputedRef<IndicatorComponent<IndicatorMap[N]> | undefined> {
  const theme = useThemeDefinition();
  return computed(() => getThemeIndicators(theme.value)?.[name]);
}

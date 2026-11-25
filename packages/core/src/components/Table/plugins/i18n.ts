// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Table/plugins/*（各自调用 useComponentTranslator）

/**
 * @file plugins/i18n.ts
 * @input Vue 当前组件实例 + i18n 模块级英文回退表
 * @output usePluginTranslator —— Table 插件工厂的 translator
 * @position Table 插件内部工具（不导出到公开 API）。
 *
 * 官方插件 hook 在 React 渲染期调用 `useComponentTranslator()`。Vue 的等价调用
 * 点是组件 `setup()`；但插件工厂也常被直接调用（测试、模块级插件表），此时
 * Vue 的 `inject()` 没有 setup 上下文（会告警并拿到默认上下文）。
 *
 * 这里做一层薄适配：
 * - 在 setup 内（`getCurrentInstance() != null`）→ `useComponentTranslator()`，
 *   跟随最近的 InternationalizationProvider（locale / overrides 生效）；
 * - 在组件外 → 直接使用 shipped 英文 translator（即「无 Provider」上下文的
 *   语义），与组件内的英文 fallback 完全一致，且不产生 inject 告警。
 */

import {getCurrentInstance} from 'vue';
import {
  defaultTranslator,
  useComponentTranslator,
  type TranslatorFn,
} from '../../../i18n';

/** 无组件实例时的英文 translator（等价于无 Provider 的默认上下文）。 */
const englishTranslate: TranslatorFn = (key, values) =>
  defaultTranslator.translate?.(key, values) ?? key;

/** Table 插件工厂用：setup 内跟随 Provider，组件外回退 shipped 英文。 */
export function usePluginTranslator(): TranslatorFn {
  return getCurrentInstance() != null
    ? useComponentTranslator()
    : englishTranslate;
}

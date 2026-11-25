// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 @astryxdesign/core@0.7.17 src/Indicator/index.ts 的导出集合（Vue 版增补统一入口）。

/**
 * @file index.ts
 * @input 无（barrel）
 * @output Indicator 目录的内部公共面：官方三个默认 visual、统一 seam
 *   `Indicator`、注册表/解析 hook、scope 标记与全部类型
 * @position 内部组件入口。**不承诺公开 API**：它服务 `packages/core/src/components/*`
 *   的兄弟组件（CheckboxInput / RadioList / DropdownMenu / TreeList …），不被
 *   `packages/core/src/index.ts` 重新导出（该文件由 Lead 维护，内部件不进包入口）。
 *   接入指引见 README。
 *
 * 官方导出的对照：
 * - `CheckboxIndicator` / `CheckIndicator` / `RadioIndicator` —— 逐行移植；
 * - `defaultIndicators` / `getIndicator` / `useIndicator` / `useThemeIndicator` ——
 *   注册表与按名字解析（Vue 版把官方 indicatorRegistry/themeIndicators/
 *   useIndicator/useThemeIndicator 四个模块收进一个文件）；
 * - `indicatorScope` —— 官方 StyleX marker，Vue 版是 `data-astryx-indicator-scope`
 *   私有属性（见 indicatorScope.ts）；
 * - 类型全家桶 —— 见 Indicator.types.ts。
 *
 * Vue 版增补：
 * - `Indicator`（统一 `type` seam，见 Indicator.vue）；
 * - `getThemeIndicators`（官方从 index 只导出 `IndicatorRegistrySource` 类型，
 *   函数本身在 themeIndicators 模块里）；
 * - `hasRenderableSlot`（官方 `isRenderable` 的插槽等价物，宿主替换 children 时用）。
 */

export {default as Indicator} from './Indicator.vue';
export {default as CheckboxIndicator} from './CheckboxIndicator.vue';
export {default as CheckIndicator} from './CheckIndicator.vue';
export {default as RadioIndicator} from './RadioIndicator.vue';

// 注册表（无副作用；服务端安全）
export {
  defaultIndicators,
  getIndicator,
  getThemeIndicators,
  useIndicator,
  useThemeIndicator,
} from './indicatorRegistry';
export type {
  CoreIndicatorName,
  IndicatorRegistrySource,
} from './indicatorRegistry';

// 宿主 → indicator 的交互态标记（官方 indicatorScope）
export {INDICATOR_SCOPE_ATTRIBUTE, indicatorScope} from './indicatorScope';

// 官方 isRenderable 的插槽等价物（宿主替换 children 时与官方同款判定）
export {hasRenderableSlot, isRenderableNode} from './indicatorInternals';

export type {
  CheckboxIndicatorProps,
  CheckIndicatorProps,
  IndicatorComponent,
  IndicatorFamily,
  IndicatorFamilyMap,
  IndicatorMap,
  IndicatorName,
  IndicatorNameOfFamily,
  IndicatorPosition,
  IndicatorProps,
  IndicatorRegistry,
  IndicatorSize,
  IndicatorState,
  IndicatorStateProps,
  IndicatorType,
  RadioIndicatorProps,
} from './Indicator.types';

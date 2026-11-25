// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 @astryxdesign/core@0.7.17 src/Slider/index.ts 的导出集合（Vue 增补项已标注）。

/**
 * @file index.ts
 * @input Slider.vue 与 Slider.types.ts
 * @output 官方导出集合 + Vue 增补类型
 * @position Slider 模块入口；由 packages/core/src/index.ts 重新导出（Lead 统一生成）。
 *
 * 官方导出：Slider / SliderProps / SliderBaseProps / SliderSingleProps / SliderRangeProps。
 * Vue 增补：SliderValue / SliderComponentProps / SliderMark / SliderOrientation /
 * SliderValueDisplay（SFC defineProps 与消费方常用的辅助类型）。
 */

export {default as Slider} from './Slider.vue';
export type {
  SliderProps,
  SliderBaseProps,
  SliderSingleProps,
  SliderRangeProps,
  SliderValue,
  SliderComponentProps,
  SliderMark,
  SliderOrientation,
  SliderValueDisplay,
} from './Slider.types';

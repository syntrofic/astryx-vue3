// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Slider/Slider.tsx 的模块级常量与纯函数，
// 以及同组件依赖的若干内部工具（逐条注明官方来源）。

/** Slider dimensions, value geometry and ids shared by the control's render paths. */
import {useId} from 'vue';
import {isApplePlatform, useMediaQuery} from '../../composables';
import {TOUCH_QUERY} from '../../composables';

// =============================================================================
// 尺寸常量（官方 Slider.tsx Constants）
// =============================================================================

/** 轨道粗细（官方 TRACK_SIZE）。 */
export const TRACK_SIZE = 4;
/** thumb 尺寸（官方 THUMB_SIZE）。 */
export const THUMB_SIZE = 20;
/** 半 thumb：thumb 行程两端的 inset（官方 THUMB_INSET / THUMB_INSET_PX）。 */
export const THUMB_INSET = THUMB_SIZE / 2;
/** 水平方向 mark 标签相对控件中线的偏移（官方 MARK_LABEL_OFFSET）。 */
export const MARK_LABEL_OFFSET = THUMB_SIZE / 2 + 4;
/** 粗指针下水平轨道的最小块尺寸（WCAG 2.5.8 AA，官方 TOUCH_TRACK_MIN_BLOCK）。 */
export const TOUCH_TRACK_MIN_BLOCK = 24;
/** 官方 UIKIT_SLIDER.thumbHitTarget（UISlider 的 48pt 触摸目标）。 */
export const THUMB_HIT_TARGET = 48;

// =============================================================================
// 数值几何（官方 Slider.tsx Helpers，逐行照抄）
// =============================================================================

export function clamp(val: number, min: number, max: number): number {
  return Math.min(Math.max(val, min), max);
}

/**
 * 数值携带的小数位数（含科学计数法，如 1e-7 → 7）。
 * 用于擦除 step 运算后的二进制浮点误差。
 */
export function getDecimalPrecision(num: number): number {
  if (Math.abs(num) < 1) {
    const parts = num.toExponential().split('e-');
    const mantissa = parts[0];
    const exponent = parts[1];
    if (mantissa != null && exponent != null) {
      const mantissaDecimals = mantissa.split('.')[1]?.length ?? 0;
      return mantissaDecimals + parseInt(exponent, 10);
    }
  }
  const decimalPart = String(num).split('.')[1];
  return decimalPart ? decimalPart.length : 0;
}

/** 把值吸附到以 `min` 为锚点的 step 网格，并擦除浮点误差。 */
export function snapToStep(val: number, min: number, step: number): number {
  if (step <= 0) {
    return val;
  }
  const steps = Math.round((val - min) / step);
  const snapped = min + steps * step;
  const precision = Math.min(
    Math.max(getDecimalPrecision(min), getDecimalPrecision(step)),
    20, // toFixed() 超过 20 位会抛错
  );
  return Number(snapped.toFixed(precision));
}

export function getPercent(val: number, min: number, max: number): number {
  if (max === min) {
    return 0;
  }
  return ((val - min) / (max - min)) * 100;
}

/** 百分比 → 「盒内百分比 + 半 thumb 补偿」的 CSS 长度（官方 insetPosition）。 */
export function insetPosition(percent: number): string {
  return cssLength(percent, THUMB_INSET - (percent / 100) * THUMB_SIZE);
}

/** `insetPosition` 的逆：盒起点偏移 → 0–1 行程比例（官方 travelFraction）。 */
export function travelFraction(offset: number, size: number): number {
  const travel = size - THUMB_SIZE;
  if (travel > 0) {
    return (offset - THUMB_INSET) / travel;
  }
  // 比 thumb 还窄：没有可映射的行程，退回原始比例而不是除零。
  return size > 0 ? offset / size : 0;
}

/** 百分比 + px 补偿 → `calc()` 字符串（浮点误差按官方四舍五入到 3 位）。 */
export function cssLength(percent: number, px: number): string {
  const round = (n: number) => Number(n.toFixed(3));
  return `calc(${round(percent)}% ${px < 0 ? '-' : '+'} ${Math.abs(round(px))}px)`;
}

/**
 * 是否主键点击（官方 `isPrimaryClick`）：主键，且不是 macOS/iPadOS 的
 * ctrl-click（那是平台的 context click）。
 */
export function isPrimaryClick(event: {button: number; ctrlKey: boolean}): boolean {
  return event.button === 0 && !(event.ctrlKey && isApplePlatform());
}

// =============================================================================
// React 同形 id（官方 useId）
// =============================================================================

/** Slider 的 id 组（官方 SSR 顺序：generatedId、label、description、status、required、disabled tooltip）。 */
export interface SliderIds {
  /** 主语义控件的 id（单值模式落在 thumb 上，范围模式不输出）。 */
  readonly id: string;
  readonly labelID: string;
  readonly descriptionID: string;
  readonly statusMessageID: string;
  readonly requiredID: string;
  /** 禁用原因 tooltip 的层 id（官方 useTooltip 的第一处 useId → `_R_<root>H5_`）。 */
  readonly disabledMessageID: string;
  /**
   * 每个 thumb 的值 tooltip 层 id。
   *
   * 官方 `SliderValueTooltip` 是 Slider 内部的**嵌套组件**，React 19 SSR 给它的是
   * tree-id（实测 `_R_69d_` / `_R_a9d_`，由组件树位置编码，不是根 task 的
   * localId 计数）。关闭态 layer 只渲染惰性 `<template>`，thumb 的
   * `aria-describedby` 是**悬空引用**，L2 只能逐字符比较。与 Typeahead 的
   * `_R_2ddH1_` 同样处理：根组件（root `0`）用官方实测值，其它实例用带 root
   * 前缀的等价形状以保持唯一。id 不透明，不影响运行时与可访问性；
   * 打开后 Layer 使用同一 id，引用真实层。
   */
  readonly valueTooltipIds: (index: number) => string;
}

/**
 * 官方 id 形状：第一个 `useId()` 是 `_R_0_`，同组件后续调用是 `_R_0H1_`、
 * `_R_0H2_` …（React 19 SSR 的 base32 子编号）。Vue `useId()` 产出 `v-N`。
 *
 * 为什么不用裸 `useId()`：关闭态浮层的 `aria-describedby` 是悬空 id，L2 无法按
 * 文档顺序归一化，必须与官方逐字符一致（同 `Layer/layerId.ts`、
 * `Selector/hooks.ts` 的做法）。
 */
export function useSliderIds(callerId: string | undefined): SliderIds {
  const base = useId();
  const match = /^v-(\d+)$/.exec(base);
  const root = match == null ? base.replace(/^v-/, '') : match[1];
  const make = (suffix: string) => `_R_${root}${suffix}_`;
  const valueTooltipIds = (index: number): string => {
    const suffix = index === 0 ? '69d' : 'a9d';
    return root === '0' ? `_R_${suffix}_` : `_R_${root}${suffix}_`;
  };
  return {
    id: callerId ?? make(''),
    labelID: make('H1'),
    descriptionID: make('H2'),
    statusMessageID: make('H3'),
    requiredID: make('H4'),
    disabledMessageID: make('H5'),
    valueTooltipIds,
  };
}

/** 触摸展示（官方 `useTouchPresentation().isTouch`）：SSR 默认 false。 */
export function useSliderTouchPresentation() {
  return useMediaQuery(TOUCH_QUERY, false);
}

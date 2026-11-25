<template>
  <div ref="rootEl" v-bind="rootThemeProps" :data-testid="getDataTestId(props)" :class="className" :style="rootStyle">
    <!-- 标签行（官方：!isLabelHidden || showValueLabel 时渲染） -->
    <div v-if="!isLabelHidden || showValueLabel" class="astryx-progress-bar__header">
      <span
        :id="labelId"
        :class="labelClasses">{{ label }}</span>
      <span
        v-if="showValueLabel"
        :class="['astryx-progress-bar__value', isDisabled && 'astryx-progress-bar__value--disabled']">{{ valueText }}</span>
    </div>
    <!-- 官方否则分支：VisuallyHidden（id 仍与 aria-labelledby 连线） -->
    <VisuallyHidden v-else :id="labelId">{{ label }}</VisuallyHidden>

    <div class="astryx-progress-bar__track-container">
      <div
        ref="trackEl"
        v-bind="trackThemeProps"
        :class="trackClasses"
        role="progressbar"
        :aria-valuenow="isIndeterminate ? undefined : clampedValue"
        :aria-valuemin="isIndeterminate ? undefined : 0"
        :aria-valuemax="isIndeterminate ? undefined : safeMax"
        :aria-labelledby="labelId"
        :aria-valuetext="isIndeterminate ? undefined : valueText">
        <div
          v-if="isIndeterminate"
          v-bind="fillThemeProps"
          :class="indeterminateFillClasses"
          :style="pulseStyle" />
        <div
          v-else
          v-bind="fillThemeProps"
          :class="fillClasses"
          :style="fillStyle" />
      </div>
      <ProgressBarMarkElement
        v-for="mark in resolvedMarks"
        :key="`${mark.value}:${mark.label}`"
        v-bind="markThemeProps(mark)"
        :class="markClasses(mark)"
        :label="mark.label"
        :style="{insetInlineStart: `${mark.pct}%`}" />
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/ProgressBar/ProgressBar.tsx（989 行）+
// ProgressBarTouch.ts + index.ts

/**
 * @file ProgressBar.vue
 * @input props：value / max / label / isLabelHidden / hasValueLabel /
 *   formatValueLabel / variant / isIndeterminate / marks / isDisabled / xstyle
 * @output 确定性 / 不确定进度条：外层稳定类 `.astryx-progress-bar` + `data-variant`；
 *   内层 `role="progressbar"` + `aria-valuenow/min/max/valuetext/labelledby`；
 *   轨道（`.astryx-progress-bar-track`）与填充（`.astryx-progress-bar-fill` +
 *   `data-variant`）；可选目标标记（`.astryx-progress-bar-mark` +
 *   `data-variant`/`data-placement`）
 * @position 核心实现
 *
 * 关键契约（官方逐条核对）：
 * - 确定模式：填充宽度经**内联 CSS 变量** `--_progress-bar-fill` + `transform`
 *   滑动（compositor 动画），不直接内联 width；
 * - 不确定模式：填充 40% 宽 + slide keyframes；reduced-motion 下 100% 宽 + 原地脉冲；
 * - `aria-valuenow/min/max/valuetext` 仅在确定模式输出；label 通过 aria-labelledby 连线；
 * - 标记在 `role="progressbar"` 之外（可独立聚焦），`data-placement` 反映在填充内/裸轨道；
 * - 粗指针下读取轨道宽度，使标记与触摸最小填充长度一致。
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {computed, shallowRef, useId, useTemplateRef, watch} from 'vue';
import type {CSSProperties} from 'vue';
import {useTouchPresentation} from '../../composables/useTouchPresentation';
import {resolveMotion} from '../../motion/resolveMotion';
import {formatMotionRoleValue} from '../../motion/roles';
import {progressBar} from '../../motion/uikit/progressBar';
import {timing} from '../../motion/uikit/timing';
import {themeProps, toStyle} from '../../utils';
import {observeResize} from '../../utils/sharedResizeObserver';
import {VisuallyHidden} from '../VisuallyHidden';
import ProgressBarMarkElement from './ProgressBarMark.vue';
import type {ProgressBarProps} from './ProgressBar.types';

defineOptions({name: 'ProgressBar', inheritAttrs: true});

// ---------------------------------------------------------------------------
// 官方 motion 常量（`progressBar.reducedMotionPulseMs/Floor`、`timing.curves.move`）
// ---------------------------------------------------------------------------

const TRACK_HEIGHT_PX = 8;
const TOUCH_MIN_FILL_PX = progressBar.progressView.minimumFillHeights * TRACK_HEIGHT_PX;
const fillTrackMs = resolveMotion(null, progressBar, 'fillTrackMs');
const fillCurve = formatMotionRoleValue('curve', resolveMotion(null, progressBar.curves.fill));
const pulseCurve = formatMotionRoleValue('curve', resolveMotion(null, timing.curves.move));

const props = withDefaults(defineProps<ProgressBarProps>(), {
  value: 0,
  max: 100,
  isLabelHidden: false,
  hasValueLabel: false,
  variant: 'accent',
  isIndeterminate: false,
  isDisabled: false,
});

const labelId = useId();
const trackEl = useTemplateRef<HTMLDivElement>('trackEl');

/** 官方默认格式化：`Math.round((value / max) * 100)%`（max=0 视为 0%）。 */
function defaultFormatValueLabel(value: number, max: number): string {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return `${pct}%`;
}

// ---------------------------------------------------------------------------
// 数值归一化（官方 safeValue / safeMax / clampedValue / percentage / valueText）
// ---------------------------------------------------------------------------

const safeValue = computed(() => (Number.isFinite(props.value) ? props.value : 0));
const safeMax = computed(() => (Number.isFinite(props.max) ? props.max : 0));
const clampedValue = computed(() => Math.min(Math.max(0, safeValue.value), safeMax.value));
const percentage = computed(() =>
  safeMax.value > 0 ? (clampedValue.value / safeMax.value) * 100 : 0,
);
const valueText = computed(() =>
  (props.formatValueLabel ?? defaultFormatValueLabel)(clampedValue.value, safeMax.value),
);

/** 官方 `showValueLabel = hasValueLabel && !isIndeterminate`。 */
const showValueLabel = computed(() => props.hasValueLabel && !props.isIndeterminate);

/** 官方 `fillVariant = isDisabled ? 'disabled' : variant`。 */
const fillVariant = computed(() => (props.isDisabled ? 'disabled' : props.variant));

// ---------------------------------------------------------------------------
// 触摸层动态变量（官方 useProgressBarTouch 的 SSR 初值 + 值变化时更新 move/flip）
// ---------------------------------------------------------------------------

const touch = useTouchPresentation();
const watchesTrack = computed(() => touch.value.isTouch && !props.isIndeterminate && (props.marks?.length ?? 0) > 0);
const trackWidth = shallowRef(0);
watch([trackEl, watchesTrack], ([track, watches], _, cleanup) => {
  trackWidth.value = 0;
  if (!track || !watches) return;
  cleanup(observeResize(track, entry => {
    trackWidth.value = entry.contentRect?.width ?? track.getBoundingClientRect().width;
  }));
}, {flush: 'post'});

const drawnPercentage = computed(() => watchesTrack.value && percentage.value > 0 && trackWidth.value > 0
  ? Math.max(percentage.value, TOUCH_MIN_FILL_PX / trackWidth.value * 100)
  : percentage.value);
const move = shallowRef('0ms');
const flip = shallowRef(0);

watch(
  percentage,
  (next, previous) => {
    const change = Math.abs(next - previous) / 100;
    move.value = `${Math.round(change * fillTrackMs * 1000) / 1000}ms`;
    flip.value = (flip.value + 1) % 3;
  },
  {flush: 'sync'},
);

// ---------------------------------------------------------------------------
// 主题属性与内联变量
// ---------------------------------------------------------------------------

/** 外层：官方 `themeProps('progress-bar', {variant})`（data-variant 始终输出）。 */
const rootThemeProps = computed(() => themeProps('progress-bar', {variant: props.variant}));

/** 轨道：官方 `themeProps('progress-bar-track')`（无 data 面）。 */
const trackThemeProps = computed(() => themeProps('progress-bar-track'));

/** 填充：官方 `themeProps('progress-bar-fill', {variant: fillVariant})`。 */
const fillThemeProps = computed(() =>
  themeProps('progress-bar-fill', {variant: fillVariant.value}),
);

/** 标记：官方 `themeProps('progress-bar-mark', {variant: fillVariant, placement})`。 */
function markThemeProps(mark: ResolvedMark): Record<string, string | undefined> {
  return themeProps('progress-bar-mark', {
    variant: fillVariant.value,
    placement: mark.isOnFill ? 'fill' : 'track',
  });
}

/** 标签类（官方 styles.label + isLabelHidden 的 visuallyHidden + disabled）。 */
const labelClasses = computed(() => [
  'astryx-progress-bar__label',
  props.isLabelHidden && 'astryx-progress-bar__label--visually-hidden',
  props.isDisabled && 'astryx-progress-bar__label--disabled',
]);

/** 轨道类（官方 styles.track + trackDisabled）。 */
const trackClasses = computed(() => [
  'astryx-progress-bar__track',
  props.isDisabled && 'astryx-progress-bar__track--disabled',
]);

/** 确定模式填充类（官方 styles.fill + percentage===0 的 fillEmpty + fillDisabled）。 */
const fillClasses = computed(() => [
  'astryx-progress-bar__fill',
  percentage.value === 0 && 'astryx-progress-bar__fill--empty',
  props.isDisabled && 'astryx-progress-bar__fill--disabled',
]);

/**
 * 不确定模式填充类（官方 styles.indeterminateFill + fillDisabled）。
 *
 * ⚠️ 不能复用确定模式的 `astryx-progress-bar__fill` 基类：官方不确定分支只套
 * `styles.indeterminateFill`，**没有** `styles.fill` 的 `transform:
 * translateX(var(--_progress-bar-fill) - 100%)` / `will-change: transform` /
 * `transition: transform`。复用它会在动画被取消（L5 截图 `animations:
 * 'disabled'` 对 infinite 动画的语义）时把 40% 宽的填充整体推到轨道左侧不可见，
 * 而官方在该状态保持 `translateX(0)`（左侧 40% 可见）。高度/宽度/圆角/动画由
 * `--indeterminate` 规则自带，其余共享声明（variant 颜色）来自
 * `themeProps('progress-bar-fill')` 的稳定类，不依赖该基类。
 */
const indeterminateFillClasses = computed(() => [
  'astryx-progress-bar__fill--indeterminate',
  props.isDisabled && 'astryx-progress-bar__fill--disabled',
]);

/** 确定模式填充的内联变量（官方 fillStyle + touch.fillVars）。 */
const fillStyle = computed<CSSProperties>(() => ({
  '--_progress-bar-fill': `${percentage.value}%`,
  '--_progress-bar-move': move.value,
  '--_progress-bar-curve': fillCurve,
  '--_progress-bar-flip': String(flip.value),
  '--_progress-bar-min': `${TOUCH_MIN_FILL_PX}px`,
}));

/** 不确定模式填充的内联变量（官方 pulseStyle，来自 progress 表的角色）。 */
const pulseStyle = computed<CSSProperties>(() => ({
  '--_progress-bar-pulse': `${resolveMotion(null, progressBar, 'reducedMotionPulseMs')}ms`,
  '--_progress-bar-pulse-curve': pulseCurve,
  '--_progress-bar-pulse-floor': String(progressBar.reducedMotionPulseFloor),
}));

/** 外层内联样式（官方 xstyle 合并；调用方 style 由 attrs 在根元素上后合并）。 */
const rootStyle = computed(() => toStyle(props.xstyle));

// ---------------------------------------------------------------------------
// 标记解析（官方 resolvedMarks / isOnFill）
// ---------------------------------------------------------------------------

interface ResolvedMark {
  value: number;
  label: string;
  pct: number;
  isOnFill: boolean;
}

const resolvedMarks = computed<ResolvedMark[]>(() => {
  if (props.isIndeterminate || !props.marks) return [];
  return props.marks
    .filter(mark => Number.isFinite(mark.value))
    .map(mark => {
      const clamped = Math.min(Math.max(0, mark.value), safeMax.value);
      const pct = safeMax.value > 0 ? (clamped / safeMax.value) * 100 : 0;
      return {
        value: mark.value,
        label: mark.label,
        pct,
        isOnFill: percentage.value > 0 && pct <= drawnPercentage.value,
      };
    });
});

/** 标记类：官方 focusOutlineStyles.focusVisible + styles.mark + 颜色（fill/track）。 */
function markClasses(mark: ResolvedMark): string[] {
  const classes = ['astryx-progress-bar-mark', 'astryx-progress-bar__mark'];
  if (!mark.isOnFill) {
    classes.push(
      props.isDisabled
        ? 'astryx-progress-bar__mark--track-disabled'
        : 'astryx-progress-bar__mark--track',
    );
  }
  return classes;
}
const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* 官方 styles.container / header / label / valueLabel / visuallyHidden / disabled。 */
  .astryx-progress-bar {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-1);
    width: 100%;
    min-width: 48px;
  }

  .astryx-progress-bar__header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
  }

  .astryx-progress-bar__label {
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-primary);
  }

  .astryx-progress-bar__label--disabled {
    color: var(--color-text-disabled);
  }

  .astryx-progress-bar__value {
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    font-weight: var(--font-weight-normal);
    color: var(--color-text-secondary);
  }

  .astryx-progress-bar__value--disabled {
    color: var(--color-text-disabled);
  }

  /* 官方 styles.visuallyHidden（isLabelHidden 时标签仍被 aria-labelledby 引用）。 */
  .astryx-progress-bar__label--visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border-width: 0;
  }

  /* 官方 styles.trackContainer（标记共享几何，不被 role=progressbar 裁剪）。 */
  .astryx-progress-bar__track-container {
    position: relative;
    width: 100%;
  }

  /* 官方 styles.track + trackDisabled。 */
  .astryx-progress-bar-track {
    width: 100%;
    height: 8px;
    background-color: var(--color-background-muted);
    border-radius: var(--radius-full);
    overflow: hidden;
  }

  .astryx-progress-bar__track--disabled {
    opacity: 0.5;
  }

  /* 官方 styles.fill：确定模式填充整条轨道并用 transform 滑动（compositor 动画）。 */
  .astryx-progress-bar__fill {
    width: 100%;
    height: 100%;
    border-radius: var(--radius-full);
    transform: translateX(calc(var(--_progress-bar-fill, 0%) - 100%));
    will-change: transform;
    transition-property: transform;
    transition-duration: var(--duration-medium);
    transition-timing-function: var(--ease-standard);
  }

  .astryx-progress-bar__fill:dir(rtl) {
    transform: translateX(calc(100% - var(--_progress-bar-fill, 0%)));
  }

  /* 官方 pointer: coarse：触摸层（UIKit 模型）的时长/曲线 + 16px 最小长度 + flip 防抖。 */
  @media (pointer: coarse) {
    .astryx-progress-bar__fill {
      width: calc(max(var(--_progress-bar-fill, 0%), var(--_progress-bar-min, 0px)) + var(--_progress-bar-flip, 0) * 0.01px);
      transform: translateX(calc(max(var(--_progress-bar-fill, 0%), var(--_progress-bar-min, 0px)) - 100% + var(--_progress-bar-flip, 0) * 0.01px));
      transition-duration: calc(var(--_progress-bar-move, 0ms) * var(--_astryx-motion-tempo, 1));
      transition-timing-function: var(--_progress-bar-curve, linear);
    }

    .astryx-progress-bar__fill:dir(rtl) {
      transform: translateX(calc(min(calc(100% - var(--_progress-bar-fill, 0%)), calc(100% - var(--_progress-bar-min, 0px))) - var(--_progress-bar-flip, 0) * 0.01px));
    }
  }

  /* 官方 forced-colors：填充按 width 赋尺寸（滑动会被裁剪掉 CanvasText 轮廓的起始帽）。 */
  @media (forced-colors: active) {
    .astryx-progress-bar__fill {
      width: var(--_progress-bar-fill, 0%);
      outline-width: 1px;
      outline-style: solid;
      outline-color: CanvasText;
      outline-offset: -1px;
      will-change: auto;
      transition-property: width;
      transform: none;
    }

    .astryx-progress-bar__fill:dir(rtl) {
      transform: none;
    }
  }

  @media (forced-colors: active) and (pointer: coarse) {
    .astryx-progress-bar__fill {
      width: calc(max(var(--_progress-bar-fill, 0%), var(--_progress-bar-min, 0px)) + var(--_progress-bar-flip, 0) * 0.01px);
      transition-duration: 0;
    }
  }

  /* 官方 reduced motion：新值立即落位（鼠标与手指都一样）。 */
  @media (prefers-reduced-motion: reduce) and (not (pointer: coarse)) {
    .astryx-progress-bar__fill {
      transition-duration: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) and (pointer: coarse) {
    .astryx-progress-bar__fill {
      transition-duration: 0;
    }
  }

  /* 官方 styles.fillEmpty：触摸下 0 进度不画填充。 */
  @media (pointer: coarse) {
    .astryx-progress-bar__fill--empty {
      opacity: 0;
    }
  }

  /* 官方 styles.indeterminateFill：40% 宽进行滑动（reduced-motion 改为原地脉冲）。 */
  .astryx-progress-bar__fill--indeterminate {
    height: 100%;
    width: 40%;
    border-radius: var(--radius-full);
    animation-name: progress-bar-indeterminate-slide;
    animation-duration: 1.5s;
    animation-timing-function: ease-in-out;
    animation-iteration-count: infinite;
  }

  /* 官方 RTL：镜像滑动方向（阅读流 inline-start → inline-end）。 */
  .astryx-progress-bar__fill--indeterminate:is([dir='rtl'] *) {
    animation-name: progress-bar-indeterminate-slide-rtl;
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-progress-bar__fill--indeterminate {
      width: 100%;
      animation-name: progress-bar-indeterminate-pulse;
      animation-duration: var(--_progress-bar-pulse);
      animation-timing-function: var(--_progress-bar-pulse-curve);
      animation-direction: alternate;
    }
  }

  @media (forced-colors: active) {
    .astryx-progress-bar__fill--indeterminate {
      outline-width: 1px;
      outline-style: solid;
      outline-color: CanvasText;
      outline-offset: -1px;
    }
  }

  /* 官方 styles.fillDisabled：forced colors 下 GrayText 轮廓标出禁用填充。
     放在 fill/indeterminate 的 CanvasText 之后（与官方 stylex.props 中
     fillDisabled 最后合并的顺序一致），确定/不确定两种填充的禁用态才正确。 */
  @media (forced-colors: active) {
    .astryx-progress-bar__fill--disabled {
      outline-color: GrayText;
    }
  }

  /* 官方 variantStyles：填充色（主题可覆写 neutral/disabled，见 theme.css）。 */
  .astryx-progress-bar-fill[data-variant='accent'] {
    background-color: var(--color-accent);
  }

  .astryx-progress-bar-fill[data-variant='success'] {
    background-color: var(--color-text-success);
  }

  .astryx-progress-bar-fill[data-variant='warning'] {
    background-color: var(--color-text-warning);
  }

  .astryx-progress-bar-fill[data-variant='error'] {
    background-color: var(--color-text-error);
  }

  .astryx-progress-bar-fill[data-variant='neutral'] {
    background-color: var(--color-text-secondary);
  }

  .astryx-progress-bar-fill[data-variant='disabled'] {
    background-color: var(--color-text-secondary);
  }

  /* 官方 styles.mark：轨道中央的竖刻度，由 insetInlineStart 定位。 */
  .astryx-progress-bar-mark {
    position: absolute;
    top: 50%;
    width: var(--_progressbar-mark-width, 2px);
    height: var(--_progressbar-mark-height, 8px);
    transform: translate(-50%, -50%);
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
  }

  .astryx-progress-bar-mark:is([dir='rtl'] *) {
    transform: translate(50%, -50%);
  }

  /* 官方 focusOutlineStyles.focusVisible：键盘聚焦时画共享焦点环。 */
  .astryx-progress-bar-mark:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  /* 官方 markOnFillStyles：落在填充内的标记取「填充上的可读色」。 */
  .astryx-progress-bar-mark[data-placement='fill'][data-variant='accent'] {
    background-color: var(--color-on-accent);
  }

  .astryx-progress-bar-mark[data-placement='fill'][data-variant='success'],
  .astryx-progress-bar-mark[data-placement='fill'][data-variant='warning'],
  .astryx-progress-bar-mark[data-placement='fill'][data-variant='error'],
  .astryx-progress-bar-mark[data-placement='fill'][data-variant='neutral'],
  .astryx-progress-bar-mark[data-placement='fill'][data-variant='disabled'] {
    background-color: var(--color-background-surface);
  }

  /* 官方 markOnTrackStyles：裸轨道上的标记取前景色；禁用时降一档。 */
  .astryx-progress-bar-mark[data-placement='track'] {
    background-color: var(--color-text-primary);
  }

  .astryx-progress-bar-mark[data-placement='track'][data-variant='disabled'] {
    background-color: var(--color-text-secondary);
  }

  /* 官方 indeterminateSlide / indeterminateSlideRtl / indeterminatePulse keyframes（去 hash 同名）。 */
  @keyframes progress-bar-indeterminate-slide {
    0% {
      transform: translateX(-100%);
    }
    100% {
      transform: translateX(250%);
    }
  }

  @keyframes progress-bar-indeterminate-slide-rtl {
    0% {
      transform: translateX(100%);
    }
    100% {
      transform: translateX(-250%);
    }
  }

  @keyframes progress-bar-indeterminate-pulse {
    from {
      opacity: 1;
    }
    to {
      opacity: var(--_progress-bar-pulse-floor);
    }
  }
}
</style>

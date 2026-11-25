<template>
  <Text
    :type="type"
    :size="size"
    :color="color"
    :weight="weight"
    :xstyle="xstyle"
    :class="timerClass()"
    :style="timerStyle()">
    <time ref="timerEl" v-bind="timeAttrs()" datetime="PT0S">{{ initialText }}</time>
  </Text>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Timer/Timer.tsx（274 行）

/**
 * @file Timer.vue
 * @input props：startTime / format / type / size / color / weight + BaseProps（xstyle/className/style）
 * @output 语义 <time> 包裹在 Text 中；时长文本与 ISO 8601 duration 由命令式 DOM 更新
 *   （官方「不触发 React 每次 tick 重渲染」的语义在 Vue 中同样以直接写 DOM 表达）
 * @position 活跃操作的已用时展示；由 Content 类组件使用。
 *
 * 本地化：locale 走共享 `useLocale()`（无 Provider 时 'en'），与官方一致；
 * 时长单位由 `Intl` 按 locale 格式化。
 */

import {computed, normalizeStyle, onBeforeUnmount, onMounted, ref, useAttrs, watch, type CSSProperties} from 'vue';
import {cx, themeProps, toStyle, type ClassInput} from '../../utils';
import {Text} from '../Text';
import {useLocale} from '../../i18n';
import type {TimerFormat, TimerProps} from './Timer.types';
import {formatElapsedDuration} from './Timer.format';

defineOptions({name: 'AstryxTimer', inheritAttrs: false});

const props = withDefaults(defineProps<TimerProps>(), {
  format: 'elapsed',
  type: 'supporting',
  color: 'secondary',
});

// 官方 `const locale = useLocale();`（Provider 感知；无 Provider 时 'en'）。
const locale = useLocale();

const ONE_SECOND_MS = 1000;
const ONE_MINUTE_MS = 60 * ONE_SECOND_MS;
const ONE_HOUR_SECONDS = 60 * 60;
const MAX_TIMEOUT_MS = 2_147_483_647;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function resolveFormat(format: TimerFormat): TimerFormat {
  return format === 'clock' ? 'clock' : 'elapsed';
}

function getElapsedMilliseconds(now: number, startTime: number): number {
  return Math.max(0, now - startTime);
}

interface TimerPresentation {
  dateTime: string;
  text: string;
}

/** 官方 getPresentation：elapsed / clock 两种呈现。 */
function getPresentation(
  elapsedMilliseconds: number,
  format: TimerFormat,
  locale: string,
): TimerPresentation {
  const elapsedSeconds = Math.floor(elapsedMilliseconds / ONE_SECOND_MS);

  if (format === 'clock') {
    const hours = Math.floor(elapsedSeconds / ONE_HOUR_SECONDS);
    const minutes = Math.floor((elapsedSeconds % ONE_HOUR_SECONDS) / 60);
    const seconds = elapsedSeconds % 60;
    return {
      dateTime: `PT${elapsedSeconds}S`,
      text:
        hours > 0
          ? `${String(hours)}:${pad(minutes)}:${pad(seconds)}`
          : `${String(minutes)}:${pad(seconds)}`,
    };
  }

  if (elapsedSeconds < 60) {
    return {
      dateTime: `PT${elapsedSeconds}S`,
      text: formatElapsedDuration(locale, [['second', elapsedSeconds]]),
    };
  }

  const totalMinutes = Math.floor(elapsedSeconds / 60);
  if (totalMinutes < 60) {
    return {
      dateTime: `PT${elapsedSeconds}S`,
      text: formatElapsedDuration(locale, [
        ['minute', totalMinutes],
        ['second', elapsedSeconds % 60],
      ]),
    };
  }

  const representedSeconds = totalMinutes * 60;
  return {
    dateTime: `PT${representedSeconds}S`,
    text: formatElapsedDuration(locale, [
      ['hour', Math.floor(totalMinutes / 60)],
      ['minute', totalMinutes % 60],
    ]),
  };
}

function getMillisecondsUntilNextChange(
  now: number,
  startTime: number,
  elapsedMilliseconds: number,
  format: TimerFormat,
): number {
  if (now < startTime) {
    return Math.min(startTime - now + ONE_SECOND_MS, MAX_TIMEOUT_MS);
  }

  const precision =
    format === 'elapsed' &&
    elapsedMilliseconds >= ONE_HOUR_SECONDS * ONE_SECOND_MS
      ? ONE_MINUTE_MS
      : ONE_SECOND_MS;
  return precision - (elapsedMilliseconds % precision);
}

const attrs = useAttrs();

function timeAttrs() {
  return Object.fromEntries(Object.entries(attrs).filter(([key]) =>
    key !== 'class' && key !== 'style' && key.toLowerCase() !== 'datetime',
  ));
}

const resolvedFormat = computed(() => resolveFormat(props.format));

/** SSR 与首帧 client render 的初始文本：官方 `getPresentation(0, …)`。 */
const initialText = getPresentation(0, resolvedFormat.value, locale.value).text;

/** 根 Text 上的稳定类：主题契约 `themeProps('timer')` + 调用方 className/class。 */
const timerClass = () => cx(themeProps('timer').class, props.className, attrs.class as ClassInput);

/** 官方 style 作用于 Text 包裹层；Vue 侧 class/style attr 与 className/style prop 等价合并。 */
const timerStyle = () => toStyle(props.style, normalizeStyle(attrs.style) as CSSProperties | undefined);

const timerEl = ref<HTMLTimeElement | null>(null);
defineExpose({el: timerEl});
// 官方 mountTime：useState(() => Date.now()) —— 在 setup 阶段取一次。
const mountTime = Date.now();
let timeoutID: ReturnType<typeof setTimeout> | undefined;

function clearScheduled(): void {
  if (timeoutID !== undefined) {
    clearTimeout(timeoutID);
    timeoutID = undefined;
  }
}

/** 官方 useEffect(tick, [mountTime, resolvedFormat, startTime, locale])。 */
function startTicking(): void {
  clearScheduled();
  const resolvedStartTime =
    props.startTime !== undefined && Number.isFinite(props.startTime)
      ? props.startTime
      : mountTime;
  let previousDateTime: string | undefined;
  let previousText: string | undefined;

  const tick = () => {
    const now = Date.now();
    const elapsedMilliseconds = getElapsedMilliseconds(now, resolvedStartTime);
    const presentation = getPresentation(
      elapsedMilliseconds,
      resolvedFormat.value,
      locale.value,
    );
    const node = timerEl.value;

    if (node != null) {
      if (presentation.text !== previousText) {
        node.textContent = presentation.text;
        previousText = presentation.text;
      }
      if (presentation.dateTime !== previousDateTime) {
        node.dateTime = presentation.dateTime;
        previousDateTime = presentation.dateTime;
      }
    }

    timeoutID = setTimeout(
      tick,
      getMillisecondsUntilNextChange(
        now,
        resolvedStartTime,
        elapsedMilliseconds,
        resolvedFormat.value,
      ),
    );
  };

  tick();
}

onMounted(startTicking);
onBeforeUnmount(clearScheduled);

// Match the source effect when a new start, format, or locale changes presentation.
watch([resolvedFormat, () => props.startTime, locale], startTicking, {flush: 'post'});
</script>

<style>
@layer astryx-base {
  /* 官方 Timer.tsx styles.time（<time> 重置为继承排版）。
     官方把该样式作为 StyleX 类挂在 <time> 上；Vue 版的 <time> 由 Text 包裹且不带
     内部类，因此用根稳定类下的元素选择器命中真实 DOM（与官方声明的元素一一对应；
     2026-11 W8 修：此前选择器 .astryx-timer__time 无任何 DOM 命中，font-variant-numeric
     等声明未生效）。 */
  .astryx-timer time {
    color: inherit;
    display: inline;
    font-family: inherit;
    font-size: inherit;
    font-style: normal;
    font-variant-numeric: tabular-nums;
    font-weight: inherit;
    line-height: inherit;
  }
}
</style>

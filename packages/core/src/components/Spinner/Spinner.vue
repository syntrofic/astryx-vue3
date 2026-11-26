<template>
  
  <div v-if="hasLabel" ref="rootEl" v-bind="wrapperProps" :data-testid="getDataTestId(props)">
    <span
      v-bind="innerProps"
      role="progressbar"
      :aria-label="namedByVisibleLabel ? undefined : resolvedAriaLabel"
      :aria-labelledby="namedByVisibleLabel ? labelId : undefined">
      <component v-if="ThemeSpinner" :is="ThemeSpinner" state="busy" class="astryx-spinner__theme-spinner" />
      <template v-else>
        <svg width="0" height="0" aria-hidden="true" class="astryx-spinner__ring">
          <circle
            cx="50%"
            cy="50%"
            :r="diameter / 2"
            :stroke-width="border"
            class="astryx-spinner__circle astryx-spinner__track" />
        </svg>
        <span aria-hidden="true" :ref="setRotor" :class="spinnerRotorStyles.turn">
          <svg :width="frameSize" :height="frameSize" class="astryx-spinner__ring">
            <circle
              cx="50%"
              cy="50%"
              :r="diameter / 2"
              :stroke-width="border"
              :stroke-dasharray="dashArray"
              class="astryx-spinner__circle astryx-spinner__arc" />
          </svg>
        </span>
      </template>
    </span>
    <Text v-if="typeof label === 'string'" :id="labelId" type="body" weight="bold">{{ label }}</Text>
    <slot v-else name="label"><RichLabel /></slot>
  </div>

  
  <span
    v-else
    ref="rootEl"
    v-bind="rootProps"
    :data-testid="getDataTestId(props)">
    <component v-if="ThemeSpinner" :is="ThemeSpinner" state="busy" class="astryx-spinner__theme-spinner" />
    <template v-else>
      <svg width="0" height="0" aria-hidden="true" class="astryx-spinner__ring">
        <circle
          cx="50%"
          cy="50%"
          :r="diameter / 2"
          :stroke-width="border"
          class="astryx-spinner__circle astryx-spinner__track" />
      </svg>
      <span aria-hidden="true" :ref="setRotor" :class="spinnerRotorStyles.turn">
        <svg :width="frameSize" :height="frameSize" class="astryx-spinner__ring">
          <circle
            cx="50%"
            cy="50%"
            :r="diameter / 2"
            :stroke-width="border"
            :stroke-dasharray="dashArray"
            class="astryx-spinner__circle astryx-spinner__arc" />
        </svg>
      </span>
    </template>
  </span>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Spinner/Spinner.tsx（766 行）+ spinnerRotor.ts + index.ts

/**
 * @file Spinner.vue
 * @input props：size / shade / label / aria-label / data-testid / xstyle，以及其余 attrs
 * @output 无限旋转的加载指示器：`role="progressbar"` + `aria-label`（或
 *   `aria-labelledby` 指向可见标签），稳定类 `.astryx-spinner` +
 *   `data-size`/`data-shade` 反射；内联盒尺寸变量 + SVG 轨道/转子
 * @position 核心实现；**被 Button 等组件复用**（见 README/parity 文档的复用接口）
 *
 * 复刻要点：
 * - 官方 `themeProps('spinner', {size, shade})` → 根元素 `data-size`/`data-shade`
 *   （主题依赖这两个属性；`--spinner-*` 公开变量也在此声明）；
 * - 几何：描边环直径/描边宽度来自公开变量，经注册型私有变量落到 `calc()`；
 *   Vue 版把私有变量声明在 `.astryx-spinner__spinner` 类规则里；
 * - 动画：官方 `keyframes rotation`（0 → 36000deg，100 圈一次迭代）逐帧照抄为
 *   `@keyframes spinner-rotation`；reduced-motion 下减速但不停（3s × 100）；
 * - `label` 为字符串时用 Text 组件（官方同款）并通过 `aria-labelledby` 命名；
 * - `useThemeIndicator('spinner')` 允许主题替换环与转子。
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {computed, defineComponent, useAttrs, useId, useSlots, useTemplateRef} from 'vue';
import type {CSSProperties} from 'vue';
import {cx, isRenderable, themeProps, toStyle} from '../../utils';
import {isElement} from '../../composables';
import {useAnnounceRenderedText} from '../../composables/useAnnounceRenderedText';
import type {ClassInput} from '../../utils';
import {Text} from '../Text';
import {useThemeIndicatorComponent} from '../Indicator/indicatorRegistry';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Spinner/Spinner.generated';
import {SPINNER_ARC_FRACTION, spinnerRotorStyles, syncRotationPhase} from './spinnerRotor';
import type {SpinnerProps, SpinnerSize} from './Spinner.types';

registerEnglishFallback(english);

defineOptions({name: 'Spinner', inheritAttrs: false});

// ---------------------------------------------------------------------------
// 官方常量（逐条照抄）
// ---------------------------------------------------------------------------

/**
 * 弧覆盖环的比例（官方 `SPINNER_ARC_FRACTION` = 0.375，135°）。
 * `--spinner-arc-fraction` 为公开可主题化变量。
 */
let stopRotor: (() => void) | undefined;
let currentRotor: Element | null = null;
function setRotor(value: unknown) {
  const rotor = isElement(value) ? value : null;
  if (rotor === currentRotor) return;
  stopRotor?.();
  currentRotor = rotor;
  stopRotor = syncRotationPhase(rotor);
}
const PI = 3.141592653589793;

/** 官方 `SIZES`：环直径与描边宽度（px）。 */
const SIZES: Record<SpinnerSize, {diameter: number; border: number}> = {
  sm: {diameter: 10, border: 2},
  md: {diameter: 14, border: 3},
  lg: {diameter: 18, border: 3},
  xl: {diameter: 28, border: 4},
};

const props = withDefaults(defineProps<SpinnerProps>(), {
  size: 'md',
  shade: 'default',
});

const t = useComponentTranslator();

const attrs = useAttrs();
const slots = useSlots();
const labelId = useId();
const ThemeSpinner = useThemeIndicatorComponent('spinner');

/**
 * 官方 `hasLabel = label != null`；富内容走 `label` 命名插槽。
 *
 * Vue 适配：`label` 的类型含 boolean（VNodeChild），运行时 prop 类型表因此带上
 * Boolean，触发 Vue 的布尔转换——**未传** `label` 时 `props.label` 是 `false`
 * 而非 `undefined`，`false != null` 会让 hasLabel 永真（无标签也渲染 wrapper 分支）。
 * 布尔转换后「未传」与「显式 `:label="false"`」不可区分，只能一并视为缺席；
 * 空字符串同理归入不渲染。这正是官方 `isRenderable` 的语义
 * （"React treats null, undefined, true, false, and '' as empty"），
 * 与 Divider/Banner/MetadataList 的同款适配一致；数字 0 仍然渲染。
 */
const RichLabel = defineComponent({setup: () => () => props.label});
const hasLabel = computed(() => isRenderable(props.label) || slots.label != null);

/** 官方 `SIZES[size]`：几何来源。 */
const geometry = computed(() => SIZES[props.size]);
const diameter = computed(() => geometry.value.diameter);
const frameSize = computed(() => geometry.value.diameter + geometry.value.border * 2);
const border = computed(() => geometry.value.border);

/** 官方 `arcLength` / `circumference - arcLength`：无样式表时的属性默认值。 */
const dashArray = computed(() => {
  const circumference = Math.PI * diameter.value;
  const arcLength = circumference * SPINNER_ARC_FRACTION;
  return `${arcLength} ${circumference - arcLength}`;
});

/**
 * 可见字符串标签且未显式传 `aria-label` → 用 `aria-labelledby` 命名（避免重复播报，
 * WCAG 4.1.2）。官方 `namedByVisibleLabel`。
 */
const namedByVisibleLabel = computed(
  () => hasLabel.value && typeof props.label === 'string' && props.ariaLabel == null,
);

/** 官方 `resolvedAriaLabel`：显式 aria-label > 字符串 label > 本地化兜底。 */
const resolvedAriaLabel = computed(
  () =>
    props.ariaLabel ??
    (typeof props.label === 'string' ? props.label : undefined) ??
    t('@astryx.spinner.loading'),
);

/** 盒尺寸内联样式（官方 `width/height: var(--_spinner-box-size, <size>px)`）。 */
const boxStyle = computed<CSSProperties>(() => ({
  width: `var(--_spinner-box-size, ${frameSize.value}px)`,
  height: `var(--_spinner-box-size, ${frameSize.value}px)`,
}));

/** 调用方 style 可能是字符串（模板属性）；统一成对象后与 xstyle 合并。 */
function normalizeConsumerStyle(value: unknown): CSSProperties | undefined {
  if (value == null) return undefined;
  if (typeof value !== 'string') return value as CSSProperties;
  const parsed: Record<string, string> = {};
  for (const segment of value.split(';')) {
    const colon = segment.indexOf(':');
    if (colon <= 0) continue;
    const prop = segment
      .slice(0, colon)
      .trim()
      .replace(/-([a-z])/g, (_, char: string) => char.toUpperCase());
    const declaration = segment.slice(colon + 1).trim();
    if (prop && declaration) parsed[prop] = declaration;
  }
  return parsed as CSSProperties;
}

/** 官方 `themeProps('spinner', {size, shade})`：稳定类 + data-size/data-shade。 */
const themeData = computed(() => {
  const {class: themeClass, ...data} = themeProps('spinner', {
    size: props.size,
    shade: props.shade,
  });
  return {themeClass, data};
});

/** 合并剩余 attrs（class/style 单独合并，其余原样透传）。 */
function mergeAttrs(): {
  consumerClass: ClassInput;
  consumerStyle: CSSProperties | undefined;
  rest: Record<string, unknown>;
} {
  const {class: consumerClass, style: consumerStyle, ...rest} = attrs;
  return {
    consumerClass: consumerClass as ClassInput,
    consumerStyle: normalizeConsumerStyle(consumerStyle),
    rest,
  };
}

/**
 * 有标签分支的外层 wrapper：主题 target（`data-size`/`data-shade`）+ 布局列，
 * `xstyle` 与调用方 style 按官方顺序合并（xstyle 先，调用方 style 后）。
 */
const wrapperProps = computed<Record<string, unknown>>(() => {
  const {themeClass, data} = themeData.value;
  const {consumerClass, consumerStyle, rest} = mergeAttrs();
  const style = toStyle(props.xstyle, consumerStyle);
  // 官方顺序：`{...restProps}` 在前、`{...mergeProps(themeProps, …)}` 在后——
  // 主题的 data-size/data-shade 永远压过调用方同名属性，其余 attrs 照常透传。
  return {
    ...rest,
    ...data,
    class: cx(themeClass, 'astryx-spinner__wrapper', props.className, consumerClass),
    ...(style !== undefined ? {style} : {}),
  };
});

/** 有标签分支的内层 progressbar span：只有 spinner 布局类 + 盒尺寸内联样式。 */
const innerProps = computed<Record<string, unknown>>(() => ({
  class: 'astryx-spinner__spinner',
  style: boxStyle.value,
}));

/**
 * 无标签分支：单个 span 同时是主题 target 与 progressbar；盒尺寸在调用方 style
 * 之后（官方 `{...style, width, height}`），因此 width/height 覆盖调用方同值。
 */
const rootProps = computed<Record<string, unknown>>(() => {
  const {themeClass, data} = themeData.value;
  const {consumerClass, consumerStyle, rest} = mergeAttrs();
  const style = toStyle(props.xstyle, consumerStyle, boxStyle.value);
  // 官方顺序：role/aria-label 在前，`{...restProps}` 居中（调用方 role 可覆盖
  // progressbar，即 hasShippedSilentRole 的语义），`{...mergeProps(themeProps, …)}`
  // 在最后——主题的 data-size/data-shade 永远压过调用方同名属性。
  return {
    role: 'progressbar',
    'aria-label': resolvedAriaLabel.value,
    ...rest,
    ...data,
    class: cx(themeClass, 'astryx-spinner__spinner', props.className, consumerClass),
    ...(style !== undefined ? {style} : {}),
  };
});
const rootEl = useTemplateRef<HTMLDivElement | HTMLSpanElement>('rootEl');
useAnnounceRenderedText(
  rootEl,
  () => attrs.role == null || attrs.role === 'progressbar',
  '',
  () => ({skipFirstRender: true, fallbackText: resolvedAriaLabel.value}),
);
defineExpose({el: rootEl});
</script>

<style src="./spinnerRotor.css"></style>

<style>
@layer astryx-base {
  /* 主题绘制的 spinner 占据同一尺寸的网格单元。 */
  .astryx-spinner__theme-spinner {
    display: block;
    grid-area: 1 / 1;
    width: 100%;
    height: 100%;
  }

  /* 官方 styles.wrapper：有标签时的列布局。 */
  .astryx-spinner__wrapper {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    gap: var(--spacing-2);
  }

  /* 官方 styles.spinner：网格叠放轨道与转子，并解析公开几何变量。
     私有变量名与官方一致（--_spinner-*），calc() 在其中做算术。 */
  .astryx-spinner__spinner {
    display: inline-grid;
    place-items: center;
    vertical-align: middle;
    --_spinner-ring-diameter: var(--spinner-diameter);
    --_spinner-ring-stroke: var(--spinner-stroke-width);
    --_spinner-box-size: calc(var(--_spinner-ring-diameter) + var(--_spinner-ring-stroke) * 2);
    flex-shrink: 0;
  }

  /* 官方 styles.ring：两个 SVG 共用一格，尺寸跟随组合后的盒变量。 */
  .astryx-spinner__ring {
    backface-visibility: hidden;
    display: block;
    grid-area: 1 / 1;
    width: var(--_spinner-box-size);
    height: var(--_spinner-box-size);
    overflow: visible;
  }

  /* 官方 styles.rotor：转子的尺寸 = 环的盒尺寸，绕环中心旋转。 */
  .astryx-spinner__rotor {
    display: block;
    grid-area: 1 / 1;
    width: var(--_spinner-box-size);
    height: var(--_spinner-box-size);
  }

  /* 官方 styles.circle：r / stroke-width 交给 CSS 变量（主题可改）。 */
  .astryx-spinner__circle {
    fill: none;
    transform-box: fill-box;
    transform-origin: center;
    stroke-linecap: round;
    r: calc(var(--_spinner-ring-diameter) / 2);
    stroke-width: var(--_spinner-ring-stroke);
  }

  /* 官方 styles.arc：弧的颜色与 dash 组合（保持同样的弧比例）。 */
  .astryx-spinner__arc {
    stroke: var(--spinner-color);
    transform: rotate(-90deg);
    stroke-dasharray: calc(var(--_spinner-ring-diameter) * 3.141592653589793 * var(--spinner-arc-fraction)) calc(var(--_spinner-ring-diameter) * 3.141592653589793 * (1 - var(--spinner-arc-fraction)));
  }

  .astryx-spinner__track {
    stroke: var(--spinner-track-color);
  }

  /* 官方 sizeStyles：每个尺寸在主题 target 上声明公开几何变量。 */
  .astryx-spinner[data-size='sm'] {
    --spinner-diameter: 10px;
    --spinner-stroke-width: 2px;
    --spinner-arc-fraction: 0.375;
  }

  .astryx-spinner[data-size='md'] {
    --spinner-diameter: 14px;
    --spinner-stroke-width: 3px;
    --spinner-arc-fraction: 0.375;
  }

  .astryx-spinner[data-size='lg'] {
    --spinner-diameter: 18px;
    --spinner-stroke-width: 3px;
    --spinner-arc-fraction: 0.375;
  }

  .astryx-spinner[data-size='xl'] {
    --spinner-diameter: 28px;
    --spinner-stroke-width: 4px;
    --spinner-arc-fraction: 0.375;
  }

  /* 官方 shadeStyles：颜色变量（任何颜色写法都可用，含 var()/color-mix()/currentColor）。 */
  .astryx-spinner[data-shade='default'] {
    --spinner-color: var(--color-accent);
    --spinner-track-color: var(--color-track);
  }

  .astryx-spinner[data-shade='subtle'] {
    --spinner-color: var(--color-text-secondary);
    --spinner-track-color: var(--color-track);
  }

  .astryx-spinner[data-shade='onMedia'] {
    --spinner-color: var(--color-on-dark);
    --spinner-track-color: var(--color-on-dark);
  }

  .astryx-spinner[data-shade='inherit'] {
    --spinner-color: currentColor;
    --spinner-track-color: currentColor;
  }

  /* 官方 trackOpacityStyles：轨道透明度按 shade 合成（77/255 = 0x4D）。 */
  .astryx-spinner[data-shade='default'] .astryx-spinner__track,
  .astryx-spinner[data-shade='subtle'] .astryx-spinner__track {
    stroke-opacity: 1;
  }

  .astryx-spinner[data-shade='onMedia'] .astryx-spinner__track {
    stroke-opacity: 0.30196078431372547;
  }

  .astryx-spinner[data-shade='inherit'] .astryx-spinner__track {
    stroke-opacity: 0.3;
  }


}
</style>

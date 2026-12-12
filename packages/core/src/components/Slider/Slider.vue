<template>
  <Field v-bind="fieldProps">
    <div v-bind="rowTheme" :class="rowClasses">
      <!-- 禁用状态不提交值（官方 spec:AST-085 FR3）：隐藏 input 只在启用时渲染。 -->
      <template v-if="htmlName != null && !isDisabled">
        <input
          v-for="(hiddenValue, hiddenIndex) in values"
          :key="hiddenIndex === 0 ? 'start' : 'end'"
          type="hidden"
          :name="htmlName"
          :value="String(hiddenValue)" />
      </template>

      <div
        :ref="setControlEl"
        v-bind="controlAttrs"
        @pointerdown="onControlPointerDown"
        @pointermove="onControlPointerMove"
        @pointerup="onControlPointerUp"
        @pointercancel="onControlPointerCancel"
        @mouseenter="onControlMouseEnter"
        @mouseleave="onControlMouseLeave"
        @focusin="onControlFocusIn"
        @focusout="onControlFocusOut">
        <div class="astryx-slider__travel-box">
          <!-- 背景轨道 -->
          <div
            aria-hidden="true"
            v-bind="trackTheme"
            class="astryx-slider__track"
            :class="trackClasses"
            :style="verticalCenterStyle" />

          <!-- 填充范围：全长条 + 两个裁剪层，只靠 translate 移动 -->
          <div
            aria-hidden="true"
            class="astryx-slider__fill-clip"
            :class="fillClipClasses"
            :style="verticalCenterStyle">
            <div ref="fillMoverEl" class="astryx-slider__fill-mover" :class="fillMoverClasses" :style="fillStyle">
              <div ref="fillEl" class="astryx-slider__filled" :class="filledClasses" :style="fillStyle" />
            </div>
          </div>

          <!-- 刻度 -->
          <div v-if="marks" aria-hidden="true" class="astryx-slider__marks" :class="marksContainerClasses">
            <div v-for="mark in marks" :key="mark.value">
              <div
                data-testid="slider-mark"
                :data-mark-value="mark.value"
                class="astryx-slider__mark"
                :class="markClasses(mark.value)"
                :style="markStyle(mark.value)" />
              <span
                v-if="mark.label"
                data-testid="slider-mark-label"
                :data-mark-value="mark.value"
                class="astryx-slider__mark-label"
                :class="markLabelClasses"
                :style="markStyle(mark.value)">
                {{ mark.label }}
              </span>
            </div>
          </div>

          <!-- thumbs（+ 值 tooltip 的锚点与浮层） -->
          <template v-for="(thumbValue, thumbIndex) in values" :key="thumbIndex">
            <span
              v-if="useValueTooltip"
              :ref="anchorRefSet(thumbIndex)"
              aria-hidden="true"
              class="astryx-slider__value-anchor"
              :class="valueAnchorClasses"
              :style="anchorStyle(thumbIndex)" />
            <div
              :ref="thumbRefSet(thumbIndex)"
              v-bind="thumbAttrs(thumbIndex, thumbValue)"
              @keydown="onThumbKeyDown(thumbIndex, $event)"
              @focus="onThumbFocus(thumbIndex, $event)"
              @blur="onThumbBlur(thumbIndex, $event)"
              @mouseenter="onThumbMouseEnter(thumbIndex, $event)"
              @mouseleave="onThumbMouseLeave(thumbIndex)" />
            <!-- 官方 useTooltip 参数：delay 0 / hideDelay 0（→100ms hover 桥接）；
                 受控 isOpen 下计时由 Slider 状态机执行，见 docs/parity/Slider.md 偏差 #2。 -->
            <Tooltip
              v-if="useValueTooltip"
              :id="ids.valueTooltipIds(thumbIndex)"
              :is-open="isValueTooltipOpen(thumbIndex)"
              :anchor="anchorEls[thumbIndex] ?? null"
              :placement="tooltipPlacement"
              alignment="center"
              :delay="0"
              :hide-delay="0"
              focus-trigger="always"
              :content="formatValueText(thumbValue)">
              <template #content>{{ formatValueText(thumbValue) }}</template>
            </Tooltip>
          </template>
        </div>
      </div>

      <span v-if="valueDisplay === 'text'" class="astryx-slider__text-value" :style="{'--_slider-value-reserve': reservedTextSize}">{{ textDisplay }}</span>
    </div>

    <VisuallyHidden v-if="conveysRequired" :id="ids.requiredID">{{ t('@astryx.slider.required') }}</VisuallyHidden>
    <Tooltip
      v-if="showsDisabledMessage"
      :id="ids.disabledMessageID"
      :is-open="isDisabledTooltipOpen"
      :anchor="controlEl"
      placement="above"
      alignment="center"
      focus-trigger="always"
      :content="disabledMessage">
      <template #content>{{ disabledMessage }}</template>
    </Tooltip>
  </Field>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Slider/Slider.tsx（1930 行）

/**
 * @file Slider.vue
 * @input props（见 Slider.types.ts）；slots：无（label/description 走 props）
 * @output 官方 Astryx Slider 的 Vue 版：Field 外壳 + 轨道/填充/刻度/thumb +
 *   键盘 + 指针拖动 + 值 tooltip（tooltip / text / none）
 * @position Tier 3 表单控件；与官方同构的 DOM（L2 parity）与声明级样式（L3）。
 *
 * 关键行为（逐条对齐官方源码）：
 * - 单值 / 范围值：`value` 为 number 或 [number, number]；范围模式渲染
 *   `role="group"` 容器 + 两个 `role="slider"` thumb（aria-label = Minimum value /
 *   Maximum value），group 用 `aria-labelledby` 引用 Field 标签。
 * - 单值模式：thumb 自己拿 `aria-labelledby`（label id + 调用方 aria-labelledby）、
 *   调用方 base props（`data-*` / 原生事件 / id）。
 * - `aria-valuemin/max/now/valuetext` 与移动钳制完全一致：范围模式的 min/max 会按
 *   `minStepsBetweenThumbs * step` 收紧到兄弟 thumb 的可达边界。
 * - 键盘：方向键（水平方向随 RTL 翻转箭头语义）、Home/End（到边界、不吸附 step）、
 *   PageUp/PageDown（±10 步）、Shift 等纯修饰键不恢复焦点环、每次键盘操作都
 *   触发 changeEnd。
 * - 受控 / 非受控：`value` 提供即受控；Vue 增补 `defaultValue` 非受控 + `update:value`
 *   （支持 v-model:value）。官方是受控-only，见 README 的增补说明。
 * - 指针拖动：鼠标轨道即时设值；共享手势处理 thumb 与触摸轨道。
 *   触控/笔通过共享手势宿主和 UISlider 控制器处理命中、点按与释放。
 *
 * 官方 DOM（SSR 逐节点一致）：
 * - Field 根 → label span → `.astryx-slider[data-orientation][data-disabled]` →
 *   可选隐藏 input → `.astryx-slider-control[data-orientation][data-disabled]`
 *   （范围模式 role="group" + aria-labelledby）→ travel box → 轨道/填充/刻度/
 *   每个 thumb（+ 值 tooltip 锚点 span + 惰性 `<template>` 哨兵）。
 * - 值 tooltip 是官方 useTooltip + Layer 的惰性层：关闭态只输出 `<template>`，
 *   thumb 的 `aria-describedby` 指向该层的（悬空）id。
 * - 值 tooltip 状态机（hover delay 0 / 离开 100ms 桥接 / focus 显示与移出关闭 /
 *   拖拽强制显示 / 释放延迟隐藏 / 外部按下与 Escape 关闭）落在 Slider 内，
 *   用受控 `Tooltip :is-open` 驱动；原因见「值 tooltip 状态机」小节。
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {
  computed,
  onBeforeUnmount,
  onScopeDispose,
  ref,
  shallowRef,
  useAttrs,
  watch,
  type CSSProperties,
  type ComponentPublicInstance,
} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import {withholdCallerHandlers} from '../../utils/disabledInteraction';
import {joinAriaIDs as joinAriaIds} from '../../utils/inputAria';
import {useInteractionModalityTracking} from '../../utils/interactionModality';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Slider/Slider.generated';
import {Field, useFieldInputStyling, useResolvedRequired} from '../Field';
import {Tooltip} from '../Tooltip';
import {VisuallyHidden} from '../VisuallyHidden';
import {getGestureHost} from '../../composables/gestures/useGestureHost';
import {isRtlElement} from '../../composables/isRtlElement';
import {SliderTouchController, type SliderTouchModel} from './sliderTouchController';
import type {SliderComponentProps, SliderValue} from './Slider.types';
import {
  THUMB_HIT_TARGET,
  THUMB_SIZE,
  clamp,
  getPercent,
  insetPosition,
  isPrimaryClick,
  snapToStep,
  travelFraction,
  useSliderIds,
  useSliderTouchPresentation,
} from './Slider.support';

registerEnglishFallback(english);
defineOptions({name: 'AstryxSlider', inheritAttrs: false});

const props = withDefaults(defineProps<SliderComponentProps>(), {
  // Boolean props 必须给默认值，避免 Vue 把缺省转成 false。
  isLabelHidden: false,
  isDisabled: false,
  isOptional: false,
  isRequired: false,
  min: 0,
  max: 100,
  step: 1,
  orientation: 'horizontal',
  valueDisplay: 'tooltip',
  value: undefined,
  defaultValue: undefined,
  marks: undefined,
  minStepsBetweenThumbs: undefined,
  status: undefined,
});

const emit = defineEmits<{
  /** 官方 `onChange(value)`。 */
  change: [value: SliderValue];
  /** 官方 `onChangeEnd(value)`。 */
  changeEnd: [value: SliderValue];
  /** `v-model:value` 支持。 */
  'update:value': [value: SliderValue];
}>();

const attrs = useAttrs();
const t = useComponentTranslator();

// =============================================================================
// Value model（受控 / 非受控）
// =============================================================================

const isControlled = computed(() => props.value !== undefined);
const internalValue = ref<SliderValue | undefined>(props.defaultValue);

watch(
  () => props.defaultValue,
  next => {
    if (!isControlled.value) {
      internalValue.value = next;
    }
  },
);

/** 当前生效的原始值（受控取 prop，非受控取内部状态，都没有时退回 min）。 */
const rawValue = computed<SliderValue | undefined>(() =>
  isControlled.value ? props.value : internalValue.value,
);

const isRange = computed(() => Array.isArray(rawValue.value));

const rawValues = computed<number[]>(() => {
  const value = rawValue.value;
  if (Array.isArray(value)) {
    return value as number[];
  }
  if (typeof value === 'number') {
    return [value];
  }
  return [props.min];
});

/** 钳制到 [min, max] 的展示值（官方 useMemo）。 */
const values = computed<number[]>(() =>
  rawValues.value.map(value => clamp(value, props.min, props.max)),
);

const isHorizontal = computed(() => props.orientation === 'horizontal');
const isDisabled = computed(() => props.isDisabled);

const minStepsBetweenThumbs = computed(() =>
  isRange.value
    ? (props as {minStepsBetweenThumbs?: number}).minStepsBetweenThumbs ?? 0
    : 0,
);

const showsDisabledMessage = computed(
  () => props.isDisabled && Boolean(props.disabledMessage),
);
const useValueTooltip = computed(
  () => props.valueDisplay === 'tooltip' && !showsDisabledMessage.value,
);

const conveysRequired = useResolvedRequired({
  isRequired: () => props.isRequired,
  isOptional: () => props.isOptional,
});

const formatValueText = (value: number): string =>
  props.formatValue ? props.formatValue(value) : String(value);

const emitValue = (next: SliderValue): void => {
  if (!isControlled.value) {
    internalValue.value = next;
  }
  // 官方 `onChange(value)`：emit 经 vnode props 找到调用方的
  // `onChange`（prop 或 @change 监听）并调用，无需再手动 props.onChange。
  emit('change', next);
  emit('update:value', next);
};

/**
 * 应用一次值变更（官方 updateValue）：吸附 step（Home/End 传 snap=false）、
 * 钳制 [min,max]、范围模式按 minStepsBetweenThumbs 收紧、再发 onChange。
 */
const updateValue = (
  thumbIndex: number,
  newValue: number,
  snap = true,
  from: readonly number[] = values.value,
): void => {
  if (props.isDisabled) {
    return;
  }
  const clamped = clamp(
    snap ? snapToStep(newValue, props.min, props.step) : newValue,
    props.min,
    props.max,
  );
  if (isRange.value) {
    const currentValues = [...from] as [number, number];
    currentValues[thumbIndex] = clamped;
    const minGap = minStepsBetweenThumbs.value * props.step;
    if (thumbIndex === 0) {
      currentValues[0] = Math.min(currentValues[0], currentValues[1] - minGap);
    } else {
      currentValues[1] = Math.max(currentValues[1], currentValues[0] + minGap);
    }
    currentValues[0] = clamp(currentValues[0], props.min, props.max);
    currentValues[1] = clamp(currentValues[1], props.min, props.max);
    emitValue(currentValues);
  } else {
    emitValue(clamped);
  }
};

/** 交互结束（官方 fireChangeEnd）：范围模式传 [lower, upper]，单值传 number。 */
const fireChangeEnd = (newValues?: readonly number[]): void => {
  const currentValues = newValues ?? values.value;
  // 官方 `onChangeEnd(value)`：同上，emit 经 vnode props 调用 `onChangeEnd`。
  const settled: SliderValue = isRange.value
    ? [currentValues[0], currentValues[1]] as [number, number]
    : currentValues[0] as number;
  emit('changeEnd', settled);
};

// =============================================================================
// ids / aria 连线（官方 useId 顺序）
// =============================================================================

const ids = useSliderIds(props.id);

const callerLabelledBy = computed(
  () => attrs['aria-labelledby'] as string | undefined,
);
const callerDescribedBy = computed(
  () => attrs['aria-describedby'] as string | undefined,
);

const singleLabelledBy = computed(() =>
  joinAriaIds(ids.labelID, callerLabelledBy.value),
);

/** 官方 describedByParts：description → status message → required → disabled 原因。 */
const ariaDescribedBy = computed<string | undefined>(() => {
  const parts: string[] = [];
  if (props.description) {
    parts.push(ids.descriptionID);
  }
  if (props.status?.message) {
    parts.push(ids.statusMessageID);
  }
  if (conveysRequired.value) {
    parts.push(ids.requiredID);
  }
  if (showsDisabledMessage.value) {
    parts.push(ids.disabledMessageID);
  }
  return parts.length > 0 ? parts.join(' ') : undefined;
});

const thumbDescribedBy = (thumbIndex: number): string | undefined =>
  joinAriaIds(
    !isRange.value ? callerDescribedBy.value : undefined,
    ariaDescribedBy.value,
    useValueTooltip.value ? ids.valueTooltipIds(thumbIndex) : undefined,
  );

// =============================================================================
// Field / 容器 props（官方 useFieldInputStyling 的 container 语义）
// =============================================================================

const fieldProps = computed(() => ({
  label: props.label,
  isLabelHidden: props.isLabelHidden,
  description: props.description,
  inputID: ids.id,
  labelID: ids.labelID,
  isGroupLabel: true,
  descriptionID: props.description ? ids.descriptionID : undefined,
  isOptional: props.isOptional,
  isRequired: props.isRequired,
  isDisabled: props.isDisabled,
  status: props.status
    ? {
        type: props.status.type,
        message: props.status.message,
        messageID: props.status.message ? ids.statusMessageID : undefined,
      }
    : undefined,
  labelTooltip: props.labelTooltip,
  statusVariant: 'detached' as const,
  width: props.width,
  xstyle: container.value.xstyle,
  class: container.value.className,
  style: container.value.style,
}));

/**
 * container* 样式只在 Field 盒渲染时生效（InputGroup 内 / horizontal-labels
 * FormLayout 下没有 Field 盒）。与官方 useFieldInputStyling 一致。
 */
const {hasFieldBox} = useFieldInputStyling('Slider', {}, {
  containerXstyle: props.containerXstyle,
  containerClassName: props.containerClassName,
  containerStyle: props.containerStyle,
});

const container = computed(() => ({
  xstyle: hasFieldBox.value ? props.containerXstyle : undefined,
  className: hasFieldBox.value ? props.containerClassName : undefined,
  style: hasFieldBox.value ? (props.containerStyle as CSSProperties | undefined) : undefined,
}));

// =============================================================================
// 调用方 attrs（官方 useFieldInputStyling 的 rest + withholdCallerHandlers）
// =============================================================================

/** 去掉根样式（Field-composed 输入禁止）后的调用方 base props。 */
const callerProps = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class' || key === 'style' || key === 'xstyle') {
      continue;
    }
    out[key] = value;
  }
  out['data-testid'] = getDataTestId(props);
  return out;
});

/** 禁用时丢弃除 focus / blur 外的调用方事件（官方 withholdCallerHandlers）。 */
const withheldCallerProps = computed(() =>
  withholdCallerHandlers(callerProps.value, props.isDisabled),
);

/** 事件名 → attrs 里的处理函数（兼容 Vue 模板 `onKeydown` 与 React 风格 `onKeyDown`）。 */
const REACT_HANDLER_NAMES: Readonly<Record<string, string>> = {
  keydown: 'onKeyDown',
  focus: 'onFocus',
  blur: 'onBlur',
  pointerdown: 'onPointerDown',
  pointermove: 'onPointerMove',
  pointerup: 'onPointerUp',
  pointercancel: 'onPointerCancel',
};

function pickHandler(
  eventName: string,
): ((event: Event) => void) | undefined {
  const camelKey = `on${eventName.charAt(0).toUpperCase()}${eventName.slice(1)}`;
  const reactKey = REACT_HANDLER_NAMES[eventName];
  const handler =
    (reactKey != null ? attrs[reactKey] : undefined) ??
    attrs[camelKey] ??
    attrs[`on${eventName}`];
  return typeof handler === 'function'
    ? (handler as (event: Event) => void)
    : undefined;
}

/** attrs 中该事件的处理函数（用于「官方显式组合」的 own → caller 顺序）。 */
function callerHandler(
  eventName: string,
  withholdWhenDisabled: boolean,
): ((event: Event) => void) | undefined {
  if (withholdWhenDisabled && props.isDisabled) {
    return undefined;
  }
  return pickHandler(eventName);
}

const HANDLED_EVENTS = new Set([
  'keydown',
  'focus',
  'blur',
  'pointerdown',
  'pointermove',
  'pointerup',
  'pointercancel',
]);

function isHandledEventKey(key: string, handled: ReadonlySet<string>): boolean {
  if (!/^on[A-Za-z]/.test(key)) {
    return false;
  }
  return handled.has(key.slice(2).toLowerCase());
}

function omitEventKeys(
  source: Record<string, unknown>,
  handled: ReadonlySet<string>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(source)) {
    if (isHandledEventKey(key, handled)) {
      continue;
    }
    out[key] = value;
  }
  return out;
}

/** 单值模式：base props 落到 thumb（官方 `{...(!isRange ? callerProps : undefined)}`）。 */
const singleThumbCallerProps = computed<Record<string, unknown>>(() =>
  isRange.value
    ? {}
    : omitEventKeys(withheldCallerProps.value, HANDLED_EVENTS),
);

/** 范围模式：base props 落到 role="group" 的 control（指针事件由本组件组合）。 */
const rangeControlCallerProps = computed<Record<string, unknown>>(() => {
  if (!isRange.value) {
    return {};
  }
  const out = omitEventKeys(withheldCallerProps.value, HANDLED_EVENTS);
  out.role = 'group';
  out['aria-labelledby'] = joinAriaIds(ids.labelID, callerLabelledBy.value);
  out['aria-describedby'] = callerDescribedBy.value;
  const keyDownHandler = callerHandler('keydown', true);
  if (keyDownHandler != null) {
    out.onKeyDown = keyDownHandler;
  }
  return out;
});

// =============================================================================
// 主题反射（themeProps）与布局类
// =============================================================================

const disabledThemeValue = computed(() =>
  props.isDisabled ? ('disabled' as const) : null,
);

const rowTheme = computed(() =>
  themeProps('slider', {
    orientation: props.orientation,
    disabled: disabledThemeValue.value,
  }),
);
const controlTheme = computed(() =>
  themeProps('slider-control', {
    orientation: props.orientation,
    disabled: disabledThemeValue.value,
  }),
);
const trackTheme = computed(() =>
  themeProps('slider-track', {orientation: props.orientation}),
);
const thumbTheme = computed(() =>
  themeProps('slider-thumb', {
    orientation: props.orientation,
    disabled: disabledThemeValue.value,
  }),
);

const hasMarkLabels = computed(
  () =>
    isHorizontal.value &&
    props.marks?.some(mark => Boolean(mark.label)) === true,
);

const rowClasses = computed(() =>
  cx('astryx-slider__row', hasMarkLabels.value && 'astryx-slider__row--mark-labels'),
);

const controlClasses = computed(() => [
  'astryx-slider__control',
  `astryx-slider__control--${props.orientation}`,
  props.isDisabled && 'astryx-slider__control--disabled',
  props.controlClassName,
]);

const controlStyle = computed(() =>
  toStyle(props.controlXstyle, props.controlStyle),
);

/** control 元素的完整绑定：范围模式 base props + themeProps + 内部类 + 控件样式。 */
const controlAttrs = computed<Record<string, unknown>>(() => ({
  ...rangeControlCallerProps.value,
  ...controlTheme.value,
  class: [controlTheme.value.class, ...controlClasses.value],
  style: controlStyle.value,
}));

const trackClasses = computed(() => [
  `astryx-slider__track--${props.orientation}`,
]);

const fillClipClasses = computed(() => [
  `astryx-slider__fill-clip--${props.orientation}`,
]);

const fillMoverClasses = computed(() => [
  isRange.value && `astryx-slider__fill-mover--range-${props.orientation}`,
  isRange.value && `astryx-slider__fill-mover--range-start-${props.orientation}`,
]);

const filledClasses = computed(() => [
  `astryx-slider__filled--${props.orientation}`,
  `astryx-slider__filled--${isRange.value ? 'range' : 'single'}-${props.orientation}`,
]);

const marksContainerClasses = computed(() => [
  `astryx-slider__marks--${props.orientation}`,
]);

const markLabelClasses = computed(() => [
  `astryx-slider__mark-label--${props.orientation}`,
]);

const valueAnchorClasses = computed(() => [
  `astryx-slider__value-anchor--${props.orientation}`,
]);

const reservedTextSize = computed(() => {
  const {min, max, step} = props;
  const count = step > 0 ? Math.floor((max - min) / step) : 0;
  const shown = count <= 200
    ? Array.from({length: count + 1}, (_, i) => min + i * step)
    : [min, min + step, max - step];
  const length = Math.max(formatValueText(max).length, ...shown.map(value =>
    formatValueText(clamp(snapToStep(value, min, step), min, max)).length));
  const longest = '0'.repeat(length);
  const reserved = isRange.value
    ? t('@astryx.slider.rangeValue', {start: longest, end: longest}) : longest;
  return (reserved.length + 1) + 'ch';
});

const textDisplay = computed(() => isRange.value
  ? t('@astryx.slider.rangeValue', {
    start: formatValueText(values.value[0] as number), end: formatValueText(values.value[1] as number),
  }) : formatValueText(values.value[0] as number));

// =============================================================================
// 动态值（官方内联 style / CSS 变量，ADR-4 与 parity:dom 的 @style 判据）
// =============================================================================

const progressValue = (thumbIndex: number): string =>
  String(getPercent(values.value[thumbIndex] as number, props.min, props.max) / 100);

const heldAnchors = shallowRef(new Map<number, number>());
const anchorStyle = (thumbIndex: number): CSSProperties => ({
  '--_slider-progress': heldAnchors.value.get(thumbIndex) ?? progressValue(thumbIndex),
}) as CSSProperties;

const fillStart = computed(() =>
  isRange.value
    ? getPercent(values.value[0] as number, props.min, props.max) / 100
    : 0,
);
const fillEnd = computed(
  () =>
    getPercent(values.value[isRange.value ? 1 : 0] as number, props.min, props.max) /
    100,
);

const fillStyle = computed<CSSProperties>(
  () =>
    ({
      ['--_slider-fill-start']: String(fillStart.value),
      ['--_slider-fill-end']: String(fillEnd.value),
    }) as CSSProperties,
);

/** 官方 rtlStyles.centerInline('0px') 编译成「类 + 内联变量」（垂直轨道/裁剪层）。 */
const verticalCenterStyle = computed<CSSProperties | undefined>(() =>
  isHorizontal.value
    ? undefined
    : ({['--x-transform']: 'translate(-50%, 0px)'} as CSSProperties),
);

const markStyle = (markValue: number): CSSProperties => {
  const percent = getPercent(markValue, props.min, props.max);
  const position = insetPosition(percent);
  return isHorizontal.value
    ? ({insetInlineStart: position} as CSSProperties)
    : ({bottom: position} as CSSProperties);
};

const markClasses = (markValue: number): string[] => {
  const currentValues = values.value;
  const isFilled = isRange.value
    ? markValue >= (currentValues[0] as number) &&
      markValue <= (currentValues[1] as number)
    : markValue <= (currentValues[0] as number);
  return [
    `astryx-slider__mark--${props.orientation}`,
    isFilled ? 'astryx-slider__mark--filled' : '',
  ].filter(Boolean);
};

// =============================================================================
// Touch（粗指针）触摸目标
// =============================================================================

const isTouchPresentation = useSliderTouchPresentation();
const hasTouchTargets = computed(
  () => isTouchPresentation.value && !props.isDisabled,
);

/** 官方 thumbHitInsets：48pt 触摸目标；范围模式朝兄弟 thumb 的一侧止于半个间距。 */
const thumbHitInsets = (thumbIndex: number): Record<string, string> => {
  const hitGrowth = (THUMB_HIT_TARGET - THUMB_SIZE) / 2;
  const full = `${-hitGrowth}px`;
  let facing = full;
  if (isRange.value && props.max > props.min) {
    const spread =
      ((values.value[1] as number) - (values.value[0] as number)) /
      (props.max - props.min);
    const travel = isHorizontal.value ? '100cqi' : '100cqb';
    facing = `calc(-1 * clamp(0px, (${spread} * (${travel} - ${THUMB_SIZE}px) - ${THUMB_SIZE}px) / 2, ${hitGrowth}px))`;
  }
  // 值朝 inline end / 垂直向上增长。
  const towardLower = isRange.value && thumbIndex === 1 ? facing : full;
  const towardUpper = isRange.value && thumbIndex === 0 ? facing : full;
  const [top, bottom, inlineStart, inlineEnd] = isHorizontal.value
    ? [full, full, towardLower, towardUpper]
    : [towardUpper, towardLower, full, full];
  return {
    '--_slider-hit-top': top,
    '--_slider-hit-bottom': bottom,
    '--_slider-hit-start': inlineStart,
    '--_slider-hit-end': inlineEnd,
  };
};

// =============================================================================
// Refs / DOM 状态
// =============================================================================

const controlEl = shallowRef<HTMLElement | null>(null);
const fillMoverEl = shallowRef<HTMLElement | null>(null);
const fillEl = shallowRef<HTMLElement | null>(null);
const anchorEls = shallowRef<Array<HTMLElement | null>>([]);
const anchorSetters = [0, 1].map(index => (element: ElementRef) => {
  const next = element as HTMLElement | null;
  if (anchorEls.value[index] === next) return;
  const anchors = [...anchorEls.value];
  anchors[index] = next;
  anchorEls.value = anchors;
});
function anchorRefSet(index: number) {
  return anchorSetters[index] ?? anchorSetters[0];
}
const thumbEls = shallowRef<Array<HTMLElement | null>>([]);
const draggingThumb = ref<number | null>(null);
const keyboardFocusThumb = ref<number | null>(null);
/** 指针当前悬停的 thumb（拖拽释放后决定「保持显示」还是「延迟隐藏」）。 */
const hoveredThumb = ref<number | null>(null);
const isControlHovered = ref(false);
const isControlFocused = ref(false);

const modality = useInteractionModalityTracking();
const {readModality} = modality;

type ElementRef = Element | ComponentPublicInstance | null;

function setControlEl(el: ElementRef): void {
  const element = (el as HTMLElement | null) ?? null;
  if (controlEl.value === element) return;
  controlEl.value = element;
  modality.ref(element);
}

function applyThumbEl(index: number, el: ElementRef): void {
  const nextElement = (el as HTMLElement | null) ?? null;
  if (thumbEls.value[index] === nextElement) {
    return;
  }
  const next = [...thumbEls.value];
  next[index] = nextElement;
  thumbEls.value = next;
}

/**
 * 稳定的函数 ref（每 thumb 一个）：若每次渲染都新建 ref 回调，Vue 会在每次
 * patch 时先置 null 再赋值，`thumbEls` 变化又会触发重渲染 → 无限更新。
 */
const thumbRefSetters: Array<(el: ElementRef) => void> = [
  el => applyThumbEl(0, el),
  el => applyThumbEl(1, el),
];

/** 模板里按 thumb 取稳定的 ref 回调（见上：回调身份必须跨渲染稳定）。 */
function thumbRefSet(index: number): (el: ElementRef) => void {
  return thumbRefSetters[index] ?? thumbRefSetters[0]!;
}

// =============================================================================
// 值 tooltip 状态机（官方 SliderValueTooltip 的 useTooltip + 拖拽 isOpen）
// =============================================================================

/**
 * 官方把值 tooltip 的显隐交给 useTooltip：
 * - hover：`delay: 0`（Slider.tsx 显式传入）→ 悬停立即显示；
 * - 离开：`hideDelay: 0` → useTooltip 用 100ms 的 hover 桥接（HOVER_BRIDGE_DELAY），
 *   指针能从 thumb 移到提示表面而不闪断（WCAG 1.4.13）；
 * - focus：`focusTrigger: 'always'` → 焦点到达立即显示、焦点移出按 hideDelay 关闭；
 * - 拖拽：`isOpen={draggingThumb === null ? undefined : draggingThumb === thumbIndex}`
 *   → 拖拽期间强制显示（另一个 thumb 强制关闭），释放后回到 hover/focus 规则，
 *   未悬停时延迟隐藏；
 * - 外部按下 / Escape：由 Tooltip 的 Layer 关闭栈关闭。
 *
 * Vue 版 Tooltip 的「受控 / 非受控」在 setup 时按是否传 `isOpen` 固定，无法表达
 * 官方「拖拽时受控、其余时间非受控」的动态切换；受控模式下 Tooltip 自身的
 * hover/focus 计时器也被旁路。因此本节把同一状态机落在 Slider 内，用受控
 * `isOpen` 驱动 Tooltip，计时常量与官方 useTooltip 的参数逐值一致：
 * `delay = 0` / `hideDelay = 0`（→100ms 桥接）。见 docs/parity/Slider.md 偏差 #2。
 */
const VALUE_TOOLTIP_DELAY = 0;
const VALUE_TOOLTIP_HIDE_DELAY = 100;

/** 每个 thumb 的值 tooltip 实际打开状态（受控 `isOpen` 的唯一来源）。 */
const valueTooltipOpen = ref<boolean[]>([false, false]);
const valueTooltipShowTimers: Array<ReturnType<typeof setTimeout> | null> = [
  null,
  null,
];
const valueTooltipHideTimers: Array<ReturnType<typeof setTimeout> | null> = [
  null,
  null,
];

const clearValueTooltipTimers = (thumbIndex: number): void => {
  const showTimer = valueTooltipShowTimers[thumbIndex];
  if (showTimer != null) {
    clearTimeout(showTimer);
    valueTooltipShowTimers[thumbIndex] = null;
  }
  const hideTimer = valueTooltipHideTimers[thumbIndex];
  if (hideTimer != null) {
    clearTimeout(hideTimer);
    valueTooltipHideTimers[thumbIndex] = null;
  }
};

const setValueTooltipOpen = (thumbIndex: number, next: boolean): void => {
  if (!useValueTooltip.value || valueTooltipOpen.value[thumbIndex] === next) {
    return;
  }
  const nextOpen = [...valueTooltipOpen.value];
  nextOpen[thumbIndex] = next;
  valueTooltipOpen.value = nextOpen;
};

/** 立即显示（focus 与 delay=0 的 hover 都走这里）。 */
const showValueTooltipNow = (thumbIndex: number): void => {
  clearValueTooltipTimers(thumbIndex);
  setValueTooltipOpen(thumbIndex, true);
};

/** 按 hover 延迟显示；官方 Slider 的 delay 为 0，因此同步打开。 */
const scheduleValueTooltipShow = (thumbIndex: number): void => {
  clearValueTooltipTimers(thumbIndex);
  if (!useValueTooltip.value) {
    return;
  }
  if (VALUE_TOOLTIP_DELAY <= 0) {
    setValueTooltipOpen(thumbIndex, true);
    return;
  }
  valueTooltipShowTimers[thumbIndex] = setTimeout(() => {
    valueTooltipShowTimers[thumbIndex] = null;
    setValueTooltipOpen(thumbIndex, true);
  }, VALUE_TOOLTIP_DELAY);
};

/** 立即隐藏（外部按下 / Escape / 拖拽时关闭另一个 thumb）。 */
const hideValueTooltipNow = (thumbIndex: number): void => {
  clearValueTooltipTimers(thumbIndex);
  setValueTooltipOpen(thumbIndex, false);
};

/** 按 hideDelay 延迟隐藏（hideDelay=0 → 100ms hover 桥接）。 */
const scheduleValueTooltipHide = (
  thumbIndex: number,
  delay = VALUE_TOOLTIP_HIDE_DELAY,
): void => {
  if (!useValueTooltip.value) {
    return;
  }
  clearValueTooltipTimers(thumbIndex);
  valueTooltipHideTimers[thumbIndex] = setTimeout(() => {
    valueTooltipHideTimers[thumbIndex] = null;
    setValueTooltipOpen(thumbIndex, false);
  }, delay);
};

const hideAllValueTooltips = (): void => {
  for (let index = 0; index < valueTooltipOpen.value.length; index += 1) {
    hideValueTooltipNow(index);
  }
};

const isValueTooltipOpen = (thumbIndex: number): boolean =>
  useValueTooltip.value && valueTooltipOpen.value[thumbIndex] === true;

/** 拖拽开始：强制显示被拖动 thumb 的值 tooltip，并关闭另一个（官方 isOpen 语义）。 */
const holdValueTooltipForDrag = (thumbIndex: number): void => {
  showValueTooltipNow(thumbIndex);
  if (isRange.value) {
    hideValueTooltipNow(thumbIndex === 0 ? 1 : 0);
  }
};

/** 拖拽结束：悬停中交给 hover 规则，否则延迟隐藏（官方把 isOpen 交回 hover/focus）。 */
const releaseValueTooltipAfterDrag = (thumbIndex: number): void => {
  if (hoveredThumb.value === thumbIndex) {
    return;
  }
  scheduleValueTooltipHide(thumbIndex);
};

// ---- 外部按下 / Escape：受控 tooltip 的 Layer 关闭栈不会改我们的 state，这里收口 ----

// Vue assigns each thumb a stable description id independently of the layer's
// generated id. Hit testing and touch translations cover the entire layer.
function valueTooltipSurface(doc: Document | undefined, index: number): HTMLElement | null {
  return doc?.getElementById(ids.valueTooltipIds(index))?.closest<HTMLElement>('[role="tooltip"]') ?? null;
}

const isEventInValueTooltip = (target: Node | null): boolean => {
  if (target == null) {
    return false;
  }
  if (controlEl.value?.contains(target) === true) {
    return true;
  }
  for (let index = 0; index < valueTooltipOpen.value.length; index += 1) {
    if (!valueTooltipOpen.value[index]) {
      continue;
    }
    const surface = valueTooltipSurface(controlEl.value?.ownerDocument, index);
    if (surface?.contains(target) === true) {
      return true;
    }
  }
  return false;
};

const onDocumentPointerDown = (event: PointerEvent): void => {
  if (draggingThumb.value !== null) {
    return;
  }
  if (!valueTooltipOpen.value.some(Boolean)) {
    return;
  }
  if (isEventInValueTooltip(event.target as Node | null)) {
    return;
  }
  hideAllValueTooltips();
};

const onDocumentKeyDown = (event: KeyboardEvent): void => {
  if (event.key !== 'Escape' || event.defaultPrevented) {
    return;
  }
  if (!valueTooltipOpen.value.some(Boolean)) {
    return;
  }
  hideAllValueTooltips();
};

function tooltipSurfaceAt(target: EventTarget | null): number {
  const doc = controlEl.value?.ownerDocument;
  if (!doc || target == null || typeof target !== 'object' || !('nodeType' in target)) return -1;
  return valueTooltipOpen.value.findIndex((open, index) =>
    open && valueTooltipSurface(doc, index)?.contains(target as Node) === true,
  );
}

function onSurfacePointerOver(event: PointerEvent) {
  if (event.pointerType === 'touch') return;
  const index = tooltipSurfaceAt(event.target);
  if (index >= 0) clearValueTooltipTimers(index);
}

function onSurfacePointerOut(event: PointerEvent) {
  const index = tooltipSurfaceAt(event.target);
  if (index >= 0 && draggingThumb.value == null && tooltipSurfaceAt(event.relatedTarget) !== index) {
    scheduleValueTooltipHide(index);
  }
}

watch(
  [() => controlEl.value?.ownerDocument, () => valueTooltipOpen.value.some(Boolean)],
  ([doc, open], _previous, onCleanup) => {
    if (!doc || !open) return;
    doc.addEventListener('pointerdown', onDocumentPointerDown, true);
    doc.addEventListener('keydown', onDocumentKeyDown, true);
    doc.addEventListener('pointerover', onSurfacePointerOver);
    doc.addEventListener('pointerout', onSurfacePointerOut);
    onCleanup(() => {
      doc.removeEventListener('pointerdown', onDocumentPointerDown, true);
      doc.removeEventListener('keydown', onDocumentKeyDown, true);
      doc.removeEventListener('pointerover', onSurfacePointerOver);
      doc.removeEventListener('pointerout', onSurfacePointerOut);
    });
  },
  {flush: 'post'},
);

onBeforeUnmount(() => {
  for (let index = 0; index < valueTooltipOpen.value.length; index += 1) {
    clearValueTooltipTimers(index);
  }
  valueTooltipOpen.value = [false, false];
});

// valueDisplay 切走（tooltip → none/text）时收回残影与计时器。
watch(useValueTooltip, enabled => {
  if (!enabled) {
    hideAllValueTooltips();
  }
});

const isDisabledTooltipOpen = computed(
  () =>
    showsDisabledMessage.value &&
    (isControlHovered.value || isControlFocused.value),
);

const tooltipPlacement = computed(() => (isHorizontal.value ? 'above' : 'start'));

// =============================================================================
// 指针几何（官方 getValueFromPosition / getClosestThumb）
// =============================================================================

const getValueFromPosition = (clientX: number, clientY: number): number => {
  const track = controlEl.value;
  if (!track) {
    return props.min;
  }
  const {left, top, width, height} = getGestureHost(track.ownerDocument).presentedRect(track);
  const rect = {left, top, width, height, right: left + width};
  let percent: number;
  if (isHorizontal.value) {
    percent = travelFraction(
      isRtlElement(track) ? rect.right - clientX : clientX - rect.left,
      rect.width,
    );
  } else {
    percent = 1 - travelFraction(clientY - rect.top, rect.height);
  }
  percent = clamp(percent, 0, 1);
  const raw = props.min + percent * (props.max - props.min);
  return clamp(snapToStep(raw, props.min, props.step), props.min, props.max);
};

const getClosestThumb = (newValue: number): number => {
  if (!isRange.value) {
    return 0;
  }
  const [lower, upper] = values.value as [number, number];
  const distanceToLower = Math.abs(newValue - lower);
  const distanceToUpper = Math.abs(newValue - upper);
  // 等距时优先低位 thumb。
  return distanceToLower <= distanceToUpper ? 0 : 1;
};

// =============================================================================
// 鼠标按轨道立即设值；thumb 和触摸/笔轨道交给共享手势控制器。
// =============================================================================

const dragPointer = ref<number | null>(null);
let detachLostCapture: (() => void) | null = null;
let coincidentPressValue: number | null = null;
let beganOnCoincidentThumbs = false;

function handDragTo(index: number): void {
  if (draggingThumb.value === index) return;
  draggingThumb.value = index;
  holdValueTooltipForDrag(index);
  thumbEls.value[index]?.focus();
  keyboardFocusThumb.value = null;
}

const beginDrag = (thumbIndex: number, event: PointerEvent): void => {
  dragPointer.value = event.pointerId;
  draggingThumb.value = thumbIndex;
  // 官方拖拽期间 isOpen=true：值 tooltip 强制显示，另一个 thumb 强制关闭。
  holdValueTooltipForDrag(thumbIndex);
  const control = event.currentTarget as HTMLElement | null;
  const doc = control?.ownerDocument;
  if (doc) {
    const onLostCapture = (lostEvent: globalThis.PointerEvent): void => {
      endDrag(lostEvent.pointerId);
    };
    doc.addEventListener('lostpointercapture', onLostCapture);
    detachLostCapture = () => {
      doc.removeEventListener('lostpointercapture', onLostCapture);
    };
  }
  if (typeof control?.setPointerCapture === 'function') {
    control.setPointerCapture(event.pointerId);
  }
};

const endDrag = (pointerId: number): void => {
  if (draggingThumb.value === null || pointerId !== dragPointer.value) {
    return;
  }
  const draggedThumb = draggingThumb.value;
  detachLostCapture?.();
  detachLostCapture = null;
  dragPointer.value = null;
  draggingThumb.value = null;
  coincidentPressValue = null;
  beganOnCoincidentThumbs = false;
  // 官方把拖拽的 isOpen 交回 useTooltip：悬停中保持，未悬停则按 hideDelay 隐藏。
  releaseValueTooltipAfterDrag(draggedThumb);
  fireChangeEnd();
};

const handlePointerDown = (event: PointerEvent): void => {
  if (props.isDisabled) {
    return;
  }
  // 只有主键按下算 press（右键 / macOS ctrl-click / 笔筒键都不算）。
  if (!isPrimaryClick(event)) {
    return;
  }
  const target = event.target as Element | null;
  const thumb = target?.closest?.('[role="slider"]') ?? null;
  if (thumb != null) {
    (thumb as HTMLElement).focus();
    keyboardFocusThumb.value = null;
    return;
  }
  if (event.pointerType === 'touch' || event.pointerType === 'pen') return;
  event.preventDefault();
  if (draggingThumb.value !== null) {
    return;
  }
  // 从 mark 出发的点击吸附到该 mark 的值（避免点到宽标签时的 off-by-one）。
  const markEl = target?.closest?.('[data-mark-value]') as HTMLElement | null;
  const newValue = markEl
    ? Number(markEl.dataset.markValue)
    : getValueFromPosition(event.clientX, event.clientY);
  const currentValues = values.value;
  const lower = currentValues[0] as number;
  const coincident = isRange.value && lower === currentValues[1];
  // The upper thumb paints on top while a press on the shared value waits to move.
  beganOnCoincidentThumbs = coincident && newValue === lower;
  coincidentPressValue = beganOnCoincidentThumbs ? getValueFromPosition(event.clientX, event.clientY) : null;
  const thumbIndex = coincident ? (newValue >= lower ? 1 : 0) : getClosestThumb(newValue);
  beginDrag(thumbIndex, event);
  updateValue(thumbIndex, beganOnCoincidentThumbs ? lower : newValue);
  thumbEls.value[thumbIndex]?.focus();
  keyboardFocusThumb.value = null;
};

const handlePointerMove = (event: PointerEvent): void => {
  const dragging = draggingThumb.value;
  if (
    dragging === null ||
    event.pointerId !== dragPointer.value ||
    props.isDisabled
  ) {
    return;
  }
  const next = getValueFromPosition(event.clientX, event.clientY);
  const press = coincidentPressValue;
  if (press !== null) {
    if (next === press) return;
    coincidentPressValue = null;
    const index = next > press ? 1 : 0;
    handDragTo(index);
    updateValue(index, next);
    return;
  }

  if (beganOnCoincidentThumbs && isRange.value) {
    const current = values.value as [number, number];
    const other = dragging === 0 ? 1 : 0;
    if (dragging === 0 ? next > current[other] : next < current[other]) {
      const from = [...current] as [number, number];
      from[dragging] = current[other];
      handDragTo(other);
      updateValue(other, next, true, from);
      return;
    }
  }
  updateValue(dragging, next);
};

const handlePointerUp = (event: PointerEvent): void => {
  endDrag(event.pointerId);
};

const onControlPointerDown = (event: PointerEvent): void => {
  handlePointerDown(event);
  callerHandler('pointerdown', true)?.(event);
};

const onControlPointerMove = (event: PointerEvent): void => {
  handlePointerMove(event);
  callerHandler('pointermove', true)?.(event);
};

const onControlPointerUp = (event: PointerEvent): void => {
  handlePointerUp(event);
  callerHandler('pointerup', true)?.(event);
};

const onControlPointerCancel = (event: PointerEvent): void => {
  handlePointerUp(event);
  callerHandler('pointercancel', true)?.(event);
};

function pressThumb(index: number | null) {
  const previous = draggingThumb.value;
  draggingThumb.value = index;
  if (index == null) {
    if (previous != null) releaseValueTooltipAfterDrag(previous);
    return;
  }
  holdValueTooltipForDrag(index);
  const active = controlEl.value?.ownerDocument.activeElement;
  if (active && thumbEls.value.some(element => element === active) && thumbEls.value[index] !== active) {
    thumbEls.value[index]?.focus();
  }
}

function thumbBounds(index: number): readonly [number, number] {
  const {min, max, step} = props;
  if (!isRange.value) return [min, max];
  const [lower, upper] = values.value as [number, number];
  const gap = minStepsBetweenThumbs.value * step;
  return index === 0 ? [min, clamp(upper - gap, min, max)] : [clamp(lower + gap, min, max), max];
}

const touchModel: SliderTouchModel = {
  get min() { return props.min; },
  get max() { return props.max; },
  get isRange() { return isRange.value; },
  get isHorizontal() { return isHorizontal.value; },
  get isDisabled() { return props.isDisabled; },
  thumbSize: THUMB_SIZE,
  values: () => values.value,
  bounds: thumbBounds,
  constrain(index, value) {
    const [min, max] = thumbBounds(index);
    return clamp(snapToStep(value, props.min, props.step), min, max);
  },
  change: (index, value, from) => updateValue(index, value, true, from),
  press: pressThumb,
  commit(index, value) {
    if (value != null) updateValue(index, value);
    pressThumb(null);
  },
  reportEnd: () => fireChangeEnd(),
  holdAnchor(index) {
    const anchor = anchorEls.value[index];
    const value = parseFloat(anchor?.style.getPropertyValue('--_slider-progress') ?? '');
    if (!Number.isFinite(value)) return null;
    heldAnchors.value = new Map(heldAnchors.value).set(index, value);
    return value;
  },
  releaseAnchors(indices) {
    const next = new Map(heldAnchors.value);
    for (const index of indices) next.delete(index);
    heldAnchors.value = next;
  },
  valueAt(x, y) {
    const control = controlEl.value;
    const mark = control?.ownerDocument.elementFromPoint?.(x, y)?.closest<HTMLElement>('[data-mark-value]');
    return mark && control?.contains(mark) ? Number(mark.dataset.markValue) : getValueFromPosition(x, y);
  },
  thumbFor(raw) {
    if (isRange.value) {
      const lower = values.value[0] as number;
      if (lower === values.value[1]) {
        return raw > lower ? 1 : 0;
      }
    }
    return getClosestThumb(raw);
  },
};

const touchController = new SliderTouchController(touchModel, () => {
  const control = controlEl.value;
  if (!control) return null;
  const thumbs = thumbEls.value.filter((thumb): thumb is HTMLElement => thumb != null);
  return {
    control,
    thumbs,
    fillMover: fillMoverEl.value,
    fill: fillEl.value,
    tooltips: thumbs.map((_, index) => valueTooltipSurface(control.ownerDocument, index)),
  };
});

watch(
  [controlEl, thumbEls, isHorizontal, useValueTooltip, () => props.isDisabled],
  ([control, thumbs, _horizontal, _usesTooltip, disabled], _previous, onCleanup) => {
    if (control && !disabled && thumbs.some(Boolean)) onCleanup(touchController.attach());
  },
  {flush: 'post', immediate: true},
);
onScopeDispose(() => touchController.dispose());

onBeforeUnmount(() => {
  detachLostCapture?.();
  detachLostCapture = null;
});

// =============================================================================
// 焦点（键盘焦点环门控 + 值 tooltip 的 focus/hover）与键盘
// =============================================================================

const onThumbFocus = (thumbIndex: number, event: FocusEvent): void => {
  // 禁用的 thumb 仍显示焦点环（spec:AST-085 FR6）。
  const keyboard = readModality() === 'keyboard';
  keyboardFocusThumb.value = keyboard ? thumbIndex : null;
  // 官方 useTooltip 的 focusTrigger: 'always'：焦点到达立即显示（不受
  // hover delay 或指针/键盘 modality 影响）。拖拽期间另一个 thumb 仍由
  // 受控 isOpen 强制关闭。
  if (draggingThumb.value === null || draggingThumb.value === thumbIndex) {
    showValueTooltipNow(thumbIndex);
    // 焦点从另一个 thumb 移来：它的 tooltip 按 hideDelay 收起。
    if (isRange.value) {
      scheduleValueTooltipHide(thumbIndex === 0 ? 1 : 0);
    }
  }
  if (!isRange.value) callerHandler('focus', false)?.(event);
};

const onThumbBlur = (thumbIndex: number, event: FocusEvent): void => {
  keyboardFocusThumb.value = null;
  // 拖拽期间不因焦点移出关闭；否则按 hideDelay 延迟隐藏。
  if (draggingThumb.value === null) {
    scheduleValueTooltipHide(thumbIndex);
  }
  if (!isRange.value) callerHandler('blur', false)?.(event);
};

const handleThumbKeyDown = (thumbIndex: number, event: KeyboardEvent): void => {
  if (props.isDisabled) {
    return;
  }
  // 与文本框不同，thumb 没有 caret 指示输入落点：鼠标拖动后的按键要恢复焦点环。
  // 纯 Shift 不算导航；但 Shift+Arrow / Shift+Tab 的 key 不是 Shift，仍然算。
  if (
    event.key !== 'Shift' &&
    !event.metaKey &&
    !event.altKey &&
    !event.ctrlKey &&
    readModality() === 'keyboard'
  ) {
    keyboardFocusThumb.value = thumbIndex;
  }
  const currentValue = values.value[thumbIndex] as number;
  let newValue: number;

  // 水平轨道的键盘跟随 track 方向：RTL 下值朝左增长，ArrowLeft 增大、ArrowRight 减小。
  // 垂直轨道与 Up/Down 与方向无关。
  const towardMax =
    isHorizontal.value && isRtlElement(controlEl.value)
      ? 'ArrowLeft'
      : 'ArrowRight';
  const towardMin = towardMax === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';

  switch (event.key) {
    case towardMax:
    case 'ArrowUp':
      newValue = currentValue + props.step;
      break;
    case towardMin:
    case 'ArrowDown':
      newValue = currentValue - props.step;
      break;
    case 'PageUp':
      newValue = currentValue + props.step * 10;
      break;
    case 'PageDown':
      newValue = currentValue - props.step * 10;
      break;
    case 'Home':
      newValue = props.min;
      break;
    case 'End':
      newValue = props.max;
      break;
    default:
      return;
  }

  event.preventDefault();
  const toBound = event.key === 'Home' || event.key === 'End';
  const clamped = clamp(
    toBound ? newValue : snapToStep(newValue, props.min, props.step),
    props.min,
    props.max,
  );
  updateValue(thumbIndex, newValue, !toBound);

  // 精确计算更新后的值，保证 onChangeEnd 在异步/受控更新前也报告正确值。
  if (isRange.value) {
    const nextValues = [...values.value] as [number, number];
    nextValues[thumbIndex] = clamped;
    const minGap = minStepsBetweenThumbs.value * props.step;
    if (thumbIndex === 0) {
      nextValues[0] = Math.min(nextValues[0], nextValues[1] - minGap);
    } else {
      nextValues[1] = Math.max(nextValues[1], nextValues[0] + minGap);
    }
    nextValues[0] = clamp(nextValues[0], props.min, props.max);
    nextValues[1] = clamp(nextValues[1], props.min, props.max);
    fireChangeEnd(nextValues);
  } else {
    fireChangeEnd([clamped]);
  }
};

const onThumbKeyDown = (thumbIndex: number, event: KeyboardEvent): void => {
  handleThumbKeyDown(thumbIndex, event);
  if (!isRange.value) callerHandler('keydown', true)?.(event);
};

// ---- 值 tooltip 的 hover / focus 门控（官方 useTooltip 状态机的 Slider 侧接线） ----

function acceptsHover(event: MouseEvent): boolean {
  const fromTouch = (event as MouseEvent & {sourceCapabilities?: {firesTouchEvents?: boolean}})
    .sourceCapabilities?.firesTouchEvents;
  const view = controlEl.value?.ownerDocument.defaultView;
  return !fromTouch && !view?.matchMedia?.('(hover: none)').matches;
}

const onThumbMouseEnter = (thumbIndex: number, event: MouseEvent): void => {
  if (!acceptsHover(event)) return;
  hoveredThumb.value = thumbIndex;
  // 拖拽期间显隐由拖拽 isOpen 决定：悬停不抢占、也不因悬停另一个 thumb 打开。
  if (draggingThumb.value !== null) {
    return;
  }
  scheduleValueTooltipShow(thumbIndex);
};
const onThumbMouseLeave = (thumbIndex: number): void => {
  if (hoveredThumb.value === thumbIndex) {
    hoveredThumb.value = null;
  }
  // 拖拽期间保持显示（官方 isOpen=true 抑制 mouseleave 的隐藏调度）。
  if (draggingThumb.value !== null) {
    return;
  }
  scheduleValueTooltipHide(thumbIndex);
};

const onControlMouseEnter = (event: MouseEvent): void => {
  isControlHovered.value = acceptsHover(event);
};
const onControlMouseLeave = (): void => {
  isControlHovered.value = false;
};
const onControlFocusIn = (event: FocusEvent): void => {
  isControlFocused.value = readModality() === 'keyboard';
  if (isRange.value) callerHandler('focus', false)?.(event);
};
const onControlFocusOut = (event: FocusEvent): void => {
  const next = event.relatedTarget as Node | null;
  if (next == null || !controlEl.value?.contains(next)) {
    isControlFocused.value = false;
  }
  if (isRange.value) callerHandler('blur', false)?.(event);
};

// =============================================================================
// thumb 渲染数据
// =============================================================================

/** 范围模式：ARIA 边界与 updateValue 的钳制一致（不能越过兄弟 thumb）。 */
const ariaValueMin = (thumbIndex: number): number => {
  const minGap = minStepsBetweenThumbs.value * props.step;
  return isRange.value && thumbIndex === 1
    ? clamp((values.value[0] as number) + minGap, props.min, props.max)
    : props.min;
};

const ariaValueMax = (thumbIndex: number): number => {
  const minGap = minStepsBetweenThumbs.value * props.step;
  return isRange.value && thumbIndex === 0
    ? clamp((values.value[1] as number) - minGap, props.min, props.max)
    : props.max;
};

const thumbAttrs = (
  thumbIndex: number,
  thumbValue: number,
): Record<string, unknown> => {
  const isFocused = keyboardFocusThumb.value === thumbIndex;
  return {
    ...(isRange.value ? {} : singleThumbCallerProps.value),
    ...thumbTheme.value,
    // 官方 `id={!isRange ? id : undefined}`：范围模式 id 落在 group 容器上。
    id: !isRange.value ? ids.id : undefined,
    role: 'slider',
    tabindex: '0',
    'aria-valuemin': ariaValueMin(thumbIndex),
    'aria-valuemax': ariaValueMax(thumbIndex),
    'aria-valuenow': thumbValue,
    'aria-valuetext': props.formatValue
      ? formatValueText(thumbValue)
      : undefined,
    'aria-orientation': props.orientation,
    'aria-disabled': props.isDisabled || undefined,
    'aria-invalid': props.status?.type === 'error' ? true : undefined,
    'aria-label': isRange.value
      ? thumbIndex === 0
        ? t('@astryx.slider.minimumThumb')
        : t('@astryx.slider.maximumThumb')
      : undefined,
    'aria-labelledby': !isRange.value ? singleLabelledBy.value : undefined,
    'aria-describedby': thumbDescribedBy(thumbIndex),
    class: [
      thumbTheme.value.class,
      'astryx-slider__thumb',
      `astryx-slider__thumb--${props.orientation}`,
      !props.isDisabled && 'astryx-slider__thumb--hover',
      !props.isDisabled &&
        draggingThumb.value === thumbIndex &&
        'astryx-slider__thumb--pressed',
      isFocused && 'astryx-slider__thumb--keyboard-focus',
      props.isDisabled && 'astryx-slider__thumb--disabled',
      hasTouchTargets.value && 'astryx-slider__thumb--touch-hit',
    ],
    style: {
      ['--_slider-progress']: progressValue(thumbIndex),
      ...(hasTouchTargets.value ? thumbHitInsets(thumbIndex) : {}),
    } as CSSProperties,
  };
};

/** 官方 ref 语义：单值模式暴露 thumb，范围模式暴露 group 容器。 */
defineExpose({
  el: computed(() =>
    isRange.value ? controlEl.value : thumbEls.value[0] ?? null,
  ),
  /** 把焦点放到首个 thumb 上。 */
  focus: (): void => {
    thumbEls.value[0]?.focus();
  },
  /** 让首个 thumb 失焦。 */
  blur: (): void => {
    thumbEls.value[0]?.blur();
  },
});
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * 行 / 控件（官方 styles.sliderRow / trackContainer*）
   * ========================================================================== */
  .astryx-slider {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
  }

  .astryx-slider__row--mark-labels {
    padding-bottom: calc(4px + var(--text-supporting-size) * var(--text-supporting-leading));
  }

  @media (pointer: coarse) {
    .astryx-slider__row--mark-labels {
      padding-bottom: calc(2px + var(--text-supporting-size) * var(--text-supporting-leading));
    }
  }

  .astryx-slider-control {
    position: relative;
    display: flex;
    align-items: center;
    flex-grow: 1;
    touch-action: none;
    -webkit-user-select: none;
    user-select: none;
    isolation: isolate;
  }

  @media (pointer: coarse) {
    .astryx-slider-control {
      touch-action: manipulation;
    }
  }

  .astryx-slider__control--horizontal {
    height: 20px;
    width: 100%;
    cursor: pointer;
  }

  @media (pointer: coarse) {
    .astryx-slider__control--horizontal {
      min-height: 24px;
    }
  }

  .astryx-slider__control--vertical {
    width: 20px;
    height: 160px;
    flex-direction: column;
    justify-content: center;
    cursor: pointer;
  }

  @media (pointer: coarse) {
    .astryx-slider__control--vertical {
      min-width: 24px;
    }
  }

  .astryx-slider__control:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  .astryx-slider__control--disabled {
    opacity: 0.5;
    cursor: default;
  }

  /* ==========================================================================
   * 行程盒 / 值锚点（官方 styles.travelBox / valueAnchor*）
   * ========================================================================== */
  .astryx-slider__travel-box {
    position: absolute;
    inset: 0;
    container-type: size;
  }

  .astryx-slider__value-anchor {
    position: absolute;
    width: 20px;
    height: 20px;
    pointer-events: none;
  }

  .astryx-slider__value-anchor--horizontal {
    top: calc(50% - 10px);
    inset-inline-start: calc(var(--_slider-progress) * (100cqi - 20px));
  }

  .astryx-slider__value-anchor--vertical {
    inset-inline-start: calc(50% - 10px);
    bottom: calc(var(--_slider-progress) * (100cqb - 20px));
  }

  /* ==========================================================================
   * 轨道（官方 styles.track / trackHorizontal / trackVertical）
   * ========================================================================== */
  .astryx-slider-track {
    position: absolute;
    background-color: var(--color-track);
    border-radius: var(--radius-full);
  }

  .astryx-slider__track--horizontal {
    inset-inline-start: 0;
    inset-inline-end: 0;
    height: 4px;
    top: 50%;
    transform: translateY(-50%);
  }

  .astryx-slider__track--vertical {
    top: 0;
    bottom: 0;
    width: 4px;
    /* 官方 rtlStyles.centerInline('0px')：物理 left + translate，方向对称。 */
    left: 50%;
    transform: var(--x-transform);
  }

  /* ==========================================================================
   * 填充（官方 styles.fillClip / fillMover* / filledTrack*）
   * ========================================================================== */
  .astryx-slider__fill-clip {
    position: absolute;
    overflow: hidden;
    border-radius: var(--radius-full);
    pointer-events: none;
  }

  .astryx-slider__fill-clip--horizontal {
    inset-inline-start: 0;
    inset-inline-end: 0;
    height: 4px;
    top: 50%;
    transform: translateY(-50%);
  }

  .astryx-slider__fill-clip--vertical {
    top: 0;
    bottom: 0;
    width: 4px;
    left: 50%;
    transform: var(--x-transform);
  }

  .astryx-slider__fill-mover {
    position: absolute;
    inset: 0;
    overflow: hidden;
  }

  .astryx-slider__fill-mover--range-start-horizontal {
    border-start-start-radius: var(--radius-full);
    border-end-start-radius: var(--radius-full);
  }

  .astryx-slider__fill-mover--range-start-vertical {
    border-end-start-radius: var(--radius-full);
    border-end-end-radius: var(--radius-full);
  }

  .astryx-slider__fill-mover--range-horizontal {
    translate: calc(10px + var(--_slider-fill-start) * (100cqi - 20px)) 0;
  }

  .astryx-slider__fill-mover--range-horizontal:dir(rtl) {
    translate: calc(-10px - var(--_slider-fill-start) * (100cqi - 20px)) 0;
  }

  .astryx-slider__fill-mover--range-vertical {
    translate: 0 calc(-10px - var(--_slider-fill-start) * (100cqb - 20px));
  }

  .astryx-slider__filled {
    position: absolute;
    inset: 0;
    background-color: var(--color-accent);
  }

  .astryx-slider__filled--horizontal {
    border-start-end-radius: var(--radius-full);
    border-end-end-radius: var(--radius-full);
  }

  .astryx-slider__filled--vertical {
    border-start-start-radius: var(--radius-full);
    border-start-end-radius: var(--radius-full);
  }

  .astryx-slider__filled--single-horizontal {
    translate: calc(10px + var(--_slider-fill-end) * (100cqi - 20px) - 100cqi) 0;
  }

  .astryx-slider__filled--single-horizontal:dir(rtl) {
    translate: calc(100cqi - 10px - var(--_slider-fill-end) * (100cqi - 20px)) 0;
  }

  .astryx-slider__filled--single-vertical {
    translate: 0 calc(100cqb - 10px - var(--_slider-fill-end) * (100cqb - 20px));
  }

  .astryx-slider__filled--range-horizontal {
    translate: calc((var(--_slider-fill-end) - var(--_slider-fill-start)) * (100cqi - 20px) - 100cqi) 0;
  }

  .astryx-slider__filled--range-horizontal:dir(rtl) {
    translate: calc(100cqi - (var(--_slider-fill-end) - var(--_slider-fill-start)) * (100cqi - 20px)) 0;
  }

  .astryx-slider__filled--range-vertical {
    translate: 0 calc(100cqb - (var(--_slider-fill-end) - var(--_slider-fill-start)) * (100cqb - 20px));
  }

  /* ==========================================================================
   * 刻度（官方 styles.marksContainer* / mark* / markLabel*）
   * ========================================================================== */
  .astryx-slider__marks {
    position: absolute;
  }

  .astryx-slider__marks--horizontal {
    inset-inline-start: 0;
    inset-inline-end: 0;
    top: 50%;
  }

  .astryx-slider__marks--vertical {
    top: 0;
    bottom: 0;
    inset-inline-start: 50%;
  }

  .astryx-slider__mark {
    position: absolute;
    background-color: var(--color-track);
    border-radius: var(--radius-full);
  }

  .astryx-slider__mark--filled {
    background-color: var(--color-accent);
  }

  .astryx-slider__mark--horizontal {
    width: 2px;
    height: 8px;
    transform: translate(-50%, -50%);
  }

  .astryx-slider__mark--horizontal:is([dir='rtl'] *) {
    transform: translate(50%, -50%);
  }

  .astryx-slider__mark--vertical {
    height: 2px;
    width: 8px;
    transform: translate(-50%, 50%);
  }

  .astryx-slider__mark-label {
    position: absolute;
    font-family: var(--font-family-body);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    white-space: nowrap;
  }

  .astryx-slider__mark-label--horizontal {
    transform: translateX(-50%);
    top: 14px;
  }

  .astryx-slider__mark-label--horizontal:is([dir='rtl'] *) {
    transform: translateX(50%);
  }

  .astryx-slider__mark-label--vertical {
    transform: translateY(50%);
    inset-inline-start: 14px;
  }

  /* ==========================================================================
   * thumb（官方 styles.thumb* / thumbHit）
   * ========================================================================== */
  .astryx-slider-thumb {
    position: absolute;
    width: 20px;
    height: 20px;
    border-radius: var(--radius-full);
    background-color: var(--color-accent);
    transition-property: background-color, box-shadow;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    outline: none;
    cursor: grab;
    z-index: 1;
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-slider-thumb {
      transition-duration: 0;
    }
  }

  .astryx-slider__thumb:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  .astryx-slider__thumb--horizontal {
    top: calc(50% - 10px);
    inset-inline-start: 0;
    translate: calc(var(--_slider-progress) * (100cqi - 20px)) 0;
  }

  .astryx-slider__thumb--horizontal:dir(rtl) {
    translate: calc(var(--_slider-progress) * (20px - 100cqi)) 0;
  }

  .astryx-slider__thumb--vertical {
    bottom: 0;
    inset-inline-start: calc(50% - 10px);
    translate: 0 calc(var(--_slider-progress) * (20px - 100cqb));
  }

  .astryx-slider__thumb--hover:hover:where(
      :not(:disabled, [aria-disabled='true'])
    ) {
    background-color: color-mix(in srgb, var(--color-accent), var(--color-tint-hover) 15%);
  }

  .astryx-slider__thumb--pressed {
    background-image: linear-gradient(var(--color-overlay-pressed), var(--color-overlay-pressed));
  }

  .astryx-slider__thumb--disabled {
    background-color: var(--color-background-muted);
    cursor: default;
  }

  /* 官方 thumbHit：触摸目标由 thumb 自己的 ::before 画出。 */
  .astryx-slider__thumb--touch-hit::before {
    content: '';
    position: absolute;
    top: var(--_slider-hit-top);
    bottom: var(--_slider-hit-bottom);
    inset-inline-start: var(--_slider-hit-start);
    inset-inline-end: var(--_slider-hit-end);
  }

  /* 键盘焦点环（官方 focusOutlineStyles.focusVisible 语义）。 */
  .astryx-slider__thumb--keyboard-focus {
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
  }

  .astryx-slider__thumb--keyboard-focus:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  /* ==========================================================================
   * 文本值（官方 styles.textValue）
   * ========================================================================== */
  .astryx-slider__text-value {
    min-width: var(--_slider-value-reserve);
    display: inline-block;
    text-align: end;
    font-family: var(--font-family-body);
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    color: var(--color-text-primary);
    white-space: nowrap;
    flex-shrink: 0;
  }
}
</style>

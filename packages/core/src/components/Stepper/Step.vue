<template>
  <li
    ref="rootEl"
    v-bind="rootBind()"
    :aria-current="isActive ? 'step' : undefined">
    <!-- ==================== ON-TRACK ==================== -->
    <template v-if="isOnTrack">
      <!-- ---------- Vertical on-track ---------- -->
      <template v-if="isVertical">
        <component
          :is="hasButton ? 'button' : 'div'"
          v-bind="interactiveAttrs"
          :class="onTrackVerticalInteractiveClasses"
          :style="densitySpaceStyle">
          <div
            class="astryx-step__ot-indicator-col astryx-step__ot-rail-bridge"
            :style="railBridgeStyle">
            <div
              aria-hidden="true"
              v-bind="connectorTheme"
              :class="leadSegClassesV"
              :style="leadSegStyleV" />
            <StepIndicator
              v-if="hasIndicator"
              :progress="progress"
              :status="status"
              :is-disabled="isDisabled"
              :is-active="isActive"
              :preset="indicatorPreset"
              :has-custom="hasCustomIndicator"
              :step-number="step + 1">
              <template v-if="hasCustomIndicator">
                <slot name="indicator"><StepperContent :value="indicator" /></slot>
              </template>
            </StepIndicator>
            <div
              aria-hidden="true"
              v-bind="connectorTheme"
              :class="railSegClassesV"
              :style="railSegStyleV" />
          </div>
          {{ ' ' }}
          <div class="astryx-step__ot-body-v">
            <StepLabelRow
              :label="label"
              :progress="progress"
              :status="status"
              :is-disabled="isDisabled"
              :is-active="isActive"
              :is-optional="isOptional"
              :status-text="statusText"
              row-variant="start"
              :leading-space="false">
              <template #endContent>
                <slot name="end-content"><StepperContent v-if="hasEndContent" :value="endContent" /></slot>
              </template>
            </StepLabelRow>
            <span
              v-if="hasDescription"
              :id="descriptionID"
              v-bind="descriptionTheme"
              class="astryx-step__description">{{ description }}</span>
          </div>
        </component>
        <div v-if="hasChildren" class="astryx-step__ot-content-wrap-v">
          <div
            aria-hidden="true"
            v-bind="connectorTheme"
            :class="contentSegClassesV"
            :style="contentSegStyleV" />
          <div
            class="astryx-step__ot-content astryx-step__content--indent"
            :style="contentIndentStyle">
            <slot><StepperContent :value="children" /></slot>
          </div>
        </div>
      </template>

      <!-- ---------- Horizontal on-track ---------- -->
      <template v-else>
        <component
          :is="hasButton ? 'button' : 'div'"
          v-bind="interactiveAttrs"
          :class="onTrackHorizontalInteractiveClasses"
          :style="densityBlockStyle">
          <div class="astryx-step__ot-track-row-h">
            <div
              aria-hidden="true"
              v-bind="connectorTheme"
              :class="leadSegClassesH"
              :style="leadSegStyleH" />
            <StepIndicator
              v-if="hasIndicator"
              :progress="progress"
              :status="status"
              :is-disabled="isDisabled"
              :is-active="isActive"
              :preset="indicatorPreset"
              :has-custom="hasCustomIndicator"
              :step-number="step + 1">
              <template v-if="hasCustomIndicator">
                <slot name="indicator"><StepperContent :value="indicator" /></slot>
              </template>
            </StepIndicator>
            <div
              aria-hidden="true"
              v-bind="connectorTheme"
              :class="railSegClassesH"
              :style="railSegStyleH" />
          </div>
          {{ ' ' }}
          <div
            v-if="!isCompact"
            class="astryx-step__ot-label-wrap-h astryx-step__ot-margin-top"
            :style="densityBlockStyle">
            <StepLabelRow
              :label="label"
              :progress="progress"
              :status="status"
              :is-disabled="isDisabled"
              :is-active="isActive"
              :is-optional="isOptional"
              :status-text="statusText"
              row-variant="center"
              :leading-space="false">
              <template #endContent>
                <slot name="end-content"><StepperContent v-if="hasEndContent" :value="endContent" /></slot>
              </template>
            </StepLabelRow>
            <span
              v-if="hasDescription"
              :id="descriptionID"
              v-bind="descriptionTheme"
              class="astryx-step__description">{{ description }}</span>
          </div>
        </component>
        <!-- 紧凑布局：每个步骤变为纯展示，标签/状态/禁用词以隐藏文本保留在有序序列中。 -->
        <template v-if="isCompact">
          <VisuallyHidden>{{ label }}</VisuallyHidden>
          <VisuallyHidden v-if="statusText != null">{{ statusText }}</VisuallyHidden>
          <VisuallyHidden v-if="isDisabled">{{
            t('@astryx.step.status.unavailable')
          }}</VisuallyHidden>
        </template>
        <div
          v-if="hasChildren"
          :hidden="isCompact || undefined"
          class="astryx-step__ot-content">
          <slot><StepperContent :value="children" /></slot>
        </div>
        <Teleport v-if="summaryVisible" :to="summarySlot">
          <div v-bind="stepTheme" class="astryx-step__summary-root">
            <StepLabelRow
              :label="label"
              :progress="progress"
              :status="status"
              :is-disabled="isDisabled"
              :is-active="isActive"
              :is-optional="isOptional"
              :status-text="statusText"
              row-variant="default"
              :leading-space="true">
              <template v-if="showIndicatorInRow" #indicator>
                <StepIndicator
                  :progress="progress"
                  :status="status"
                  :is-disabled="isDisabled"
                  :is-active="isActive"
                  :preset="indicatorPreset"
                  :has-custom="hasCustomIndicator"
                  :step-number="step + 1">
                  <template v-if="hasCustomIndicator">
                    <slot name="indicator"><StepperContent :value="indicator" /></slot>
                  </template>
                </StepIndicator>
              </template>
              <template #endContent>
                <slot name="end-content"><StepperContent v-if="hasEndContent" :value="endContent" /></slot>
              </template>
            </StepLabelRow>
            <span v-if="hasDescription" class="astryx-step__description">{{
              description
            }}</span>
          </div>
        </Teleport>
      </template>
    </template>

    <!-- ==================== VERTICAL (separated) ==================== -->
    <template v-else-if="isVertical">
      <!-- 4px progress bar -->
      <div
        aria-hidden="true"
        v-bind="barTheme"
        :class="verticalBarClasses"
        :style="barTimingStyle" />
      <!-- Body: button wraps only the label area, children render outside -->
      <div class="astryx-step__vertical-body">
        <component
          :is="hasButton ? 'button' : 'div'"
          v-bind="interactiveAttrs"
          :class="separatedInteractiveClasses"
          :style="densityInlineStyle">
          <StepLabelRow
            :label="label"
            :progress="progress"
            :status="status"
            :is-disabled="isDisabled"
            :is-active="isActive"
            :is-optional="isOptional"
            :status-text="statusText"
            row-variant="default"
            :leading-space="true">
            <template v-if="showIndicatorInRow" #indicator>
              <StepIndicator
                :progress="progress"
                :status="status"
                :is-disabled="isDisabled"
                :is-active="isActive"
                :preset="indicatorPreset"
                :has-custom="hasCustomIndicator"
                :step-number="step + 1">
                <template v-if="hasCustomIndicator">
                  <slot name="indicator"><StepperContent :value="indicator" /></slot>
                </template>
              </StepIndicator>
            </template>
            <template #endContent>
              <slot name="end-content"><StepperContent v-if="hasEndContent" :value="endContent" /></slot>
            </template>
          </StepLabelRow>
          <div v-if="hasDescription" :id="descriptionID" :class="descriptionRowClass">
            <span v-bind="descriptionTheme" class="astryx-step__description">{{
              description
            }}</span>
          </div>
        </component>
        <div
          v-if="hasChildren"
          :hidden="isCompact || undefined"
          class="astryx-step__content astryx-step__content--indent"
          :style="contentIndentStyle">
          <slot><StepperContent :value="children" /></slot>
        </div>
      </div>
    </template>

    <!-- ==================== HORIZONTAL (separated) ==================== -->
    <template v-else>
      <!-- 4px progress bar segment for this step -->
      <div
        aria-hidden="true"
        v-bind="barTheme"
        :class="horizontalBarClasses"
        :style="barTimingStyle" />
      <template v-if="isCompact">
        <VisuallyHidden>{{ label }}</VisuallyHidden>
        <VisuallyHidden v-if="statusText != null">{{ statusText }}</VisuallyHidden>
        <VisuallyHidden v-if="isDisabled">{{
          t('@astryx.step.status.unavailable')
        }}</VisuallyHidden>
      </template>
      <component
        :is="hasButton && !isCompact ? 'button' : 'div'"
        v-else
        v-bind="hasButton && !isCompact ? interactiveAttrs : undefined"
        :class="separatedInteractiveClasses"
        :style="densityInlineStyle">
        <StepLabelRow
          :label="label"
          :progress="progress"
          :status="status"
          :is-disabled="isDisabled"
          :is-active="isActive"
          :is-optional="isOptional"
          :status-text="statusText"
          row-variant="default"
          :leading-space="true">
          <template v-if="showIndicatorInRow" #indicator>
            <StepIndicator
              :progress="progress"
              :status="status"
              :is-disabled="isDisabled"
              :is-active="isActive"
              :preset="indicatorPreset"
              :has-custom="hasCustomIndicator"
              :step-number="step + 1">
              <template v-if="hasCustomIndicator">
                <slot name="indicator"><StepperContent :value="indicator" /></slot>
              </template>
            </StepIndicator>
          </template>
          <template #endContent>
            <slot name="end-content"><StepperContent v-if="hasEndContent" :value="endContent" /></slot>
          </template>
        </StepLabelRow>
        <div v-if="hasDescription" :id="descriptionID" :class="descriptionRowClass">
          <span v-bind="descriptionTheme" class="astryx-step__description">{{
            description
          }}</span>
        </div>
      </component>
      <div
        v-if="hasChildren"
        :hidden="isCompact || undefined"
        class="astryx-step__content astryx-step__content--indent"
        :style="contentIndentStyle">
        <slot><StepperContent :value="children" /></slot>
      </div>
      <Teleport v-if="summaryVisible" :to="summarySlot">
        <div v-bind="stepTheme" class="astryx-step__summary-root">
          <StepLabelRow
            :label="label"
            :progress="progress"
            :status="status"
            :is-disabled="isDisabled"
            :is-active="isActive"
            :is-optional="isOptional"
            :status-text="statusText"
            row-variant="default"
            :leading-space="true">
            <template v-if="showIndicatorInRow" #indicator>
              <StepIndicator
                :progress="progress"
                :status="status"
                :is-disabled="isDisabled"
                :is-active="isActive"
                :preset="indicatorPreset"
                :has-custom="hasCustomIndicator"
                :step-number="step + 1">
                <template v-if="hasCustomIndicator">
                  <slot name="indicator"><StepperContent :value="indicator" /></slot>
                </template>
              </StepIndicator>
            </template>
            <template #endContent>
              <slot name="end-content"><StepperContent v-if="hasEndContent" :value="endContent" /></slot>
            </template>
          </StepLabelRow>
          <span v-if="hasDescription" class="astryx-step__description">{{
            description
          }}</span>
        </div>
      </Teleport>
    </template>
  </li>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Stepper/Step.tsx（1925 行）

/**
 * @file Step.vue
 * @input props: step / label / description / status / isDisabled / isOptional /
 *   indicator / density / xstyle / className / style；
 *   slots: default（步骤内容）、indicator（自定义指示器）、end-content（标签行尾内容）
 * @output `<li class="astryx-step" data-progress data-status? data-selected?
 *   aria-current="step"?>`；分离布局的 4px 进度条 + 指示器 + 标签行，或 on-track
 *   布局的轨道连接段 + 节点指示器；可选描述与内容槽。
 * @position Stepper 内单个步骤；进度由父级 activeStep 与自身 step 推导。
 *
 * 逐条对齐官方：
 * - 进度（completed / in-progress / not-started）只由 activeStep 推导；`status`
 *   仅重着色指示器，从不重着色轨道/连接线；
 * - 连接线填充是 ::before 的 scaleX/scaleY 动画；仅「前进恰好一步」播放动画
 *   （duration/delay 由前后 activeStep 推导，经内联 CSS 变量传入，ADR-4）；
 * - 可点击步骤只包标签区（button 不能包含内容槽里的控件），内容槽始终挂载，
 *   紧凑水平布局下用 `hidden` 隐藏以保留本地状态；
 * - 禁用步骤保留 button/焦点/`aria-disabled`，仅阻止激活；
 * - 指示器 glyph 全部 aria-hidden；进度/状态经隐藏文本（VisuallyHidden）与
 *   button 的 aria-label 传达给辅助技术；
 * - 紧凑水平布局下当前步骤的摘要经 Teleport 渲染进 Stepper 的 summary 槽
 *   （官方 createPortal），列表本身仍是完整可访问的有序序列。
 *
 * 缺口（GAP 依赖见 docs/09）：
 * - i18n（共享 i18n（`useComponentTranslator` + generated-english/Stepper））；
 * - 触摸按压模型采用共享 `usePressFeedback` + 简化 overlay（见 README/parity）。
 */

import {
  computed,
  normalizeStyle,
  onBeforeUnmount,
  onMounted,
  useAttrs,
  useId,
  useSlots,
  useTemplateRef,
  watch,
  type CSSProperties,
} from 'vue';
import {cx, interactionOverlayStyles, isRenderable, themeProps, toStyle} from '../../utils';
import type {ClassInput} from '../../utils';
import {useMediaQuery, usePressFeedback} from '../../composables';
import {themeReducesMotion} from '../../motion/themeReducesMotion';
import {VisuallyHidden} from '../VisuallyHidden';
import StepIndicator from './StepIndicator.vue';
import {StepperContent} from './StepperContent';
import StepLabelRow from './StepLabelRow.vue';
import {useStepperInternalContext} from './StepperContext';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Stepper/Step.generated';
import type {StepIndicatorPreset, StepProps} from './Stepper.types';

defineOptions({name: 'AstryxStep', inheritAttrs: false});

const props = withDefaults(defineProps<StepProps>(), {
  description: undefined,
  status: undefined,
  isDisabled: false,
  isOptional: false,
  indicator: 'auto',
  density: undefined,
  xstyle: undefined,
});

registerEnglishFallback(english);
const t = useComponentTranslator();
const pressable = usePressFeedback();
const ctx = useStepperInternalContext();
const slots = useSlots();
const attrs = useAttrs();
const rootEl = useTemplateRef<HTMLLIElement>('rootEl');
const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)', false);
const descriptionID = `astryx-step-description-${useId()}`;

/** 官方 ref 转发到根 `<li>`。 */
defineExpose({el: rootEl});

// ---------------------------------------------------------------------------
// 上下文 / 派生状态
// ---------------------------------------------------------------------------

const isVertical = computed(() => ctx.orientation === 'vertical');
const isOnTrack = computed(() => ctx.indicatorPosition === 'on-track');
const isCompact = computed(() => ctx.isCompact);
const summarySlot = computed(() => ctx.summarySlot);
const density = computed(() => props.density ?? ctx.density);
const onStepClick = computed(() => ctx.onStepClick);

const hasChildren = computed(() => slots.default != null || isRenderable(props.children));
const hasEndContent = computed(() => isRenderable(props.endContent));
const hasCustomIndicator = computed(() =>
  slots.indicator != null || (props.indicator != null && typeof props.indicator !== 'string'),
);
const hasDescription = computed(
  () => props.description != null && props.description !== '',
);

/** 官方 isRenderable(indicatorProp) 判定：非字符串或具名插槽即自定义节点。 */
const indicatorPreset = computed(() =>
  hasCustomIndicator.value ? 'auto' : ((props.indicator as StepIndicatorPreset | undefined) ?? 'auto'),
);
const hasIndicator = computed(() => indicatorPreset.value !== 'none');

const progress = computed<'completed' | 'in-progress' | 'not-started'>(() => {
  const active = ctx.activeStep;
  if (props.step === active) return 'in-progress';
  return props.step < active ? 'completed' : 'not-started';
});
const isActive = computed(() => progress.value === 'in-progress');
/** 官方 hasButton = onStepClick != null && !isCompact。 */
const hasButton = computed(
  () => onStepClick.value != null && !isCompact.value,
);
/** 禁用步骤保留 button（焦点 + aria-disabled），仅阻止激活。 */
const isClickable = computed(() => hasButton.value && !props.isDisabled);

const isBarFilled = computed(
  () => progress.value === 'completed' || progress.value === 'in-progress',
);

// ---------------------------------------------------------------------------
// 步骤注册（官方 useLayoutEffect：首帧前计数，避免先展开再收起）
// ---------------------------------------------------------------------------

let unregisterStep: (() => void) | null = null;

function registerStep(): void {
  unregisterStep?.();
  unregisterStep = ctx.registerStep(props.step, {
    getIsDisabled: () => props.isDisabled,
  });
}

onMounted(registerStep);
watch(() => [props.step, props.isDisabled] as const, registerStep);
onBeforeUnmount(() => {
  unregisterStep?.();
  unregisterStep = null;
});

// ---------------------------------------------------------------------------
// 可访问文本
// ---------------------------------------------------------------------------

/** 官方 statusText：error/warning 播报语义状态，success/已完成播报 completed。 */
const statusText = computed<string | null>(() => {
  if (props.status === 'error') return t('@astryx.step.status.error');
  if (props.status === 'warning') return t('@astryx.step.status.warning');
  if (props.status === 'success' || progress.value === 'completed') {
    return t('@astryx.step.status.completed');
  }
  return null;
});

const stepAriaLabel = computed(() =>
  statusText.value != null
    ? t('@astryx.step.goToStepWithStatus', {
        stepNumber: props.step + 1,
        label: props.label,
        status: statusText.value,
      })
    : t('@astryx.step.goToStep', {
        stepNumber: props.step + 1,
        label: props.label,
      }),
);

// ---------------------------------------------------------------------------
// 连接线填充动画（官方 CONNECTOR FILL 块）
// ---------------------------------------------------------------------------

/** 官方 FILL_SPAN_TIME = --duration-medium。 */
const FILL_SPAN_TIME = 'var(--duration-medium)';
const OT_ARRIVAL_SHARE_H = 0.5;
const OT_ARRIVAL_SHARE_V = 0.3;
const OT_RAIL_SHARE_OF_LEAVING = 0.25;

function fillTimeSlice(time: string, factor: number): string {
  if (factor <= 0) return '0s';
  if (factor === 1) return time;
  return `calc(${time} * ${Number(factor.toFixed(4))})`;
}

interface Timing {
  duration: string;
  delay: string;
}

/** 官方 fillTiming：只有「前进恰好一步」且落在动画跨度上的段有时长。 */
function fillTiming(spanIndex: number, offset: number, share: number): Timing {
  const isSingleAdvance = ctx.activeStep === ctx.previousActiveStep + 1;
  if (
    !isSingleAdvance ||
    spanIndex !== ctx.previousActiveStep ||
    prefersReducedMotion.value ||
    themeReducesMotion(rootEl.value)
  ) {
    return {duration: '0s', delay: '0s'};
  }
  return {
    duration: fillTimeSlice(FILL_SPAN_TIME, share),
    delay: fillTimeSlice(FILL_SPAN_TIME, offset),
  };
}

function timingStyle(timing: Timing): CSSProperties {
  return {
    '--astryx-step-fill-duration': timing.duration,
    '--astryx-step-fill-delay': timing.delay,
  } as CSSProperties;
}

const barTimingStyle = computed(() => timingStyle(fillTiming(props.step - 1, 0, 1)));

const arrivalShare = computed(() =>
  isVertical.value ? OT_ARRIVAL_SHARE_V : OT_ARRIVAL_SHARE_H,
);
const leavingShare = computed(() => 1 - arrivalShare.value);
const hasContentSeg = computed(() => isVertical.value && hasChildren.value);
const railShare = computed(
  () => leavingShare.value * (hasContentSeg.value ? OT_RAIL_SHARE_OF_LEAVING : 1),
);
const contentShare = computed(() => leavingShare.value - railShare.value);

const beforeTimingStyle = computed(() =>
  timingStyle(
    fillTiming(props.step - 1, leavingShare.value, arrivalShare.value),
  ),
);
const railTimingStyle = computed(() =>
  timingStyle(fillTiming(props.step, 0, railShare.value)),
);
const contentTimingStyle = computed(() =>
  timingStyle(
    fillTiming(props.step, railShare.value, contentShare.value),
  ),
);

// ---------------------------------------------------------------------------
// 主题属性 / 类名 / 样式
// ---------------------------------------------------------------------------


/** 官方 themeProps('step', {progress, status, selected})。 */
const stepTheme = computed(() =>
  themeProps('step', {
    progress: progress.value,
    status: props.status ?? undefined,
    selected: isActive.value ? 'selected' : null,
  }),
);
/** 官方 bar / connector / label / description 主题目标。 */
const barTheme = computed(() => themeProps('step-bar'));
const connectorTheme = computed(() => themeProps('step-connector'));
const descriptionTheme = computed(() =>
  themeProps('step-description', {
    progress: progress.value,
    status: props.status ?? undefined,
  }),
);

const rootModifierClass = computed(() => {
  if (isOnTrack.value) {
    return isVertical.value
      ? 'astryx-step--ontrack-vertical'
      : 'astryx-step--ontrack-horizontal';
  }
  return isVertical.value ? 'astryx-step--vertical' : 'astryx-step--horizontal';
});

function rootBind() {
  const {class: callerClass, style: callerStyle, ...rest} = attrs;
  const {class: themeClass, ...themeAttrs} = stepTheme.value;
  const bind: Record<string, unknown> = {
    ...rest,
    ...themeAttrs,
    class: cx(
      themeClass,
      rootModifierClass.value,
      props.className,
      callerClass as ClassInput,
    ),
  };
  const style = toStyle(props.xstyle, callerStyle == null ? undefined : normalizeStyle([callerStyle]) as CSSProperties);
  if (style != null) bind.style = style;
  return bind;
}

// --- 密度 ---
const separatedDensityInline = computed(() =>
  density.value === 'spacious' ? 'var(--spacing-3)' : 'var(--spacing-2)',
);
const densitySpace = computed(() =>
  density.value === 'compact'
    ? 'var(--spacing-1)'
    : density.value === 'spacious'
      ? 'var(--spacing-3)'
      : 'var(--spacing-2)',
);
const densityInlineStyle = computed<CSSProperties>(
  () =>
    ({'--astryx-step-density-inline': separatedDensityInline.value}) as CSSProperties,
);
const densitySpaceStyle = computed<CSSProperties>(
  () => ({'--astryx-step-density-space': densitySpace.value}) as CSSProperties,
);
const densityBlockStyle = computed<CSSProperties>(
  () => ({'--astryx-step-density-space': densitySpace.value}) as CSSProperties,
);
const railBridgeStyle = computed<CSSProperties>(
  () =>
    ({
      '--astryx-step-density-space': densitySpace.value,
      '--astryx-step-rail-bridge-margin': `calc(-1 * ${densitySpace.value})`,
    }) as CSSProperties,
);

const densityClass = computed(() =>
  density.value === 'compact'
    ? 'astryx-step__density--compact'
    : density.value === 'spacious'
      ? 'astryx-step__density--spacious'
      : 'astryx-step__density--balanced',
);

const descriptionRowClass = computed(() =>
  hasIndicator.value
    ? 'astryx-step__description-row astryx-step__description-row--with-indicator'
    : 'astryx-step__description-row',
);

/** 官方 contentIndent(inlinePad, gutter)：经内联变量 + 类规则（ADR-4）。 */
const contentIndentStyle = computed<CSSProperties>(() => {
  const inlinePad = isOnTrack.value && isVertical.value
    ? densitySpace.value
    : separatedDensityInline.value;
  const gutter = (isOnTrack.value && isVertical.value) || hasIndicator.value
    ? 'var(--spacing-6)'
    : '0px';
  return {
    '--astryx-step-content-inline-pad': inlinePad,
    '--astryx-step-content-gutter': gutter,
  } as CSSProperties;
});

/** 官方 iconLabelNode 中 indicator 的显示条件（紧凑 on-track 摘要不重复指示器）。 */
const showIndicatorInRow = computed(
  () => hasIndicator.value && (!isCompact.value || !isOnTrack.value),
);

// --- 交互元素（button / div 同结构，官方按 hasButton 切换标签） ---
const interactiveAttrs = computed(() => {
  if (!hasButton.value) return undefined;
  return {
    type: 'button',
    onClick: handleClick,
    'aria-label': stepAriaLabel.value,
    'aria-describedby': hasDescription.value ? descriptionID : undefined,
    'aria-disabled': props.isDisabled || undefined,
    ...pressable,
  };
});

function handleClick(): void {
  if (isClickable.value && onStepClick.value != null) {
    onStepClick.value(props.step);
  }
}

/** 官方每次点击都重新解析紧凑控件目标（见 Stepper adjacentEnabledStep）。 */

const separatedInteractiveClasses = computed(() =>
  hasButton.value
    ? [
        'astryx-step__button',
        'astryx-step__overlay',
        interactionOverlayStyles.backgroundColor,
        'astryx-step__focus-visible',
        densityClass.value,
        'astryx-step__density-inline',
      ]
    : [densityClass.value, 'astryx-step__density-inline'],
);

const onTrackVerticalInteractiveClasses = computed(() =>
  hasButton.value
    ? [
        'astryx-step__interactive',
        'astryx-step__overlay',
        interactionOverlayStyles.backgroundColor,
        'astryx-step__focus-visible',
        'astryx-step__ot-row-wrap',
        'astryx-step__ot-row-pad-v',
      ]
    : ['astryx-step__ot-row-wrap', 'astryx-step__ot-row-pad-v'],
);

const onTrackHorizontalInteractiveClasses = computed(() =>
  hasButton.value
    ? [
        'astryx-step__interactive',
        'astryx-step__overlay',
        interactionOverlayStyles.backgroundColor,
        'astryx-step__focus-visible',
        'astryx-step__ot-col-wrap',
        'astryx-step__ot-pad-block',
      ]
    : ['astryx-step__ot-col-wrap', 'astryx-step__ot-pad-block'],
);

// --- 分离布局的进度条 ---
const verticalBarClasses = computed(() => [
  'astryx-step__bar',
  'astryx-step__bar--vertical',
  'astryx-step__connector',
  'astryx-step__connector-timing',
  isBarFilled.value
    ? 'astryx-step__connector--fill-v'
    : 'astryx-step__connector--empty-v',
]);
const horizontalBarClasses = computed(() => [
  'astryx-step__bar',
  'astryx-step__bar--horizontal',
  'astryx-step__connector',
  'astryx-step__connector-timing',
  isBarFilled.value
    ? 'astryx-step__connector--fill-h'
    : 'astryx-step__connector--empty-h',
]);

// --- on-track 连接段 ---
const beforeFilled = computed(() => props.step <= ctx.activeStep);
const afterFilled = computed(() => props.step < ctx.activeStep);
const fillClassV = computed(() =>
  isVertical.value
    ? beforeFilled.value
      ? 'astryx-step__connector--fill-v'
      : 'astryx-step__connector--empty-v'
    : '',
);
const afterFillClassV = computed(() =>
  afterFilled.value
    ? 'astryx-step__connector--fill-v'
    : 'astryx-step__connector--empty-v',
);
const fillClassH = computed(() =>
  beforeFilled.value
    ? 'astryx-step__connector--fill-h'
    : 'astryx-step__connector--empty-h',
);
const afterFillClassH = computed(() =>
  afterFilled.value
    ? 'astryx-step__connector--fill-h'
    : 'astryx-step__connector--empty-h',
);

const leadSegClassesV = computed(() => [
  'astryx-step__connector',
  'astryx-step__ot-seg-base-v',
  'astryx-step__ot-seg-lead-v',
  'astryx-step__connector-timing',
  hasIndicator.value && 'astryx-step__ot-gap-lead-v',
  fillClassV.value,
  'astryx-step__ot-hidden-first',
]);
const railSegClassesV = computed(() => [
  'astryx-step__connector',
  'astryx-step__ot-seg-base-v',
  'astryx-step__ot-seg-flex-v',
  'astryx-step__connector-timing',
  hasIndicator.value && 'astryx-step__ot-gap-rail-v',
  afterFillClassV.value,
  'astryx-step__ot-hidden-last',
]);
const leadSegStyleV = computed<CSSProperties>(() => ({
  ...densitySpaceStyle.value,
  ...beforeTimingStyle.value,
}));
const railSegStyleV = computed<CSSProperties>(() => ({
  ...railTimingStyle.value,
}));

const contentSegClassesV = computed(() => [
  'astryx-step__connector',
  'astryx-step__ot-content-seg-v',
  'astryx-step__connector-timing',
  afterFillClassV.value,
  'astryx-step__ot-hidden-last',
]);
const contentSegStyleV = computed<CSSProperties>(() => ({
  ...densitySpaceStyle.value,
  '--astryx-step-content-seg-inline-start': `calc(${densitySpace.value} + (var(--spacing-4) - var(--spacing-1)) / 2)`,
  ...contentTimingStyle.value,
}) as CSSProperties);

const leadSegClassesH = computed(() => [
  'astryx-step__ot-seg-h',
  'astryx-step__connector',
  'astryx-step__connector-timing',
  hasIndicator.value && 'astryx-step__ot-gap-lead-h',
  fillClassH.value,
  'astryx-step__ot-hidden-first',
]);
const railSegClassesH = computed(() => [
  'astryx-step__ot-seg-h',
  'astryx-step__connector',
  'astryx-step__connector-timing',
  hasIndicator.value && 'astryx-step__ot-gap-rail-h',
  afterFillClassH.value,
  'astryx-step__ot-hidden-last',
]);
const leadSegStyleH = computed<CSSProperties>(() => ({
  ...beforeTimingStyle.value,
}));
const railSegStyleH = computed<CSSProperties>(() => ({
  ...railTimingStyle.value,
}));

/** 官方 summaryNode：仅紧凑布局的当前步骤、且摘要槽已挂载时渲染。 */
const summaryVisible = computed(
  () => isCompact.value && isActive.value && summarySlot.value != null,
);
</script>

<style>
@layer astryx-base {
  /* ===================== 根元素（四种布局） ===================== */

  /* 官方 styles.verticalRoot */
  .astryx-step--vertical {
    display: flex;
    flex-direction: row;
    align-items: stretch;
    position: relative;
    gap: var(--spacing-0-5);
  }

  /* 官方 styles.horizontalStep */
  .astryx-step--horizontal {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    flex: 1;
    min-width: 0;
  }

  /* 官方 styles.otVerticalRoot */
  .astryx-step--ontrack-vertical {
    display: flex;
    flex-direction: column;
    position: relative;
  }

  /* 官方 styles.otHorizontalRoot */
  .astryx-step--ontrack-horizontal {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }

  /* ===================== 进度条（分离布局） ===================== */

  /* 官方 styles.verticalBar */
  .astryx-step__bar--vertical {
    width: var(--spacing-1);
    border-radius: var(--radius-full);
    flex-shrink: 0;
    align-self: stretch;
  }

  /* 官方 styles.horizontalBar */
  .astryx-step__bar--horizontal {
    width: 100%;
    height: var(--spacing-1);
    border-radius: var(--radius-full);
    flex-shrink: 0;
    margin-bottom: var(--spacing-0-5);
  }

  /* 官方 styles.verticalBody */
  .astryx-step__vertical-body {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }

  /* ===================== 连接线填充 ===================== */

  /* 官方 styles.connectorTrack（段本身是未填充轨道；accent 填充是 ::before）。 */
  .astryx-step__connector {
    position: relative;
    background-color: var(--color-border);
  }
  .astryx-step__connector::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background-color: var(--color-accent);
    transition-property: transform;
    transition-duration: var(--duration-medium);
    transition-timing-function: linear;
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-step__connector::before {
      transition-duration: 0s;
    }
  }

  /* 官方 styles.connectorTiming：每段的时长/延迟切片经内联变量传入（ADR-4）。 */
  .astryx-step__connector-timing::before {
    transition-duration: var(--astryx-step-fill-duration);
    transition-delay: var(--astryx-step-fill-delay);
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-step__connector-timing::before {
      transition-duration: 0s;
      transition-delay: 0s;
    }
  }

  /* 官方 connectorFillV / connectorEmptyV：垂直轨道沿块轴增长，锚定物理顶部。 */
  .astryx-step__connector--fill-v::before {
    transform-origin: center top;
    transform: scaleY(1);
  }
  .astryx-step__connector--empty-v::before {
    transform-origin: center top;
    transform: scaleY(0);
  }

  /* 官方 connectorFillH / connectorEmptyH：水平轨道沿阅读方向增长；RTL 物理翻转。 */
  .astryx-step__connector--fill-h::before {
    transform-origin: left center;
    transform: scaleX(1);
  }
  .astryx-step__connector--fill-h:is([dir='rtl'] *)::before {
    transform-origin: right center;
  }
  .astryx-step__connector--empty-h::before {
    transform-origin: left center;
    transform: scaleX(0);
  }
  .astryx-step__connector--empty-h:is([dir='rtl'] *)::before {
    transform-origin: right center;
  }

  /* ===================== 标签 / 描述 / 内容 ===================== */

  /* 官方 styles.description（label/optional 在 StepLabelRow.vue）。 */
  .astryx-step__description {
    display: block;
    font-size: var(--text-supporting-size);
    line-height: var(--spacing-4);
    color: var(--color-text-secondary);
  }

  /* 官方 styles.descriptionRow / descriptionRowWithIndicator。 */
  .astryx-step__description-row {
    padding-inline-start: var(--spacing-0);
  }
  .astryx-step__description-row--with-indicator {
    padding-inline-start: var(--spacing-6);
  }

  /* 官方 styles.stepContent / otContent。 */
  .astryx-step__content,
  .astryx-step__ot-content {
    padding-top: var(--spacing-2);
  }

  /* 官方 styles.contentIndent：内联变量 + 类规则（ADR-4）。 */
  .astryx-step__content--indent {
    padding-inline-start: calc(
      var(--astryx-step-content-inline-pad) + var(--astryx-step-content-gutter)
    );
    padding-inline-end: var(--astryx-step-content-inline-pad);
  }

  /* ===================== 密度 ===================== */

  /* 官方 styles.densityCompact / densityBalanced / densitySpacious。 */
  .astryx-step__density--compact {
    padding-block: var(--spacing-1);
  }
  .astryx-step__density--balanced {
    padding-block: var(--spacing-2);
  }
  .astryx-step__density--spacious {
    padding-block: var(--spacing-3);
  }

  /* 官方 styles.densityInline。 */
  .astryx-step__density-inline {
    padding-inline: var(--astryx-step-density-inline);
  }

  /* ===================== 可交互表面 ===================== */

  /* 官方 styles.buttonReset */
  .astryx-step__button {
    text-align: start;
    align-items: stretch;
    display: flex;
    flex-direction: column;
    width: 100%;
    cursor: pointer;
    border-radius: var(--radius-element);
    transition-property: background-color;
    transition-duration: var(--duration-fast-min);
    transition-timing-function: var(--ease-standard);
    background-color: transparent;
  }
  .astryx-step__button:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-step__button {
      transition-duration: 0s;
    }
  }

  /* 官方 styles.otInteractive */
  .astryx-step__interactive {
    box-sizing: border-box;
    text-align: start;
    cursor: pointer;
    border-radius: var(--radius-element);
    transition-property: background-color;
    transition-duration: var(--duration-fast-min);
    transition-timing-function: var(--ease-standard);
    background-color: transparent;
  }
  .astryx-step__interactive:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-step__interactive {
      transition-duration: 0s;
    }
  }

  /* 官方 focusOutlineStyles.focusVisible（共享模块，按契约内联到组件样式）。 */
  .astryx-step__focus-visible {
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
  }
  .astryx-step__focus-visible:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  /* ===================== ON-TRACK 布局 ===================== */

  /* 官方 styles.otRowWrap / otColWrap */
  .astryx-step__ot-row-wrap {
    display: flex;
    flex-direction: row;
    align-items: stretch;
    gap: var(--spacing-2);
    width: 100%;
  }
  .astryx-step__ot-col-wrap {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    width: 100%;
  }

  /* 官方 styles.otIndicatorColV */
  .astryx-step__ot-indicator-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: var(--spacing-4);
    flex-shrink: 0;
    align-self: stretch;
  }

  /* 官方 styles.otSegBaseV / otSegFlexV / otSegLeadV */
  .astryx-step__ot-seg-base-v {
    width: var(--spacing-1);
    flex-shrink: 0;
    border-radius: 0;
  }
  .astryx-step__ot-seg-flex-v {
    flex-grow: 1;
    flex-shrink: 1;
    flex-basis: 0;
    min-height: var(--spacing-2);
  }
  .astryx-step__ot-seg-lead-v {
    height: var(--astryx-step-density-space);
  }

  /*
   * 官方 styles.otSegGapLeadV / otSegGapRailV / otSegGapLeadH / otSegGapRailH。
   * CONNECTOR_GAP = max(0px, min(var(--step-connector-gap, 0px), var(--spacing-2)))。
   */
  .astryx-step__ot-gap-lead-v {
    clip-path: inset(0 0 max(0px, min(var(--step-connector-gap, 0px), var(--spacing-2))) 0);
  }
  .astryx-step__ot-gap-rail-v {
    clip-path: inset(max(0px, min(var(--step-connector-gap, 0px), var(--spacing-2))) 0 0 0);
  }
  .astryx-step__ot-gap-lead-h {
    clip-path: inset(0 max(0px, min(var(--step-connector-gap, 0px), var(--spacing-2))) 0 0);
  }
  .astryx-step__ot-gap-lead-h:is([dir='rtl'] *) {
    clip-path: inset(0 0 0 max(0px, min(var(--step-connector-gap, 0px), var(--spacing-2))));
  }
  .astryx-step__ot-gap-rail-h {
    clip-path: inset(0 0 0 max(0px, min(var(--step-connector-gap, 0px), var(--spacing-2))));
  }
  .astryx-step__ot-gap-rail-h:is([dir='rtl'] *) {
    clip-path: inset(0 max(0px, min(var(--step-connector-gap, 0px), var(--spacing-2))) 0 0);
  }

  /* 官方 styles.otTrackRowH / otSegH */
  .astryx-step__ot-track-row-h {
    display: flex;
    flex-direction: row;
    align-items: center;
    width: 100%;
  }
  .astryx-step__ot-seg-h {
    height: var(--spacing-1);
    flex: 1;
    min-width: var(--spacing-2);
    border-radius: 0;
  }

  /* 官方 styles.otSegHiddenIfFirst / otSegHiddenIfLast（结构上按自身 <li> 位置隐藏）。 */
  .astryx-step__ot-hidden-first {
    visibility: visible;
  }
  .astryx-step__ot-hidden-first:is(.astryx-step:first-child *) {
    visibility: hidden;
  }
  .astryx-step__ot-hidden-last {
    visibility: visible;
  }
  .astryx-step__ot-hidden-last:is(.astryx-step:last-child *) {
    visibility: hidden;
  }

  /* 官方 styles.otBodyV */
  .astryx-step__ot-body-v {
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    flex: 1;
    gap: var(--spacing-0-5);
    min-width: 0;
  }

  /* 官方 styles.otLabelWrapH */
  .astryx-step__ot-label-wrap-h {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: var(--spacing-0-5);
    text-align: center;
  }

  /* 官方 styles.otContentWrapV / otContentSegV */
  .astryx-step__ot-content-wrap-v {
    position: relative;
  }
  .astryx-step__ot-content-seg-v {
    position: absolute;
    inset-block: 0;
    inset-inline-start: var(--astryx-step-content-seg-inline-start);
    width: var(--spacing-1);
  }

  /* 官方动态间距：otRowPadV / otRailBridgeV / otPadBlock / otMarginTop（内联变量 + 类）。 */
  .astryx-step__ot-row-pad-v {
    padding-block: var(--astryx-step-density-space);
    padding-inline: var(--astryx-step-density-space);
  }
  .astryx-step__ot-rail-bridge {
    margin-block: var(--astryx-step-rail-bridge-margin);
  }
  .astryx-step__ot-pad-block {
    padding-block: var(--astryx-step-density-space);
  }
  .astryx-step__ot-margin-top {
    margin-top: var(--astryx-step-density-space);
  }

  /* 官方 styles.summaryRoot（紧凑摘要里当前步骤的根）。 */
  .astryx-step__summary-root {
    align-items: center;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0-5);
    min-width: 0;
  }
}
</style>

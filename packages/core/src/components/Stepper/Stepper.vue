<template>
  <!-- 水平 Stepper 有两个根：frame 承载公开布局样式，语义 <ol> 保留主题目标/ref/props。 -->
  <div v-if="isHorizontal" v-bind="frameBind()">
    <ol ref="rootEl" v-bind="listBind()">
      <!--
        每个 Step 自己渲染进度条段；父级不做 children 自省——步骤从 context 推导状态。
      -->
      <slot><StepperContent v-if="hasChildren" :value="children" /></slot>
    </ol>
    <div v-if="showsSummary" v-bind="summaryBind">
      <IconButton
        v-if="showsControls"
        variant="ghost"
        icon="chevronLeft"
        :label="t('@astryx.stepper.previousStep')"
        :tooltip="t('@astryx.stepper.previousStep')"
        :is-disabled="prevTarget == null"
        @click="activate(-1)">
        <template #icon>
          <Icon icon="chevronLeft" class="astryx-stepper__rtl-mirror" />
        </template>
      </IconButton>
      <!-- 上方 <ol> 仍带全部步骤名与状态；这个视觉行对辅助技术隐藏，避免重复播报。 -->
      <div
        :ref="setSummarySlot"
        aria-hidden="true"
        class="astryx-stepper__summary-body" />
      <IconButton
        v-if="showsControls"
        variant="ghost"
        icon="chevronRight"
        :label="t('@astryx.stepper.nextStep')"
        :tooltip="t('@astryx.stepper.nextStep')"
        :is-disabled="nextTarget == null"
        @click="activate(1)">
        <template #icon>
          <Icon icon="chevronRight" class="astryx-stepper__rtl-mirror" />
        </template>
      </IconButton>
    </div>
  </div>
  <!-- 垂直 Stepper 没有 frame，<ol> 同时是根与主题目标。 -->
  <ol v-else ref="rootEl" v-bind="listBind()">
    <slot><StepperContent v-if="hasChildren" :value="children" /></slot>
  </ol>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Stepper/Stepper.tsx（582 行）

/**
 * @file Stepper.vue
 * @input props: activeStep / orientation / onStepClick / label / density /
 *   indicatorPosition / horizontalOptions / xstyle / className / style；
 *   默认插槽 = Step 列表
 * @output 语义 `<ol class="astryx-stepper" data-orientation data-indicator-position
 *   aria-label>`（水平时外包 `.astryx-stepper-frame`；窄宽度下追加
 *   `.astryx-stepper-summary` + 上一步/下一步控件 + 摘要 Portal 槽）
 * @position Stepper 容器：发布 activeStep / previousActiveStep / orientation /
 *   density / indicatorPosition / registerStep 等上下文，Step 据此渲染。
 *
 * 逐条对齐官方：
 * - 用有序列表表述「序列进度」而非 nav landmark；当前步 `aria-current="step"` 由 Step 输出；
 * - 水平 Stepper 实测宽度（ResizeObserver）÷ 步骤数 < minimumStepWidth 时进入紧凑布局：
 *   标签与点击目标离开 DOM，当前步骤标签 + 控件进入列表之外的 summary 行；
 * - 上一步/下一步控件是真实可聚焦按钮，跳过禁用步骤，且点击时重新解析目标；
 * - 连接线填充只对「前进恰好一步」动画：previousActiveStep 为上一次渲染的 activeStep。
 *
 * 缺口（GAP 依赖见 docs/09）：
 * - i18n（共享 i18n（`useComponentTranslator` + generated-english/Stepper））；
 * - `withLabelAndControls` 之外的紧凑变体仅影响 summary 行的渲染，已对齐；
 * - 步骤注册使用 onMounted/watch（官方 useLayoutEffect 的 Vue 等价物），
 *   首次挂载的紧凑切换发生在同一轮微任务内，见 parity 文档。
 */

import {
  computed,
  nextTick,
  normalizeStyle,
  onBeforeUnmount,
  onMounted,
  provide,
  reactive,
  ref,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
  type CSSProperties,
} from 'vue';
import {cx, isRenderable, themeProps, toStyle} from '../../utils';
import type {ClassInput} from '../../utils';
import {Icon} from '../Icon';
import {IconButton} from '../IconButton';
import {StepperContent} from './StepperContent';
import {
  StepperContext,
  StepperInternalContext,
} from './StepperContext';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Stepper/Stepper.generated';
import type {
  StepperCollapsedVariant,
  StepperProps,
  StepperRegistrationOptions,
} from './Stepper.types';

defineOptions({name: 'AstryxStepper', inheritAttrs: false});

const props = withDefaults(defineProps<StepperProps>(), {
  orientation: 'horizontal',
  onStepClick: undefined,
  label: undefined,
  density: 'balanced',
  indicatorPosition: 'separated',
  horizontalOptions: undefined,
  xstyle: undefined,
});

const emit = defineEmits<{stepClick: [index: number]}>();

registerEnglishFallback(english);
const t = useComponentTranslator();
const attrs = useAttrs();
const hasChildren = computed(() => isRenderable(props.children));

/** 官方 DEFAULT_MIN_STEP_WIDTH / DEFAULT_COLLAPSED_VARIANT。 */
const DEFAULT_MIN_STEP_WIDTH = 112;
const DEFAULT_COLLAPSED_VARIANT: StepperCollapsedVariant =
  'withLabelAndControls';

const label = computed(() => props.label ?? t('@astryx.stepper.label'));
const minimumStepWidth = computed(
  () => props.horizontalOptions?.minimumStepWidth ?? DEFAULT_MIN_STEP_WIDTH,
);
const collapsedVariant = computed(
  () => props.horizontalOptions?.collapsedVariant ?? DEFAULT_COLLAPSED_VARIANT,
);
const isHorizontal = computed(() => props.orientation === 'horizontal');

/**
 * 官方 `onStepClick` 回调 + Vue 习惯的 `stepClick` 事件同时派发；
 * 上下文里发布包装函数，使内置 Step 的点击与紧凑控件导航走同一条路径。
 */
const onStepClick = computed<((index: number) => void) | null>(() =>
  props.onStepClick == null ? null : (index: number) => emitStepClick(index),
);

// ---------------------------------------------------------------------------
// 步骤注册（官方 stepCountsRef / disabledGettersRef / registrationRevision）
// ---------------------------------------------------------------------------

const stepCounts = new Map<number, number>();
const disabledGetters = new Map<number, Set<() => boolean>>();
const stepCount = ref(0);
/** 禁用态变化可能不改变总数，用 revision 提醒父级刷新紧凑控件可用性。 */
const registrationRevision = ref(0);

function registerStep(
  index: number,
  options?: StepperRegistrationOptions,
): () => void {
  const prev = stepCounts.get(index) ?? 0;
  stepCounts.set(index, prev + 1);
  if (prev + 1 > 1 && import.meta.env.DEV) {
    console.warn(
      `[Stepper] Duplicate step index ${index}: two <Step> elements share the same \`step\` value. ` +
        'This breaks `aria-current="step"` and causes both to show as active simultaneously.',
    );
  }

  const getIsDisabled = options?.getIsDisabled;
  if (getIsDisabled) {
    const getters = disabledGetters.get(index) ?? new Set();
    getters.add(getIsDisabled);
    disabledGetters.set(index, getters);
  }

  stepCount.value += 1;
  registrationRevision.value += 1;

  return () => {
    const cur = stepCounts.get(index) ?? 1;
    if (cur <= 1) stepCounts.delete(index);
    else stepCounts.set(index, cur - 1);

    if (getIsDisabled) {
      const getters = disabledGetters.get(index);
      getters?.delete(getIsDisabled);
      if (getters?.size === 0) disabledGetters.delete(index);
    }

    stepCount.value -= 1;
    registrationRevision.value += 1;
  };
}

// ---------------------------------------------------------------------------
// 上一次渲染的 activeStep（连接线填充动画的方向/距离）
// ---------------------------------------------------------------------------

/**
 * 官方在渲染期由 state 推导（避免 effect 晚于 paint 导致首帧动画错误）。
 * Vue 中等价物是默认 `flush: 'pre'` 的 watch：它在组件更新前、且对同一轮
 * 多次修改只回调一次，old 值即「上一次已渲染」的 activeStep。
 */
const previousActiveStep = ref(props.activeStep);
watch(
  () => props.activeStep,
  (_current, previous) => {
    previousActiveStep.value = previous;
  },
);

// ---------------------------------------------------------------------------
// 宽度测量（官方 observeResize，回调同步给出首次宽度）
// ---------------------------------------------------------------------------

const rootWidth = shallowRef(0);
const rootEl = useTemplateRef<HTMLOListElement>('rootEl');
let resizeObserver: ResizeObserver | null = null;

function detachResize(): void {
  resizeObserver?.disconnect();
  resizeObserver = null;
}

function attachResize(): void {
  detachResize();
  const el = rootEl.value;
  if (el == null || !isHorizontal.value) return;
  // 官方 observeResize 订阅时同步回调一次，避免先绘制未收起的 Stepper。
  rootWidth.value = el.clientWidth;
  if (typeof ResizeObserver === 'undefined') return;
  resizeObserver = new ResizeObserver(entries => {
    const entry = entries[0];
    if (entry != null) {
      rootWidth.value = (entry.target as HTMLElement).clientWidth;
    }
  });
  resizeObserver.observe(el);
}

onMounted(attachResize);
watch(
  () => props.orientation,
  () => {
    rootWidth.value = 0;
    void nextTick(attachResize);
  },
  {flush: 'post'},
);
onBeforeUnmount(detachResize);

// ---------------------------------------------------------------------------
// 紧凑布局 / 摘要槽
// ---------------------------------------------------------------------------

/**
 * 官方 isCompact：水平 + 已有宽度 + 已有步骤数，且每步平均宽度小于阈值。
 * 任一值为 0 表示还没拿到所需信息（SSR、观察器触发/步骤注册前）——先完整渲染。
 */
const isCompact = computed(
  () =>
    isHorizontal.value &&
    rootWidth.value > 0 &&
    stepCount.value > 0 &&
    rootWidth.value / stepCount.value < minimumStepWidth.value,
);

const summarySlot = shallowRef<HTMLElement | null>(null);

function setSummarySlot(el: unknown): void {
  summarySlot.value = el instanceof HTMLElement ? el : null;
}

const showsControls = computed(
  () =>
    collapsedVariant.value === 'withLabelAndControls' &&
    onStepClick.value != null,
);
const showsSummary = computed(
  () => isCompact.value && collapsedVariant.value !== 'hiddenLabel',
);

// ---------------------------------------------------------------------------
// 摘要控件目标解析（跳过禁用步骤）
// ---------------------------------------------------------------------------

function adjacentEnabledStep(delta: -1 | 1): number | null {
  let target: number | null = null;
  for (const index of stepCounts.keys()) {
    const getters = disabledGetters.get(index);
    if (getters != null) {
      let disabled = false;
      for (const getIsDisabled of getters) {
        if (getIsDisabled()) {
          disabled = true;
          break;
        }
      }
      if (disabled) continue;
    }
    if (
      delta === -1
        ? index < props.activeStep && (target == null || index > target)
        : index > props.activeStep && (target == null || index < target)
    ) {
      target = index;
    }
  }
  return target;
}

/** 渲染期快照（registrationRevision 参与依赖：禁用态变化也会刷新控件）。 */
const prevTarget = computed(() => {
  void registrationRevision.value;
  return adjacentEnabledStep(-1);
});
const nextTarget = computed(() => {
  void registrationRevision.value;
  return adjacentEnabledStep(1);
});

/** 激活时重新解析目标（避免使用可能已过期的渲染期快照）。 */
function activate(delta: -1 | 1): void {
  if (onStepClick.value == null) return;
  const target = adjacentEnabledStep(delta);
  if (target != null) emitStepClick(target);
}

function emitStepClick(index: number): void {
  props.onStepClick?.(index);
  emit('stepClick', index);
}

// ---------------------------------------------------------------------------
// 上下文
// ---------------------------------------------------------------------------

const contextFields = {
  activeStep: computed(() => props.activeStep),
  previousActiveStep: computed(() => previousActiveStep.value),
  orientation: computed(() => props.orientation),
  isNonLinear: computed(() => onStepClick.value != null),
  onStepClick: computed(() => onStepClick.value),
  density: computed(() => props.density),
  indicatorPosition: computed(() => props.indicatorPosition),
  registerStep,
};

const publicContext = reactive({...contextFields});
const internalContext = reactive({
  ...contextFields,
  stepCount,
  isCompact,
  summarySlot,
});

provide(StepperContext, publicContext);
provide(StepperInternalContext, internalContext);

// ---------------------------------------------------------------------------
// 根元素：主题属性 / 类名 / 样式
// ---------------------------------------------------------------------------

const listTheme = computed(() =>
  themeProps('stepper', {
    orientation: props.orientation,
    indicatorPosition: props.indicatorPosition,
  }),
);
const listModifierClass = computed(() => {
  if (props.orientation === 'vertical') {
    return props.indicatorPosition === 'on-track'
      ? 'astryx-stepper--vertical-ontrack'
      : 'astryx-stepper--vertical';
  }
  return props.indicatorPosition === 'on-track'
    ? 'astryx-stepper--horizontal-ontrack'
    : 'astryx-stepper--horizontal';
});
function listBind() {
  const {class: callerClass, style: callerStyle, ...rest} = attrs;
  const {class: themeClass, ...themeAttrs} = listTheme.value;
  const bind: Record<string, unknown> = {
    'aria-label': label.value,
    ...rest,
    ...themeAttrs,
    class: cx(
      themeClass,
      listModifierClass.value,
      isHorizontal.value ? undefined : props.className,
      isHorizontal.value ? undefined : (callerClass as ClassInput),
    ),
  };
  const listStyle = isHorizontal.value
    ? undefined
    : toStyle(props.xstyle, callerStyle == null ? undefined : normalizeStyle([callerStyle]) as CSSProperties);
  if (listStyle != null) bind.style = listStyle;
  return bind;
}

const frameTheme = computed(() => themeProps('stepper-frame'));
function frameBind() {
  const {class: callerClass, style: callerStyle} = attrs;
  const {class: themeClass, ...themeAttrs} = frameTheme.value;
  const bind: Record<string, unknown> = {
    ...themeAttrs,
    class: cx(themeClass, props.className, callerClass as ClassInput),
  };
  const frameStyle = toStyle(props.xstyle, callerStyle == null ? undefined : normalizeStyle([callerStyle]) as CSSProperties);
  if (frameStyle != null) bind.style = frameStyle;
  return bind;
}

const summaryTheme = computed(() => themeProps('stepper-summary'));
const summaryBind = computed(() => {
  const {class: themeClass, ...themeAttrs} = summaryTheme.value;
  return {
    ...themeAttrs,
    class: cx(themeClass, 'astryx-stepper__summary'),
  };
});

/** 官方 ref 转发到 `<ol>`；Vue 版以 `el` 暴露（同官方 ref 语义）。 */
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* 官方 styles.root */
  .astryx-stepper {
    --step-connector-gap: inherit;
    display: flex;
    width: 100%;
    list-style-type: none;
    margin: 0;
    padding: 0;
  }

  /* 官方 styles.horizontal / vertical / horizontalOnTrack / verticalOnTrack。
     步骤间距 = 连接线厚度（--spacing-1），使轨道读作一条虚线而非带空隙的条。 */
  .astryx-stepper--horizontal {
    flex-direction: row;
    align-items: flex-start;
    gap: var(--spacing-1);
  }
  .astryx-stepper--vertical {
    flex-direction: column;
    gap: var(--spacing-1);
  }
  .astryx-stepper--horizontal-ontrack {
    flex-direction: row;
    align-items: flex-start;
    gap: 0;
  }
  .astryx-stepper--vertical-ontrack {
    flex-direction: column;
    gap: 0;
  }

  /* 官方 styles.frame：水平 Stepper 的公开布局盒，列表填满它。 */
  .astryx-stepper-frame {
    --step-connector-gap: 0px;
    display: flex;
    flex-direction: column;
    gap: 0;
    width: 100%;
  }

  /* 官方 styles.summary：控件夹住居中名称。 */
  .astryx-stepper__summary {
    align-items: center;
    display: flex;
    gap: var(--spacing-2);
    justify-content: space-between;
    min-width: 0;
  }

  /* 官方 styles.summaryBody */
  .astryx-stepper__summary-body {
    display: flex;
    flex-direction: column;
    flex-grow: 1;
    min-width: 0;
    text-align: center;
  }

  /* 官方 rtlStyles.mirror：仅在祖先 [dir="rtl"] 下水平镜像方向图标。 */
  .astryx-stepper__rtl-mirror:is([dir='rtl'] *) {
    transform: scaleX(-1);
  }
}
</style>

<template>
  <div
    :ref="setListEl"
    v-bind="rootAttrs"
    :class="rootClass"
    @keydown="handleContainerKeyDown"
    @focusin="handleContainerFocus"
    @focusout="handleBlur">
    <slot />
    <component :is="hintElement" />
  </div>
  <component v-if="disabledReason" :is="disabledReason" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/SegmentedControl/SegmentedControl.tsx（520 行）

/**
 * @file SegmentedControl.vue
 * @input props: value / onChange / label / size / layout / isDisabled /
 *   disabledMessage / xstyle；默认插槽 = SegmentedControlItem 列表
 * @output `<div class="astryx-segmented-control" data-size role="radiogroup"
 *   aria-label>`，内部 roving tabindex 的 radio 组。
 * @position 容器；通过 SegmentedControlContext 向 item 提供选中/尺寸/禁用状态。
 *
 * 行为逐条对齐官方：
 * - 单选 radio 组语义：role="radiogroup" + aria-label；
 * - 键盘：方向键（horizontal，RTL 感知）/ Home / End，wrap 循环，
 *   跳过 aria-disabled 的 segment（ListFocus 共享原语）；单一 Tab stop；
 * - 组内键盘焦点移动选中段，外部 Tab 与按压导致的焦点移动保留原值。
 * - PressTracker 与横向 pan 负责触摸、笔和鼠标的按压与拖拽提交。
 * - 粗指针使用弹簧滑动与抬升，细指针使用主题过渡。
 * - 键盘聚焦显示横向导航提示，整组禁用时由 Tooltip 提供禁用原因。
 */

import {useSize} from '../SizeContext';
import {useTooltip} from '../Tooltip';
import {isHTMLElement, isNode} from '../../composables/nodeType';
import {useKeyboardHint} from '../../composables/useKeyboardHint';
import {useTouchPresentation} from '../../composables/useTouchPresentation';
import {computed, provide, reactive, useAttrs} from 'vue';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import type {CSSProperties} from 'vue';
import {
  SegmentedControlContext,
  type SegmentedControlLayout,
  type SegmentedControlSize,
} from './SegmentedControlContext';
import {joinAriaIDs} from './aria';
import {useInternalListFocus} from '../../composables/useListFocus';
import {useSegmentedSelectionMotion} from './useSegmentedSelectionMotion';
import {useSegmentedTouchTracking} from './useSegmentedTouchTracking';
import type {SegmentedControlProps} from './SegmentedControl.types';

defineOptions({name: 'AstryxSegmentedControl', inheritAttrs: false});

const props = withDefaults(defineProps<SegmentedControlProps>(), {
  size: undefined,
  layout: 'hug',
  isDisabled: false,
  disabledMessage: undefined,
  xstyle: undefined,
});

const attrs = useAttrs();
const emit = defineEmits<{change: [value: string]; 'update:value': [value: string]}>();

/** 官方 useSize(sizeProp, 'md')。 */
const size = useSize<SegmentedControlSize>(() => props.size, 'md');
const layout = computed<SegmentedControlLayout>(() => props.layout);
const isDisabled = computed(() => props.isDisabled);
const hint = useKeyboardHint(() => ({orientation: 'horizontal', isEnabled: !isDisabled.value}));
const {hintElement} = hint;
const showsDisabledMessage = computed(() => isDisabled.value && !!props.disabledMessage);
const disabledTooltip = useTooltip({
  placement: 'above',
  focusTrigger: 'always',
  get isEnabled() { return showsDisabledMessage.value; },
});
const disabledReasonID = computed(() => showsDisabledMessage.value ? disabledTooltip.describedBy : undefined);
const disabledReason = computed(() => showsDisabledMessage.value
  ? disabledTooltip.renderTooltip(props.disabledMessage)
  : null);


// ---------------------------------------------------------------------------
// roving tabindex / 键盘（官方 useInternalListFocus + orderTabStop）
// ---------------------------------------------------------------------------
function orderTabStop(list: HTMLElement): ReadonlyArray<HTMLElement> {
  const segments = Array.from(list.querySelectorAll<HTMLElement>('[role="radio"]'));
  const stop =
    segments.find(segment => segment.getAttribute('aria-checked') === 'true') ??
    segments.find(segment => !segment.hasAttribute('data-astryx-segment-disabled')) ??
    segments[0];
  return stop == null ? [] : [stop, ...segments.filter(segment => segment !== stop)];
}

const {listRef, handleKeyDown, handleFocus} = useInternalListFocus<HTMLDivElement>({
  itemSelector: '[role="radio"]:not([aria-disabled="true"])',
  hasRovingTabIndex: true,
  tabStopOrder: orderTabStop,
  wrap: true,
  orientation: 'horizontal',
});

const listEl = listRef;

function setListEl(el: unknown): void {
  const element = isHTMLElement(el) ? el as HTMLDivElement : null;
  listEl.value = element;
  disabledTooltip.ref(element);
}

// 官方 useSegmentedSelectionMotion：lens 测量 + 选择滑动（接线共享 motion 层）。
const touchPresentation = useTouchPresentation();
const isTouchPresentation = computed(() => touchPresentation.value.isTouch);
const motion = useSegmentedSelectionMotion(listEl, () => props.value, () => isTouchPresentation.value);
const tracking = useSegmentedTouchTracking(listEl, motion, () => !isDisabled.value);

function callerHandler(...names: string[]): ((event: Event) => void) | undefined {
  const record = attrs as Record<string, unknown>;
  for (const name of names) {
    const handler = record[name];
    if (typeof handler === 'function') return handler as (event: Event) => void;
  }
  return undefined;
}

function handleContainerKeyDown(event: KeyboardEvent): void {
  tracking.keyPressed();
  const onKeyDown = props.onKeyDown ?? callerHandler('onKeydown', 'onKeyDown');
  onKeyDown?.(event);
  if (event.defaultPrevented) return;
  hint.onKeyDown(event);
  handleKeyDown(event);
}

function handleContainerFocus(event: FocusEvent): void {
  const onFocus = props.onFocus ?? callerHandler('onFocus');
  onFocus?.(event);
  if (event.defaultPrevented) return;
  hint.onFocus(event);
  handleFocus(event);
  if (isDisabled.value || tracking.isPressing()) return;
  // 只有组内焦点移动（direction/Home/End）才 selection-follows-focus；
  // 从外部 Tab 进入只是焦点移动。
  const current = event.currentTarget as HTMLElement | null;
  const related = event.relatedTarget;
  if (current != null && isNode(related) && current.contains(related)) {
    const focused = (event.target as HTMLElement | null)?.closest<HTMLElement>(
      '[role="radio"][data-value]',
    );
    if (focused == null || focused.getAttribute('aria-disabled') === 'true') return;
    const nextValue = focused.dataset.value;
    if (nextValue != null && nextValue !== props.value) commitChange(nextValue);
  }
}

function handleBlur(event: FocusEvent): void {
  const onBlur = props.onBlur ?? callerHandler('onBlur');
  onBlur?.(event);
  if (!event.defaultPrevented) hint.onBlur(event);
}

function commitChange(next: string): void {
  emit('change', next);
  emit('update:value', next);
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------
provide(
  SegmentedControlContext,
  reactive({
    value: computed(() => props.value),
    onChange: (next: string) => commitChange(next),
    size,
    layout,
    isDisabled,
    disabledReasonID,
    isTouchPresentation,
  }),
);

// ---------------------------------------------------------------------------
// 根元素属性 / 类
// ---------------------------------------------------------------------------
const themedData = computed(() => themeProps('segmented-control', {size: size.value}));

const callerAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    onKeydown: _onKeydown,
    onKeyDown: _onKeyDown,
    onFocus: _onFocus,
    onBlur: _onBlur,
    'aria-describedby': _describedBy,
    ...rest
  } = attrs as Record<string, unknown> & {class?: unknown; style?: unknown};
  return rest;
});
const callerClass = computed(() => (attrs.class as string | undefined) ?? undefined);
const callerDescribedBy = computed(() => {
  const value = (attrs as Record<string, unknown>)['aria-describedby'];
  return typeof value === 'string' ? value : undefined;
});

const rootAttrs = computed(() => {
  const out: Record<string, unknown> = {};
  out['role'] = 'radiogroup';
  out['aria-label'] = props.label;
  out['aria-disabled'] = isDisabled.value || undefined;
  out['aria-describedby'] = joinAriaIDs(callerDescribedBy.value, disabledReasonID.value);
  const {class: _themedClass, ...themedAttrs} = themedData.value;
  Object.assign(out, themedAttrs);
  Object.assign(out, callerAttrs.value);
  const style = rootStyle.value;
  if (style != null) out['style'] = style;
  return out;
});

const rootClass = computed(() =>
  cx(
    themedData.value.class,
    layout.value === 'fill' && 'astryx-segmented-control--fill',
    isTouchPresentation.value && 'astryx-segmented-control--touch',
    isDisabled.value && 'astryx-segmented-control--disabled',
    callerClass.value,
    props.className,
  ),
);

const rootStyle = computed(() =>
  toStyle(
    // lens 变量由 useSegmentedSelectionMotion 命令式写到根元素（非响应式）；
    // 这里只合并调用方 xstyle / style。
    undefined as CSSProperties | undefined,
    props.xstyle,
    attrs.style as XStyle,
  ),
);

defineExpose({el: listEl});
</script>

<style>
@layer astryx-base {
  /* ---- container ---- */
  .astryx-segmented-control {
    position: relative;
    isolation: isolate;
    display: inline-flex;
    align-items: center;
    width: fit-content;
    gap: var(--spacing-0-5);
    --_segmented-control-padding: var(--spacing-0-5);
    padding: var(--_segmented-control-padding);
    background-color: var(--color-neutral);
    border-radius: var(--_segmented-control-radius);
    max-width: none;
    min-width: auto;
  }

  .astryx-segmented-control:has([role='radio']:not([aria-label])) {
    max-width: 100%;
    min-width: 0;
  }

  .astryx-segmented-control--fill {
    display: flex;
    width: 100%;
  }

  .astryx-segmented-control--disabled {
    opacity: 0.5;
  }

  /* sizeStyles：三档共用同一 radius 变量。 */
  .astryx-segmented-control[data-size='sm'],
  .astryx-segmented-control[data-size='md'],
  .astryx-segmented-control[data-size='lg'] {
    --_segmented-control-radius: var(--radius-element);
    border-radius: var(--_segmented-control-radius);
  }

  /* ---- lens：官方选择滑动层（useSegmentedSelectionMotion 命令式写入变量；
     静止时变量缺省 → 伪元素不可见，选中态由 item 自身样式呈现）。::before /
     ::after 的声明逐条照抄官方 StyleX 以维持 L3 契约；::after 只在 Reduce
     Motion 交叉淡化路径使用。 ---- */
  .astryx-segmented-control::before {
    content: '';
    position: absolute;
    z-index: -1;
    left: var(--_segmented-lens-left, 0px);
    top: var(--_segmented-lens-top, 0px);
    width: var(--_segmented-lens-width, 0px);
    height: var(--_segmented-lens-height, 0px);
    box-sizing: border-box;
    transform-origin: 50% 50%;
    pointer-events: none;
    visibility: var(--_segmented-lens-visibility, hidden);
    will-change: var(--astryx-motion-will-change-before, auto);
    forced-color-adjust: none;
    background-color: var(--_segmented-lens-background-color, transparent);
    background-image: var(--_segmented-lens-background-image, none);
    background-position: var(--_segmented-lens-background-position, 0% 0%);
    background-size: var(--_segmented-lens-background-size, auto);
    background-repeat: var(--_segmented-lens-background-repeat, repeat);
    background-origin: var(--_segmented-lens-background-origin, padding-box);
    background-clip: var(--_segmented-lens-background-clip, border-box);
    box-shadow: var(--_segmented-lens-box-shadow, none);
    border-top-left-radius: var(--_segmented-lens-border-top-left-radius, 0px);
    border-top-right-radius: var(--_segmented-lens-border-top-right-radius, 0px);
    border-bottom-right-radius: var(--_segmented-lens-border-bottom-right-radius, 0px);
    border-bottom-left-radius: var(--_segmented-lens-border-bottom-left-radius, 0px);
    border-top-width: var(--_segmented-lens-border-top-width, 0px);
    border-right-width: var(--_segmented-lens-border-right-width, 0px);
    border-bottom-width: var(--_segmented-lens-border-bottom-width, 0px);
    border-left-width: var(--_segmented-lens-border-left-width, 0px);
    border-top-style: var(--_segmented-lens-border-top-style, none);
    border-right-style: var(--_segmented-lens-border-right-style, none);
    border-bottom-style: var(--_segmented-lens-border-bottom-style, none);
    border-left-style: var(--_segmented-lens-border-left-style, none);
    border-top-color: var(--_segmented-lens-border-top-color, currentcolor);
    border-right-color: var(--_segmented-lens-border-right-color, currentcolor);
    border-bottom-color: var(--_segmented-lens-border-bottom-color, currentcolor);
    border-left-color: var(--_segmented-lens-border-left-color, currentcolor);
    backdrop-filter: var(--_segmented-lens-backdrop-filter, none);
    -webkit-backdrop-filter: var(--_segmented-lens-webkit-backdrop-filter, none);
  }

  .astryx-segmented-control::after {
    content: '';
    position: absolute;
    z-index: -1;
    left: var(--_segmented-after-left, 0px);
    top: var(--_segmented-after-top, 0px);
    width: var(--_segmented-after-width, 0px);
    height: var(--_segmented-after-height, 0px);
    box-sizing: border-box;
    transform-origin: 50% 50%;
    pointer-events: none;
    visibility: var(--_segmented-after-visibility, hidden);
    will-change: var(--astryx-motion-will-change-after, auto);
    forced-color-adjust: none;
    background-color: var(--_segmented-after-background-color, transparent);
    background-image: var(--_segmented-after-background-image, none);
    background-position: var(--_segmented-after-background-position, 0% 0%);
    background-size: var(--_segmented-after-background-size, auto);
    background-repeat: var(--_segmented-after-background-repeat, repeat);
    background-origin: var(--_segmented-after-background-origin, padding-box);
    background-clip: var(--_segmented-after-background-clip, border-box);
    box-shadow: var(--_segmented-after-box-shadow, none);
    border-top-left-radius: var(--_segmented-after-border-top-left-radius, 0px);
    border-top-right-radius: var(--_segmented-after-border-top-right-radius, 0px);
    border-bottom-right-radius: var(--_segmented-after-border-bottom-right-radius, 0px);
    border-bottom-left-radius: var(--_segmented-after-border-bottom-left-radius, 0px);
    border-top-width: var(--_segmented-after-border-top-width, 0px);
    border-right-width: var(--_segmented-after-border-right-width, 0px);
    border-bottom-width: var(--_segmented-after-border-bottom-width, 0px);
    border-left-width: var(--_segmented-after-border-left-width, 0px);
    border-top-style: var(--_segmented-after-border-top-style, none);
    border-right-style: var(--_segmented-after-border-right-style, none);
    border-bottom-style: var(--_segmented-after-border-bottom-style, none);
    border-left-style: var(--_segmented-after-border-left-style, none);
    border-top-color: var(--_segmented-after-border-top-color, currentcolor);
    border-right-color: var(--_segmented-after-border-right-color, currentcolor);
    border-bottom-color: var(--_segmented-after-border-bottom-color, currentcolor);
    border-left-color: var(--_segmented-after-border-left-color, currentcolor);
    backdrop-filter: var(--_segmented-after-backdrop-filter, none);
    -webkit-backdrop-filter: var(--_segmented-after-webkit-backdrop-filter, none);
  }
}
</style>

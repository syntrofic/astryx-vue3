<template>
  <div
    ref="sheetEl"
    tabindex="-1"
    v-bind="rootAttrs"
    :class="sheetClass"
    :style="sheetStyle"
    @transitionend="handleTransitionEnd">
    <div
      ref="handleEl"
      class="astryx-bottom-sheet-handle"
      :style="handleStyle"
      aria-hidden="true"
      @pointerdown="gestures.pointerDown"
      @pointermove="gestures.pointerMove"
      @pointerup="gestures.pointerEnd"
      @pointercancel="gestures.pointerEnd"
      @lostpointercapture="gestures.pointerEnd" />
    <div
      ref="bodyEl"
      :class="bodyClass"
      v-bind="scrollable.getViewportProps({role: 'group', 'aria-label': label})"
      @pointerdown="gestures.bodyPointerDown"
      @pointermove="gestures.bodyPointerMove"
      @pointerup="gestures.bodyPointerEnd"
      @pointercancel="gestures.bodyPointerEnd"
      @lostpointercapture="gestures.bodyPointerEnd"
      @touchstart.passive="gestures.touchStart"
      @touchmove="gestures.touchMove"
      @touchend="gestures.touchEnd"
      @touchcancel="gestures.touchEnd">
      <div ref="contentEl" :class="contentClass" v-bind="scrollable.getContentProps({style: contentStyle})">
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/BottomSheet/BottomSheetPanel.tsx（1375 行，呈现子集）

/**
 * @file BottomSheetPanel.vue
 * @input state / height / label / padding / snapPoints / isEntrySettled /
 *   isSwipeDismissAllowed / 插槽内容 + 原生 attrs
 * @output 面板 DOM（官方 SSR 结构）：`.astryx-bottom-sheet` > 抓握条
 *   `.astryx-bottom-sheet-handle`（aria-hidden，拖拽宿主）> 滚动区
 *   role=group（data-scroll-*）+ 内容盒（data-scroll-content）。
 *   高度预算和预留通过 CSS 变量设置。手柄与滚动区共用手势状态。
 * @position BottomSheet 的内部呈现层；standalone / switcher step 共用。
 *
 * 已登记裁剪（TEMP-PENDING，见 docs/parity/BottomSheet.md）：
 * - 无共享输入罩时，模拟触摸或触控笔使用浏览器报告的 pointerType。
 */

import {
  computed,
  ref,
  useAttrs,
  watch,
  type CSSProperties,
} from 'vue';
import {cx, focusOutlineStyles, themeProps, toStyle, type XStyle} from '../../utils';
import {useMobileKeyboard} from '../../composables/useMobileKeyboard';
import {useScrollableArea} from '../../composables/useScrollableArea';
import {useSheetGestures, type ScrimFade} from './useSheetGestures';
import type {BottomSheetSnapPoint} from './BottomSheet.types';

/**
 * 官方 BottomSheetPanelState（0.7.17）逐字投影：面板呈现状态的判别联合。
 * - open：打开中；entering 表示仍在入场（replace 入场的 sheet 初始即 entering）。
 * - retained：被替换保留中（covered 原地 / aligning 下移对齐 / fading 淡出）。
 * - exiting：退出中；hidden：未呈现。
 */
export type BottomSheetPanelState =
  | {readonly kind: 'hidden'}
  | {readonly kind: 'open'; readonly entering: boolean}
  | {
      readonly kind: 'retained';
      readonly motion: 'covered' | 'aligning' | 'fading';
      readonly alignmentOffset: number;
    }
  | {readonly kind: 'exiting'};

/** 官方 BottomSheetPanelMotion：面板向注册表报告的运动种类。 */
export type BottomSheetPanelMotion = 'entering' | 'aligning' | 'fading' | 'exiting';

defineOptions({name: 'AstryxBottomSheetPanel', inheritAttrs: false});

const props = withDefaults(
  defineProps<{
    state: BottomSheetPanelState;
    isEntrySettled?: boolean;
    isSwipeDismissAllowed?: boolean;
    isDismissRequestedOpen: boolean;
    height: string | number;
    label: string;
    padding?: number;
    snapPoints?: ReadonlyArray<BottomSheetSnapPoint>;
    xstyle?: XStyle;
    className?: string;
    style?: CSSProperties | string;
    isOpenRequested?: boolean;
    /** 宿主是否锁住页面滚动（模态 / 带 scrim 的 sheet）。 */
    isPageScrollLocked?: boolean;
  }>(),
  {
    isEntering: false,
    isEntrySettled: false,
    isSwipeDismissAllowed: true,
    snapPoints: undefined,
    padding: undefined,
    isOpenRequested: false,
    isPageScrollLocked: false,
  },
);

const emit = defineEmits<{
  dismiss: [];
  scrimOpacity: [opacity: number];
  scrimFade: [fade: ScrimFade | null];
  entrySettled: [];
  swipeExitSettled: [];
  motionStart: [motion: BottomSheetPanelMotion];
  motionComplete: [motion: BottomSheetPanelMotion];
}>();

const attrs = useAttrs();

// 官方 HEIGHT_BUDGETS / MIN_RESERVE
const HEIGHT_BUDGETS = {
  hug: '92dvh',
  capped: '62dvh',
  tall: '92dvh',
} as const;

const isHug = computed(() => props.height === 'hug');
const budget = computed(() => {
  if (typeof props.height === 'string' && props.height in HEIGHT_BUDGETS) {
    return HEIGHT_BUDGETS[props.height as keyof typeof HEIGHT_BUDGETS];
  }
  return typeof props.height === 'number' ? `${props.height}px` : props.height;
});

const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | undefined);

const sheetEl = ref<HTMLDivElement | null>(null);
const handleEl = ref<HTMLDivElement | null>(null);
const scrollable = useScrollableArea({
  axis: 'both',
  keyboardAccess: () => ({owner: 'contentOrViewport', label: props.label}),
  overscroll: 'contain',
  stickyContainment: 'always',
});
const bodyEl = scrollable.viewportRef;
const contentEl = scrollable.contentRef;

const stateClass = computed(() => {
  const state = props.state;
  switch (state.kind) {
    case 'open':
      return ['astryx-bottom-sheet--open', state.entering && 'astryx-bottom-sheet--entering'];
    case 'retained':
      return [
        state.motion === 'fading' && 'astryx-bottom-sheet--fading',
        'astryx-bottom-sheet--inactive',
      ];
    case 'exiting':
      return ['astryx-bottom-sheet--closing'];
    default:
      return ['astryx-bottom-sheet--hidden'];
  }
});

const sheetClass = computed(() =>
  cx(
    themeProps('bottom-sheet').class,
    props.className,
    callerClass.value,
    isHug.value ? 'astryx-bottom-sheet--hug' : 'astryx-bottom-sheet--budget',
    stateClass.value,
    props.isEntrySettled && 'astryx-bottom-sheet--settled',
  ),
);

const sheetStyle = computed(() =>
  toStyle(
    props.xstyle as XStyle,
    {
      '--_sheet-budget': String(budget.value),
      '--_sheet-reserve': `${gestures.reserve.value}px`,
    },
    props.style as CSSProperties | undefined,
    callerStyle.value,
  ),
);

const handleStyle: CSSProperties = {touchAction: 'pinch-zoom', cursor: 'grab'};



// 官方 styles.tallKeyboardBody：tall sheet 的滚动区保留键盘建议栏间距。
const bodyClass = computed(() => {
  // 官方 BottomSheetPanel L1316-1317：body 元素先组合 focusOutlineStyles.focusVisible
  // 再组合 styles.body（后者只覆写 outline-offset）。
  const classes = [focusOutlineStyles.focusVisible, 'astryx-bottom-sheet__body'];
  if (props.height === 'tall') {
    classes.push('astryx-bottom-sheet__body--tall');
  }
  return classes.join(' ');
});

// ---- 软键盘（官方 useMobileKeyboard）：tall sheet 的 inset 与 reveal ----------
// 官方把面板元素、`move: 'ride'`、`inset: true`、48px clearance 交给 hook；
// Vue 版只接线 inset + reveal（ride 动画、document scroll 回滚等见 TEMP-PENDING）。
const isPresented = computed(() => props.state.kind !== 'hidden');
const isExpandedDetent = ref(true);
const keyboard = useMobileKeyboard(sheetEl, {
  move: 'ride',
  inset: true,
  offset: 48,
  isEnabled: computed(() => props.height === 'tall' && isPresented.value),
  isExpanded: computed(() => isExpandedDetent.value && !(props.state.kind === 'open' && props.state.entering) && props.state.kind !== 'hidden'),
  isOpen: computed(
    () => props.isOpenRequested || props.state.kind === 'open' || props.state.kind === 'retained',
  ),
  isPageScrollLocked: computed(() => props.isPageScrollLocked),
});
const keyboardInset = keyboard.inset;

const contentClass = computed(() => {
  const classes = ['astryx-bottom-sheet__content'];
  // 官方 styles.tallKeyboardContent / styles.keyboardInset（::after 预留 inset）。
  if (props.height === 'tall') {
    classes.push('astryx-bottom-sheet__content--tall');
    if (keyboardInset.value > 0) {
      classes.push('astryx-bottom-sheet__content--keyboard-inset');
    }
  }
  if (props.padding == null) {
    classes.push('astryx-bottom-sheet__content--theme-padding');
  } else {
    const suffix = String(props.padding).replace('.', '-');
    classes.push(
      `astryx-bottom-sheet__content--padding-${suffix}`,
      `astryx-layout__container-padding-inline-${suffix}`,
      `astryx-layout__container-padding-block-end-${suffix}`,
    );
    if (props.padding !== 4) classes.push(`astryx-layout__padding-${suffix}`);
  }
  classes.push('astryx-bottom-sheet__content--clears-grab-bar');
  return classes.join(' ');
});


const contentStyle = computed<CSSProperties | undefined>(() =>
  props.height === 'tall' && keyboardInset.value > 0
    ? {'--astryx-bottom-sheet-keyboard-inset': `${keyboardInset.value}px`}
    : undefined,
);

const rootAttrs = computed<Record<string, unknown>>(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown>;
  return rest;
});

function handleTransitionEnd(event: TransitionEvent): void {
  if (event.target !== sheetEl.value) return;
  if (event.propertyName === 'transform' && props.isEntrySettled) {
    emit('entrySettled');
  }
}

const gestures = useSheetGestures({
  panel: sheetEl,
  body: bodyEl,
  isOpen: () => props.state.kind === 'open',
  isExiting: () => props.state.kind === 'exiting',
  isDismissRequestedOpen: () => props.isDismissRequestedOpen,
  canDismiss: () => props.isSwipeDismissAllowed,
  snapPoints: () => props.snapPoints ?? [],
  canGrowReserve: () => typeof props.height === 'string' && props.height in HEIGHT_BUDGETS,
  dismissKeyboard: element => keyboard.dismiss(element),
  onDismiss: () => emit('dismiss'),
  onSwipeExitSettled: () => emit('swipeExitSettled'),
  onExpandedChange: expanded => { isExpandedDetent.value = expanded; },
  onScrimOpacity: opacity => emit('scrimOpacity', opacity),
  onScrimFade: fade => emit('scrimFade', fade),
});

// ---- 运动生命周期（官方 BottomSheetPanel 的 motion report contract） -----------
// 面板对自身每个运动向宿主报告 start / complete，宿主转发到底片栈注册表；
// replace 交接（covered→aligning→fading 的排序、退场完成的判定）全部由注册表
// 根据这些报告驱动。面板自已只负责：在正确的时机开始/结束等待对应的 CSS
// 过渡。swipe 退场没有 CSS 过渡（动画器驱动），其完成信号来自手势钩。
function transitionTimeMs(value: string): number | null {
  const normalized = value.trim();
  if (normalized === '') return 0;
  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed)) return null;
  return normalized.endsWith('ms') ? parsed : normalized.endsWith('s') ? parsed * 1000 : null;
}

/**
 * 等待 panel 上 channel 属性的过渡结束（transitionend / transitioncancel，
 * 或计算时长的兜底定时器；过渡被替换时改等替换者）。无过渡时下一个微任务
 * 即完成。返回取消函数。
 */
function waitForMotionEnd(
  panel: HTMLElement,
  channel: 'transform' | 'opacity',
  complete: () => void,
): () => void {
  const view = panel.ownerDocument.defaultView;
  if (!view) {
    complete();
    return () => {};
  }
  const reduced = view.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  const property =
    channel === 'transform' && reduced && view.matchMedia?.('(pointer: coarse)').matches === true
      ? 'opacity'
      : channel;
  const style = view.getComputedStyle(panel);
  const properties = style.transitionProperty.split(',').map(value => value.trim());
  const durations = style.transitionDuration.split(',').map(transitionTimeMs);
  const delays = style.transitionDelay.split(',').map(transitionTimeMs);
  let unresolved = false;
  let duration = 0;
  properties.forEach((name, index) => {
    if (name !== property && name !== 'all') return;
    const time = durations[index % durations.length];
    const delay = delays[index % delays.length];
    if (time == null || delay == null) unresolved = true;
    else duration = Math.max(duration, (time ?? 0) + (delay ?? 0));
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  let done = false;
  const finish = (): void => {
    if (done) return;
    cleanup();
    complete();
  };
  const handle = (event: TransitionEvent): void => {
    if (event.target !== panel || event.propertyName !== property) return;
    const hasReplacement = event.type === 'transitioncancel' && panel.getAnimations?.().some(animation =>
      (animation as Animation & {transitionProperty?: string}).transitionProperty === property &&
      (animation.playState === 'running' || animation.playState === 'paused'));
    if (hasReplacement) {
      clearTimeout(timer);
      if (!unresolved) timer = setTimeout(finish, duration + 50);
    } else {
      finish();
    }
  };
  function cleanup(): void {
    done = true;
    clearTimeout(timer);
    panel.removeEventListener('transitionend', handle);
    panel.removeEventListener('transitioncancel', handle);
  }
  panel.addEventListener('transitionend', handle);
  panel.addEventListener('transitioncancel', handle);
  if (style.transition.trim() === 'none' || panel.style.transition.trim() === 'none' ||
      (reduced && property === 'transform') || (!unresolved && duration <= 0)) {
    queueMicrotask(finish);
  } else if (!unresolved) {
    timer = setTimeout(finish, duration + 50);
  }
  return cleanup;
}

const isReducedMotion = (): boolean =>
  sheetEl.value?.ownerDocument.defaultView
    ?.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

let cancelMotionWait: (() => void) | null = null;
/** 上一次提交的运动种类；同种运动不重复报告 start。 */
let activeMotion: BottomSheetPanelMotion | null = null;

function clearMotionWait(): void {
  cancelMotionWait?.();
  cancelMotionWait = null;
}

// 对齐官方：retained 面板的下移对齐 + 手势位移合成后「命令式」写入元素
// （不经响应式 style——拖拽期间手势直写元素，响应式系统看不到那些写入；
// 每次提交后再写一次静止值，使回弹从实时位置起动画）。手势不活动时
// gestureTransform 为空，对齐位移即全部。
watch(
  () => props.state,
  (state, previous) => {
    const panel = sheetEl.value;
    if (!panel) return;
    const kind = state.kind;
    const prevKind = previous?.kind;
    clearMotionWait();
    if (kind !== 'retained') {
      // 离开 retained：回到交互/退出姿态，对齐位移擦除（退出滑动从自身
      // transform 过渡接管；重新打开的入场从 @starting-style 起）。
      if (prevKind === 'retained' && panel.style.transform.startsWith('translateY')) {
        panel.style.transform = '';
      }
    }
    if (kind === 'open' && state.entering) {
      // 入场：从 open-entering 出现的那一刻起等 transform 过渡。静默入场
      // （服务端即打开）或 reduced motion 无过渡，waitForMotionEnd 立即完成。
      if (activeMotion !== 'entering' || prevKind !== 'open') {
        activeMotion = 'entering';
        emit('motionStart', 'entering');
      }
      cancelMotionWait = waitForMotionEnd(panel, 'transform', () => {
        if (activeMotion === 'entering') activeMotion = null;
        emit('motionComplete', 'entering');
      });
      return;
    }
    if (kind === 'retained') {
      const motion = state.motion;
      // 对齐位移：reduced motion 下官方不对齐（alignmentOffset 取 0）。
      const offset = isReducedMotion() ? 0 : state.alignmentOffset;
      const gestureless = panel.style.transform === '' || panel.style.transform.startsWith('translateY');
      if ((motion === 'aligning' || motion === 'fading') && offset > 0 && gestureless) {
        panel.style.transform = `translateY(${offset}px)`;
      } else if (motion === 'covered' && panel.style.transform.startsWith('translateY')) {
        panel.style.transform = '';
      }
      if (motion === 'aligning' && activeMotion !== 'aligning') {
        activeMotion = 'aligning';
        emit('motionStart', 'aligning');
        cancelMotionWait = waitForMotionEnd(panel, 'transform', () => {
          if (activeMotion === 'aligning') activeMotion = null;
          emit('motionComplete', 'aligning');
        });
      } else if (motion === 'fading' && activeMotion !== 'fading') {
        activeMotion = 'fading';
        emit('motionStart', 'fading');
        cancelMotionWait = waitForMotionEnd(panel, 'opacity', () => {
          if (activeMotion === 'fading') activeMotion = null;
          emit('motionComplete', 'fading');
        });
      }
      return;
    }
    if (kind === 'exiting') {
      if (activeMotion !== 'exiting' || prevKind !== 'exiting') {
        activeMotion = 'exiting';
        emit('motionStart', 'exiting');
      }
      // swipe 退场由动画器驱动，无 CSS 过渡：等手势的退场落定信号。
      if (gestures.isSwipeExiting.value) {
        const stop = watch(gestures.isSwipeExiting, swiping => {
          if (swiping) return;
          stop();
          if (activeMotion === 'exiting') activeMotion = null;
          emit('motionComplete', 'exiting');
        });
        cancelMotionWait = () => stop();
      } else {
        cancelMotionWait = waitForMotionEnd(panel, 'transform', () => {
          if (activeMotion === 'exiting') activeMotion = null;
          emit('motionComplete', 'exiting');
        });
      }
      return;
    }
    activeMotion = null;
  },
  {flush: 'post'},
);

defineExpose({
  el: sheetEl,
  isSwipeExiting: gestures.isSwipeExiting,
  interruptSwipeExit: gestures.interruptSwipeExit,
});
</script>

<style>
@layer astryx-base {
  /* 官方 styles.sheet */
  .astryx-bottom-sheet {
    pointer-events: auto;
    box-sizing: border-box;
    position: relative;
    display: flex;
    flex-direction: column;
    min-height: 0;
    width: 100%;
    max-width: 640px;
    background-color: var(--color-background-surface);
    color: var(--color-text-primary);
    border-top-width: var(--border-width);
    border-top-style: solid;
    border-top-color: var(--color-border);
    border-inline-start-width: var(--border-width);
    border-inline-start-style: solid;
    border-inline-start-color: var(--color-border);
    border-inline-end-width: var(--border-width);
    border-inline-end-style: solid;
    border-inline-end-color: var(--color-border);
    border-start-start-radius: var(--radius-container);
    border-start-end-radius: var(--radius-container);
    box-shadow: var(--shadow-high);
    outline: none;
    overflow: hidden;
    padding-bottom: calc(env(safe-area-inset-bottom, 0px) + var(--_sheet-reserve, 48px));
    margin-bottom: calc(-1 * var(--_sheet-reserve, 48px));
    transform: translateY(0);
    opacity: 1;
    transition-property: transform, opacity;
    transition-duration: var(--duration-medium);
    transition-timing-function: var(--ease-standard);
    will-change: transform, opacity;
    --_sheet-scrim-opacity: initial;
    --_sheet-scrim-duration: initial;
    --_sheet-scrim-easing: initial;
    /* 官方 layerTextReset + layerStructureReset */
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    font-weight: var(--text-body-weight);
    line-height: var(--text-body-leading);
    font-style: normal;
    text-align: start;
    text-align-last: auto;
    text-indent: 0;
    text-transform: none;
    letter-spacing: normal;
    word-spacing: normal;
    text-shadow: none;
    white-space: normal;
    word-break: normal;
    overflow-wrap: normal;
    hyphens: manual;
    --step-connector-gap: initial;
    --_astryx-text-overflow-wrap: initial;
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-bottom-sheet {
      transition-duration: 0.01s;
    }
  }

  @starting-style {
    .astryx-bottom-sheet {
      transform: translateY(100%);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    @starting-style {
      .astryx-bottom-sheet {
        transform: translateY(0);
      }
    }
  }

  @media (prefers-reduced-motion: reduce) and (pointer: coarse) {
    @starting-style {
      .astryx-bottom-sheet {
        opacity: 0;
      }
    }
  }

  .astryx-bottom-sheet--settled {
    transition-duration: 0.01s;
  }

  .astryx-bottom-sheet--closing {
    transform: translateY(100%);
    transition-timing-function: var(--ease-exit);
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-bottom-sheet--closing {
      transform: translateY(0);
    }
  }

  @media (prefers-reduced-motion: reduce) and (pointer: coarse) {
    .astryx-bottom-sheet--closing {
      opacity: 0;
    }
  }

  @media (pointer: coarse) {
    .astryx-bottom-sheet--closing {
      transition-timing-function: cubic-bezier(0.3, 0, 0.6, 0.6);
    }
  }

  .astryx-bottom-sheet--closing.astryx-bottom-sheet--cross-fade {
    transform: translateY(0);
    opacity: 0;
    transition-duration: 0.01s, 200ms;
  }

  .astryx-bottom-sheet--fading {
    opacity: 0;
  }

  .astryx-bottom-sheet--inactive {
    pointer-events: none;
  }

  /* 官方 styles.budget / hugHeight */
  .astryx-bottom-sheet--budget {
    height: calc(var(--_sheet-budget) + var(--_sheet-reserve, 48px));
  }

  .astryx-bottom-sheet--hug {
    height: fit-content;
    max-height: calc(92dvh + var(--_sheet-reserve, 48px));
  }

  /* 官方 styles.handleBar（含 ::before 药丸） */
  .astryx-bottom-sheet-handle {
    position: absolute;
    top: 0;
    inset-inline-start: 0;
    inset-inline-end: 0;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    height: var(--spacing-6);
    background-image: linear-gradient(to bottom, var(--color-background-surface) 60%, transparent);
    will-change: transform;
    touch-action: pinch-zoom;
    cursor: grab;
  }

  .astryx-bottom-sheet-handle:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  .astryx-bottom-sheet-handle::before {
    content: '';
    width: var(--size-element-lg);
    height: var(--spacing-1);
    border-radius: var(--radius-full);
    background-color: var(--color-border);
  }

  /* 官方 styles.body */
  .astryx-bottom-sheet__body {
    flex-grow: 1;
    min-height: 0;
    box-sizing: border-box;
    touch-action: pan-y pinch-zoom;
    overflow: var(--astryx-scroll-overflow-x) var(--astryx-scroll-overflow-y);
    outline-offset: 0;
    background-color: var(--color-background-surface);
    padding-bottom: 0;
  }

  .astryx-bottom-sheet__body:focus-visible {
    outline-offset: calc(-1 * var(--focus-outline-width));
  }

  /* 官方 styles.content + container() 的 baseStyles.container（container.stylex.ts L60-72）：
     内容盒自身应用容器 padding；clears-grab-bar 的 padding-top 在同特异性下靠后写入胜出，
     与官方 stylex.props(styles.content, ...container(...), styles.clearsGrabBar) 的顺序一致。 */
  .astryx-bottom-sheet__content {
    display: flow-root;
    box-sizing: border-box;
    height: 100%;
    min-height: fit-content;
    padding-inline-start: var(--container-padding-inline-start);
    padding-inline-end: var(--container-padding-inline-end);
    padding-top: var(--container-padding-block-start);
    padding-bottom: var(--container-padding-block-end);
    --layout-padding-own-outer-x: initial;
    --layout-padding-own-outer-y: initial;
  }

  .astryx-bottom-sheet__content--clears-grab-bar {
    padding-top: calc(var(--container-padding-block-start, 0px) + var(--spacing-6));
  }

  .astryx-bottom-sheet__content--theme-padding {
    --container-padding-inline-start: var(--astryx-bottom-sheet-padding-inline-start, var(--astryx-bottom-sheet-padding-inline, var(--astryx-bottom-sheet-padding, var(--spacing-4))));
    --container-padding-inline-end: var(--astryx-bottom-sheet-padding-inline-end, var(--astryx-bottom-sheet-padding-inline, var(--astryx-bottom-sheet-padding, var(--spacing-4))));
    --container-padding-block-start: max(calc(var(--astryx-bottom-sheet-padding-block-start, var(--astryx-bottom-sheet-padding, var(--spacing-4))) - var(--spacing-6)), 0px);
    --container-padding-block-end: var(--astryx-bottom-sheet-padding-block-end, var(--astryx-bottom-sheet-padding, var(--spacing-4)));
  }

  /* 官方 pastGrabBarStyles：显式 padding 只发布「越过抓握条高度」的部分 */
  .astryx-bottom-sheet__content--padding-0 {
    --container-padding-block-start: max(calc(var(--spacing-0) - var(--spacing-6)), 0px);
  }

  .astryx-bottom-sheet__content--padding-0-5 {
    --container-padding-block-start: max(calc(var(--spacing-0-5) - var(--spacing-6)), 0px);
  }

  .astryx-bottom-sheet__content--padding-1 {
    --container-padding-block-start: max(calc(var(--spacing-1) - var(--spacing-6)), 0px);
  }

  .astryx-bottom-sheet__content--padding-1-5 {
    --container-padding-block-start: max(calc(var(--spacing-1-5) - var(--spacing-6)), 0px);
  }

  .astryx-bottom-sheet__content--padding-2 {
    --container-padding-block-start: max(calc(var(--spacing-2) - var(--spacing-6)), 0px);
  }

  .astryx-bottom-sheet__content--padding-3 {
    --container-padding-block-start: max(calc(var(--spacing-3) - var(--spacing-6)), 0px);
  }

  .astryx-bottom-sheet__content--padding-4 {
    --container-padding-block-start: max(calc(var(--spacing-4) - var(--spacing-6)), 0px);
  }

  .astryx-bottom-sheet__content--padding-5 {
    --container-padding-block-start: max(calc(var(--spacing-5) - var(--spacing-6)), 0px);
  }

  .astryx-bottom-sheet__content--padding-6 {
    --container-padding-block-start: max(calc(var(--spacing-6) - var(--spacing-6)), 0px);
  }

  .astryx-bottom-sheet__content--padding-8 {
    --container-padding-block-start: max(calc(var(--spacing-8) - var(--spacing-6)), 0px);
  }

  .astryx-bottom-sheet__content--padding-10 {
    --container-padding-block-start: max(calc(var(--spacing-10) - var(--spacing-6)), 0px);
  }

  /* 官方 styles.tallKeyboardBody / tallKeyboardContent / keyboardInset */
  .astryx-bottom-sheet__body--tall {
    scroll-padding-block-end: 48px;
  }

  .astryx-bottom-sheet__content--tall::after {
    content: '';
    display: block;
    height: 0;
    pointer-events: none;
  }

  .astryx-bottom-sheet__content--keyboard-inset::after {
    height: var(--astryx-bottom-sheet-keyboard-inset);
  }
}
</style>

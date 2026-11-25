<template>
  <div ref="rootEl" v-bind="rootProps" :data-testid="getDataTestId(props)">
    <button ref="triggerEl" v-bind="triggerProps">
      <Icon
        v-if="isChevronAtStart"
        icon="chevronRight"
        size="sm"
        color="secondary"
        :class="chevronClasses" />
      <span v-bind="labelProps">
        <slot name="trigger">{{ trigger }}</slot>
      </span>
      <Icon
        v-if="!isChevronAtStart"
        icon="chevronDown"
        size="sm"
        color="secondary"
        :class="chevronClasses" />
    </button>
    <div ref="contentEl" v-bind="contentProps">
      <!-- 单个内层盒子：官方的「滑动内容」包装（animatedLayout 用），始终渲染。 -->
      <div>
        <ResetPresentation><slot /></ResetPresentation>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Collapsible/Collapsible.tsx（614 行）+ useCollapsible + index.ts

/**
 * @file Collapsible.vue
 * @input props：trigger / defaultIsOpen / isOpen / isDisabled / onOpenChange /
 *   chevronPosition / value / animatedLayout / xstyle；插槽：trigger、default
 * @output 折叠原语：根 `.astryx-collapsible`（data-density/data-divided）、
 *   触发器 `.astryx-collapsible-trigger`（type=button、aria-expanded /
 *   aria-controls / aria-disabled、data-density/data-chevron-position/data-open/
 *   data-disabled）、内容区 `.astryx-collapsible-content`（id 与 aria-controls 连线、
 *   data-density/data-open、关闭时 display:none）、chevron 图标
 * @position Collapsible 模块核心原语；可独立使用，也可由 CollapsibleGroup 协调
 *
 * 官方契约（逐条核对）：
 * - 状态来自 useCollapsible：group（value + Group context）→ 受控（isOpen）→
 *   非受控（defaultIsOpen，默认 true）；`onOpenChange` 与 `@open-change` 都通知；
 * - 触发按钮：**不写原生 disabled**（系统约定），禁用时 aria-disabled="true" +
 *   tabIndex="-1" + 不展开 pressable；除禁用外点击后 toggle 被拦住；
 * - content 元素始终渲染（关闭时 `display:none`，官方 contentHidden；没有官方
 *   `hidden` 属性），其 id 由 useId 生成并被 aria-controls 引用；
 * - chevron：end 默认 trailing（closed 0deg / open 180deg）；start 时 leading，
 *   closed 0deg / open 90deg，RTL 再 scaleX(-1)；
 * - group 行 chrome（divided 边框、density padding）由 Collapsible 自己画；
 *   嵌套 collapsible 通过重新 provide null 复位呈现上下文。
 *
 * 布局动画（详见 docs/parity/Collapsible.md）：
 * - `animatedLayout`（motion/animatedLayout + LayoutChangeSnapshot）已接线：
 *   传入 handle 时，内容尺寸变化会测量前后布局，之后的内容按主题 medium move
 *   曲线滑动，内容自身现身/离场；不传 handle 时与官方一致（内容立即出现/消失）。
 * - 关闭提交前记录内容区的焦点，提交后仅在焦点遗留或丢失时归还给触发器。
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {computed, defineComponent, inject, nextTick, onBeforeUnmount, provide, ref, useAttrs, useId, useTemplateRef, watch} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import type {ClassInput, XStyle} from '../../utils';
import {usePressFeedback} from '../../composables';
import {moveFocusLeftBehind, noteFocusWithin, type FocusWithin} from '../../utils/focusReturn';
import {useInteractionModalityTracking} from '../../utils/interactionModality';
import {
  applyLayoutChangeTransition,
  holdLayoutExit,
  playLayoutChange,
  releaseLayoutExit,
  reportLayoutChange,
} from '../../motion/animatedLayout';
import {Icon} from '../Icon';
import type {CollapsibleProps} from './Collapsible.types';
import type {
  CollapsibleChevronPosition,
  CollapsibleGroupPresentationValue,
} from './CollapsibleGroupContext';
import {CollapsibleGroupPresentationContext} from './CollapsibleGroupContext';
import {useCollapsible} from './useCollapsible';

defineOptions({name: 'AstryxCollapsible', inheritAttrs: false});

const props = withDefaults(defineProps<CollapsibleProps>(), {
  trigger: undefined,
  defaultIsOpen: undefined,
  isOpen: undefined,
  isDisabled: false,
  animatedLayout: undefined,
  chevronPosition: undefined,
  value: undefined,
});

const emit = defineEmits<{
  (event: 'openChange', isOpen: boolean): void;
}>();

const attrs = useAttrs();
const pressable = usePressFeedback();
const triggerEl = ref<HTMLButtonElement | null>(null);
const contentEl = ref<HTMLElement | null>(null);
const {ref: trackTrigger} = useInteractionModalityTracking();
watch(triggerEl, (trigger, _previous, onCleanup) => onCleanup(trackTrigger(trigger)), {flush: 'post'});

// ---------------------------------------------------------------------------
// 状态：官方 useCollapsible（group → controlled → uncontrolled）
// ---------------------------------------------------------------------------

function notifyOpenChange(next: boolean): void {
  props.onOpenChange?.(next);
  emit('openChange', next);
}

/** 官方 collapsibleConfig：受控（isOpen 提供）与非受控（defaultIsOpen ?? true）。 */
const collapsibleConfig = computed(() =>
  props.isOpen !== undefined
    ? {isOpen: props.isOpen, onOpenChange: notifyOpenChange}
    : {defaultIsOpen: props.defaultIsOpen ?? true, onOpenChange: notifyOpenChange},
);

const {isOpen, toggle} = useCollapsible({
  isCollapsible: () => collapsibleConfig.value,
  value: () => props.value,
});

// ---------------------------------------------------------------------------
// Group 呈现上下文：行 chrome + chevron 位置
// ---------------------------------------------------------------------------

const presentation = inject<CollapsibleGroupPresentationValue | null>(
  CollapsibleGroupPresentationContext,
  null,
);

/**
 * 官方在 content 子树重新 provide null：嵌套 collapsible 不继承行 chrome
 * （只在 content 内复位，trigger 子树仍继承，与官方 `value={null}` 包裹一致）。
 */
const ResetPresentation = defineComponent({
  name: 'CollapsiblePresentationReset',
  setup(_props, {slots}) {
    provide<CollapsibleGroupPresentationValue | null>(CollapsibleGroupPresentationContext, null);
    return () => slots.default?.() ?? null;
  },
});

const isDivided = computed(() => presentation?.hasDividers ?? false);
const density = computed(() => presentation?.density ?? null);

const position = computed<CollapsibleChevronPosition>(
  () => props.chevronPosition ?? presentation?.chevronPosition ?? 'end',
);
const isChevronAtStart = computed(() => position.value === 'start');

const contentId = useId();

// ---------------------------------------------------------------------------
// 布局动画（官方 animatedLayout + LayoutChangeSnapshot）
// ---------------------------------------------------------------------------

/**
 * 官方 `reportLayoutChange(animatedLayout, contentRef)`：提交前 measure、提交后
 * animate。Vue 用 flush:'pre' / flush:'post' 两个 watcher 复刻 LayoutChangeSnapshot
 * 的「变化提交前测量」时机。
 */
let layoutChange: ReturnType<typeof reportLayoutChange> | undefined;

/** 关闭时内容留在 DOM 里播完离场（官方 `isExiting`）。 */
const isExiting = ref(false);

function chevronElement(): HTMLElement | null {
  return (
    triggerEl.value?.querySelector<HTMLElement>(
      ':scope > .astryx-collapsible__chevron',
    ) ?? null
  );
}

// 提交前：记录旧布局（DOM 尚未更新），并让 chevron 用 glide 的时长/曲线转动。
watch(
  isOpen,
  open => {
    const handle = props.animatedLayout;
    layoutChange = handle ? reportLayoutChange(handle, () => contentEl.value) : undefined;
    if (!handle) {
      isExiting.value = false;
      if (contentEl.value) releaseLayoutExit(contentEl.value);
      applyLayoutChangeTransition(null, chevronElement());
      return;
    }
    if (!open) {
      // 在关闭的提交里就保持内容渲染，否则 display:none 会让它量不到高度。
      isExiting.value = true;
    } else {
      isExiting.value = false;
      if (contentEl.value) releaseLayoutExit(contentEl.value);
    }
    layoutChange?.measureBefore();
    applyLayoutChangeTransition(handle, chevronElement());
  },
  {flush: 'pre'},
);

// 提交后：兄弟元素滑到新位置；打开时内容现身，关闭时内容离场。
watch(
  isOpen,
  open => {
    const change = layoutChange;
    layoutChange = undefined;
    const handle = props.animatedLayout;
    const content = contentEl.value;
    if (content == null) {
      return;
    }
    const endExit = () => {
      isExiting.value = false;
      void nextTick(() => {
        releaseLayoutExit(content);
      });
    };
    const isMeasured = change?.animate() === true;

    if (open) {
      releaseLayoutExit(content);
      if (isMeasured) {
        playLayoutChange(handle, content);
      }
      return;
    }
    if (!isExiting.value) {
      return;
    }
    if (!isMeasured || !holdLayoutExit(handle, content, endExit)) {
      // 未测量 / 区域外 / Reduce Motion 细指针：本帧就隐藏（官方同款）。
      endExit();
    }
  },
  {flush: 'post'},
);

onBeforeUnmount(() => {
  if (contentEl.value != null) {
    releaseLayoutExit(contentEl.value);
  }
});

// ---------------------------------------------------------------------------
// 焦点归还
// ---------------------------------------------------------------------------

let closingFocus: FocusWithin | null = null;
watch(isOpen, (open, wasOpen) => {
  closingFocus = !open && wasOpen ? noteFocusWithin(contentEl.value) : null;
}, {flush: 'pre'});
watch(isOpen, open => {
  const focus = closingFocus;
  closingFocus = null;
  if (!open) moveFocusLeftBehind(focus, triggerEl.value, contentEl.value);
}, {flush: 'post'});

function handleToggle(): void {
  // 禁用激活由守卫拦住而不是原生 disabled 属性：保持 aria-disabled 语义、
  // 让包裹的 tooltip 之类仍能收到 hover。通知由 hook 的 onOpenChange 承担
  // （group 模式下由 group 的 onChange 通知，官方同款）。
  if (props.isDisabled) {
    return;
  }
  toggle();
}

// ---------------------------------------------------------------------------
// 主题属性 / 类 / 内联样式
// ---------------------------------------------------------------------------

const rootProps = computed<Record<string, unknown>>(() => {
  const {class: themeClass, ...themeData} = themeProps('collapsible', {
    density: density.value ?? undefined,
    divided: isDivided.value ? 'divided' : null,
  });
  const {class: consumerClass, style: consumerStyle, ...rest} = attrs;
  const style = toStyle(props.xstyle as XStyle, consumerStyle as never);
  return {
    ...themeData,
    ...rest,
    class: cx(themeClass, props.className, consumerClass as ClassInput),
    ...(style !== undefined ? {style} : {}),
  };
});

const triggerProps = computed<Record<string, unknown>>(() => {
  const {class: themeClass, ...themeData} = themeProps('collapsible-trigger', {
    density: density.value ?? undefined,
    chevronPosition: position.value,
    open: isOpen.value ? 'open' : null,
    disabled: props.isDisabled ? 'disabled' : null,
  });
  return {
    type: 'button',
    ...themeData,
    'aria-disabled': props.isDisabled || undefined,
    'aria-expanded': isOpen.value ? 'true' : 'false',
    'aria-controls': contentId,
    tabindex: props.isDisabled ? -1 : undefined,
    ...(props.isDisabled ? {} : pressable),
    class: themeClass,
    onClick: handleToggle,
  };
});

/** 官方 triggerLabel：textBoxEdge / trim / flexGrow。 */
const labelProps = {class: 'astryx-collapsible__trigger-label'};

const contentProps = computed<Record<string, unknown>>(() => {
  const {class: themeClass, ...themeData} = themeProps('collapsible-content', {
    density: density.value ?? undefined,
    // 离场播放期间内容仍需渲染（官方 contentHidden 只在退出结束后挂上）。
    open: isOpen.value || isExiting.value ? 'open' : null,
  });
  return {
    id: contentId,
    ...themeData,
    class: themeClass,
  };
});

/**
 * 官方 chevron 的 stylex props（chevron + 位置 + 开合状态）。Vue 版落为内部
 * 类名 + CSS 规则（ADR-5：xstyle 内联会造成 SSR `@style` 差异；官方这里是类）。
 */
const chevronClasses = computed<ClassInput[]>(() => [
  'astryx-collapsible__chevron',
  isChevronAtStart.value && 'astryx-collapsible__chevron--start',
  isChevronAtStart.value
    ? isOpen.value
      ? 'astryx-collapsible__chevron--start-open'
      : 'astryx-collapsible__chevron--start-closed'
    : isOpen.value
      ? 'astryx-collapsible__chevron--open'
      : 'astryx-collapsible__chevron--closed',
]);

/** 暴露给测试/上层：当前开合状态（官方无此接口，仅便于断言）。 */
const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
defineExpose({el: rootEl, isOpen, triggerEl, contentEl});
</script>

<style>
@layer astryx-base {
  /*
   * 官方 Collapsible.tsx 的 stylex.create({...}) + densityStyles + focusOutlineProps
   * + interactionOverlayStyles.pressedBackgroundColor —— 逐条翻译。
   */

  /* ---- styles.root（width: 100%）---------------------------------------- */
  .astryx-collapsible {
    width: 100%;
  }

  /* ---- 触发器 ------------------------------------------------------------ */
  .astryx-collapsible-trigger {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    cursor: pointer;
    font-family: var(--font-family-body);
    font-size: var(--text-large-size);
    line-height: var(--text-large-leading);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
    text-align: start;
    padding-block: 0;
    /* focusOutlineStyles.focusVisible 的默认分支（关闭 UA 焦点环）。 */
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
    /* interactionOverlayStyles.pressedBackgroundColor：按压层变量。 */
    --_press-paint: color-mix(
      in srgb,
      var(--color-overlay-pressed) calc(var(--astryx-press-alpha) * 100%),
      transparent
    );
    --_press-paint-image: linear-gradient(var(--_press-paint), var(--_press-paint));
  }

  .astryx-collapsible-trigger:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* focusOutlineStyles.focusVisible 的 :focus-visible 分支。 */
  .astryx-collapsible-trigger:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  /* pressedBackgroundColor 的鼠标按压分支（coarse pointer 交给控制器）。 */
  .astryx-collapsible-trigger:where(:not(:disabled, [aria-disabled='true'])):active {
    background-color: var(--color-overlay-pressed);
  }

  @media (pointer: coarse) {
    .astryx-collapsible-trigger:where(:not(:disabled, [aria-disabled='true'])):active {
      background-color: transparent;
    }
  }

  /* 触摸按压：控制器写 data-astryx-press，强度变量驱动 image 层。 */
  .astryx-collapsible-trigger:where(:not(:disabled, [aria-disabled='true']))[data-astryx-press='on'],
  .astryx-collapsible-trigger:where(:not(:disabled, [aria-disabled='true']))[data-astryx-press='fading'] {
    background-color: transparent;
    background-image: var(--_press-paint-image);
  }

  /* ---- styles.triggerLabel ---------------------------------------------- */
  .astryx-collapsible__trigger-label {
    text-box-edge: cap alphabetic;
    text-box-trim: trim-both;
    flex-grow: 1;
  }

  /* ---- styles.triggerDisabled ------------------------------------------- */
  .astryx-collapsible-trigger[data-disabled='disabled'] {
    cursor: default;
    opacity: 0.5;
  }

  /* ---- styles.chevron ---------------------------------------------------- */
  /* 官方用 xstyle 把盒子钉在 --text-large-size（17px），覆盖 Icon `sm`（16px）
     的尺寸规则；这里用「trigger 后代 + data-size」的复合选择器拿到确定性优先。 */
  .astryx-collapsible-trigger .astryx-collapsible__chevron[data-size='sm'] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: var(--text-large-size);
    height: var(--text-large-size);
    font-size: var(--text-large-size);
    line-height: var(--text-large-leading);
    transition-property: transform;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }

  .astryx-collapsible__chevron--open {
    transform: rotate(180deg);
  }

  .astryx-collapsible__chevron--closed {
    transform: rotate(0deg);
  }

  /* ---- styles.chevronStart / chevronStartOpen / chevronStartClosed ------ */
  .astryx-collapsible__chevron--start {
    margin-inline-end: var(--spacing-2);
  }

  .astryx-collapsible__chevron--start-open {
    transform: rotate(90deg);
  }

  .astryx-collapsible__chevron--start-open:is([dir='rtl'] *) {
    transform: scaleX(-1) rotate(90deg);
  }

  .astryx-collapsible__chevron--start-closed {
    transform: rotate(0deg);
  }

  .astryx-collapsible__chevron--start-closed:is([dir='rtl'] *) {
    transform: scaleX(-1) rotate(0deg);
  }

  /* ---- styles.contentHidden --------------------------------------------- */
  /* 展开及退出动画期间都保留 data-open，退场完成后隐藏内容。 */
  .astryx-collapsible-content:not([data-open='open']) {
    display: none;
  }

  /* ---- styles.content ---------------------------------------------------- */
  .astryx-collapsible-content {
    padding-block-start: var(--spacing-1);
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    font-weight: var(--text-body-weight);
    line-height: var(--text-body-leading);
    color: var(--color-text-primary);
  }

  /* ---- styles.divided（group 行 chrome；:first-child 抑制首行） ---------- */
  .astryx-collapsible[data-divided='divided'] {
    border-block-start-width: var(--border-width);
    border-block-start-style: solid;
    border-block-start-color: var(--color-border);
  }

  .astryx-collapsible[data-divided='divided']:first-child {
    border-block-start-width: 0;
  }

  /* ---- densityStyles（trigger） ----------------------------------------- */
  .astryx-collapsible-trigger[data-density='compact'] {
    padding-block: var(--spacing-1);
  }
  .astryx-collapsible-trigger[data-density='balanced'] {
    padding-block: var(--spacing-2);
  }
  .astryx-collapsible-trigger[data-density='spacious'] {
    padding-block: var(--spacing-3);
  }

  /* ---- densityStyles（content） ----------------------------------------- */
  .astryx-collapsible-content[data-density='compact'] {
    padding-block-end: var(--spacing-1);
  }
  .astryx-collapsible-content[data-density='balanced'] {
    padding-block-end: var(--spacing-2);
  }
  .astryx-collapsible-content[data-density='spacious'] {
    padding-block-end: var(--spacing-3);
  }
}
</style>

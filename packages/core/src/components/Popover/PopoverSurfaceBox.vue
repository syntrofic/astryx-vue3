<template>
  <div
    ref="el"
    class="astryx-popover"
    :class="surfaceClasses"
    :style="surfaceStyles"
    :role="dialogShown ? 'dialog' : undefined"
    :aria-modal="dialogShown && isModal ? 'true' : undefined"
    :aria-label="dialogShown ? label : undefined"
    :tabindex="role === 'dialog' ? -1 : undefined"
    v-bind="surfaceProps">
    <slot />
    <div
      v-if="hasCloseButton"
      data-astryx-popover-fallback-close=""
      class="astryx-popover__fallback-close-wrapper">
      <Button
        variant="secondary"
        :label="closeButtonLabel ?? t('@astryx.popover.close')"
        @click="emit('close')" />
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Popover/usePopover.tsx render 的「内层表面盒」
// （usePopover.tsx 832-866 行的 `<div ref={contentRef}>`）。

/**
 * @file PopoverSurfaceBox.vue
 * @input surfaceTarget / hasSurface / padding / role / open / isModal / label /
 *   hasCloseButton / xstyle / className / style
 * @output 官方 bare usePopover 渲染的内层表面 div：
 *   `astryx-popover`（+ `astryx-<surfaceTarget>`）稳定类、position:relative、
 *   表面视觉（背景/圆角/shadow-low，hasSurface 时）、可选 padding、
 *   role/aria-modal/aria-label/tabIndex 按 role 配置、隐藏兜底关闭按钮。
 * @position Popover 内部渲染原语。官方结构是「外层定位 Layer（layer.render
 *   创建）+ 内层表面盒（usePopover render 创建）」两层；本组件是内层。
 *   usePopover composable（经 PopoverSurface）与 Selector/MultiSelector/
 *   Typeahead/DateTimeInput/nav 各浮层共用。
 *
 * 所有权边界（官方逐条）：
 * - 本盒拥有：hook 级 xstyle/className/style、surfaceTarget 稳定类、表面视觉、
 *   role/aria、padding、兜底关闭按钮；
 * - 外层 Layer 拥有：定位几何、render 级 xstyle/style（min-width、margin 等）、
 *   popover 属性与 id——本盒**没有 id**（官方 contentRef div 无 id）；
 * - 公共 Popover 的 viewport-fit/scrollable/width/入场动画不属于 bare 表面：
 *   它们以 opt-in 修饰类/内联样式由 PopoverSurface（公共路径）追加。
 */

import {computed, ref, type CSSProperties} from 'vue';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import {Button} from '../Button';
import {
  registerEnglishFallback,
  useComponentTranslator,
} from '../../i18n';
import english from '../../i18n/generated-english/Popover/usePopover.generated';
import {layerAnimations} from '../Layer/layerAnimations.stylex';
import type {SpacingStep} from './Popover.types';

registerEnglishFallback(english);

defineOptions({name: 'AstryxPopoverSurfaceBox'});

const props = withDefaults(
  defineProps<{
    /** 层是否打开（官方 `isDialogShown = role === 'dialog' && layer.isOpen`）。 */
    open: boolean;
    /** 组件自有的主题目标名（不带 `astryx-` 前缀），如 `'selector-popup'`。 */
    surfaceTarget?: string;
    surfaceProps?: Record<string, unknown>;
    /** 是否绘制默认表面（背景/圆角/阴影）。 @default true */
    hasSurface?: boolean;
    /** 表面内边距（spacing 刻度）。 */
    padding?: SpacingStep;
    /** 表面 role：'dialog' 带 role/aria-modal/aria-label/tabIndex；'none' 全无。 */
    role?: 'dialog' | 'none';
    isModal?: boolean;
    label?: string;
    hasCloseButton?: boolean;
    closeButtonLabel?: string;
    /** hook 级 xstyle（官方 usePopover 选项）——落在表面盒上。 */
    xstyle?: XStyle;
    className?: string;
    style?: CSSProperties;
  }>(),
  {
    hasSurface: true,
    role: 'dialog',
    isModal: true,
    hasCloseButton: true,
  },
);

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const t = useComponentTranslator();
const el = ref<HTMLDivElement | null>(null);

// 官方 `isDialogShown = role === 'dialog' && layer.isOpen`：关闭但仍挂载的
// 表面不带 dialog role 与名字，选择器找不到隐藏的 dialog。
const dialogShown = computed(() => props.role === 'dialog' && props.open);

const paddingClass = computed(
  () => props.padding === undefined ? undefined : `astryx-popover--padding-${String(props.padding).replace('.', '-')}`,
);

// 官方 xstyle 是 StyleX 编译类，入场动画因此进入组件 CSS；Vue 的 xstyle 投影
// 不能把这个已知动画对象留在 inline style 中（census 只读 CSS）。识别共享
// layerAnimations 的对象引用，换成同源修饰类；调用方自定义对象仍按原样内联。
const entrancePlacements = new Map<CSSProperties, string>(
  Object.entries(layerAnimations).map(([placement, style]) => [style, placement]),
);

const entranceSplit = computed(() => {
  const input = props.xstyle;
  if (input == null) return {placement: undefined as string | undefined, xstyle: input};
  const list = Array.isArray(input) ? input : [input];
  let placement: string | undefined;
  const rest: CSSProperties[] = [];
  for (const item of list) {
    const found = item ? entrancePlacements.get(item) : undefined;
    if (found != null) {
      placement ??= found;
    } else if (item) {
      rest.push(item);
    }
  }
  return {
    placement,
    xstyle: rest.length > 0 ? (Array.isArray(input) ? rest : rest[0]) : undefined,
  };
});

const surfaceClasses = computed(() => {
  const target = props.surfaceTarget;
  return cx(
    props.hasSurface ? undefined : 'astryx-popover--bare',
    target != null && target !== 'popover' ? themeProps(target).class : undefined,
    paddingClass.value,
    entranceSplit.value.placement != null &&
      `astryx-popover--enter-${entranceSplit.value.placement}`,
    props.className,
  );
});

const surfaceStyles = computed(() => toStyle(entranceSplit.value.xstyle, props.style));

defineExpose({
  el,
});
</script>

<style>
@layer astryx-base {
  /* ---- contentWrapper + surface（官方 usePopover.tsx styles） -------------
   * bare usePopover 表面的全部视觉：position:relative + 背景/圆角/shadow-low。
   * 视口收敛/滚动/宽度匹配不属于 bare 表面（官方 Popover.tsx 经 hook xstyle
   * 追加），由 `--viewport-fit` / `--scrollable` / `--match-trigger` /
   * `--custom-width` opt-in 修饰类承载。 */
  .astryx-popover {
    color: var(--color-text-primary);
    position: relative;
    background-color: var(--color-background-popover);
    --_popover-radius: var(--radius-container);
    border-radius: var(--_popover-radius);
    box-shadow: var(--shadow-low);
    /* focusOutlineProps.focusVisible（官方 usePopover render） */
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
  }
  .astryx-popover:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  /* layerAnimations（官方 StyleX 类，而非 inline style）：入场动画属于
   * usePopover 的内层表面；外层 Layer 若动画会随锚点定位逐帧重排。 */
  .astryx-popover--enter-above,
  .astryx-popover--enter-below,
  .astryx-popover--enter-start,
  .astryx-popover--enter-end {
    animation-duration: var(--_astryx-layer-reduced-duration, var(--duration-fast-max));
    animation-timing-function: var(--ease-standard);
    animation-fill-mode: backwards;
    transform-origin: var(--_astryx-layer-enter-origin, 50% 50%);
  }
  .astryx-popover--enter-above {
    animation-name: var(--_astryx-layer-reduced-animation, astryx-layer-enter-above);
  }
  .astryx-popover--enter-below {
    animation-name: var(--_astryx-layer-reduced-animation, astryx-layer-enter-below);
  }
  .astryx-popover--enter-start {
    animation-name: var(--_astryx-layer-reduced-animation, astryx-layer-enter-start);
  }
  .astryx-popover--enter-end {
    animation-name: var(--_astryx-layer-reduced-animation, var(--_astryx-layer-animation-end, astryx-layer-enter-end));
  }
  /* surfaceEdge.stylex: the inset edge replaces the lost shadow without
     changing viewport fit. Keyboard focus replaces the edge with the ring. */
  @media (forced-colors: active) {
    .astryx-popover:where(:not(.astryx-popover--bare)) {
      outline-width: 1px;
      outline-style: solid;
      outline-color: CanvasText;
      outline-offset: -1px;
    }
  }
  .astryx-popover--bare {
    background-color: transparent;
    box-shadow: none;
    border-radius: 0;
  }

  /* ---- surfaceViewportFit（官方 Popover.stylex.ts，仅公共 Popover） -------- */
  .astryx-popover--viewport-fit {
    box-sizing: border-box;
    max-width: calc(calc(100vw - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-inline-start, 0px) - var(--astryx-layer-inset-inline-end, 0px)));
    max-width: calc(calc(100vi - calc(max(var(--spacing-4), env(safe-area-inset-left, 0px)) + var(--astryx-layer-inset-inline-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-right, 0px)) + var(--astryx-layer-inset-inline-end, 0px))));
    max-height: calc(min(calc(100vh - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-block-start, 0px) - var(--astryx-layer-inset-block-end, 0px)), var(--_layer-keyboard-max-block-size, 100vh)));
    max-height: calc(min(calc(100dvb - calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))), var(--_layer-keyboard-max-block-size, 100dvb)));
    overflow: var(--_layer-keyboard-overflow, visible);
  }

  /* ---- surfaceScrollable（官方 Popover.stylex.ts，仅公共 Popover） --------- */
  .astryx-popover--scrollable {
    overflow: auto;
    overscroll-behavior: contain;
  }

  /* ---- 宽度：显式宽度优先；否则按触发器宽度（官方 matchTrigger/customWidth，
   * 仅公共 Popover） ------------------------------------------------------ */
  .astryx-popover--custom-width {
    width: var(--astryx-popover-width);
  }
  .astryx-popover--match-trigger {
    min-width: anchor-size(width);
    min-width: min(anchor-size(width), calc(100vw - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-inline-start, 0px) - var(--astryx-layer-inset-inline-end, 0px)));
    min-width: min(anchor-size(width), calc(100vi - calc(max(var(--spacing-4), env(safe-area-inset-left, 0px)) + var(--astryx-layer-inset-inline-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-right, 0px)) + var(--astryx-layer-inset-inline-end, 0px))));
  }

  /* ---- 内边距（官方 Layout/paddingStyles.stylex.ts） --------------------- */
  .astryx-popover--padding-0 {
    padding-top: var(--spacing-0);
    padding-bottom: var(--spacing-0);
    padding-inline-start: var(--spacing-0);
    padding-inline-end: var(--spacing-0);
  }
  .astryx-popover--padding-0-5 {
    padding-top: var(--spacing-0-5);
    padding-bottom: var(--spacing-0-5);
    padding-inline-start: var(--spacing-0-5);
    padding-inline-end: var(--spacing-0-5);
  }
  .astryx-popover--padding-1 {
    padding-top: var(--spacing-1);
    padding-bottom: var(--spacing-1);
    padding-inline-start: var(--spacing-1);
    padding-inline-end: var(--spacing-1);
  }
  .astryx-popover--padding-1-5 {
    padding-top: var(--spacing-1-5);
    padding-bottom: var(--spacing-1-5);
    padding-inline-start: var(--spacing-1-5);
    padding-inline-end: var(--spacing-1-5);
  }
  .astryx-popover--padding-2 {
    padding-top: var(--spacing-2);
    padding-bottom: var(--spacing-2);
    padding-inline-start: var(--spacing-2);
    padding-inline-end: var(--spacing-2);
  }
  .astryx-popover--padding-3 {
    padding-top: var(--spacing-3);
    padding-bottom: var(--spacing-3);
    padding-inline-start: var(--spacing-3);
    padding-inline-end: var(--spacing-3);
  }
  .astryx-popover--padding-4 {
    padding-top: var(--spacing-4);
    padding-bottom: var(--spacing-4);
    padding-inline-start: var(--spacing-4);
    padding-inline-end: var(--spacing-4);
  }
  .astryx-popover--padding-5 {
    padding-top: var(--spacing-5);
    padding-bottom: var(--spacing-5);
    padding-inline-start: var(--spacing-5);
    padding-inline-end: var(--spacing-5);
  }
  .astryx-popover--padding-6 {
    padding-top: var(--spacing-6);
    padding-bottom: var(--spacing-6);
    padding-inline-start: var(--spacing-6);
    padding-inline-end: var(--spacing-6);
  }
  .astryx-popover--padding-8 {
    padding-top: var(--spacing-8);
    padding-bottom: var(--spacing-8);
    padding-inline-start: var(--spacing-8);
    padding-inline-end: var(--spacing-8);
  }
  .astryx-popover--padding-10 {
    padding-top: var(--spacing-10);
    padding-bottom: var(--spacing-10);
    padding-inline-start: var(--spacing-10);
    padding-inline-end: var(--spacing-10);
  }

  /* ---- closeButtonWrapper（官方 usePopover.tsx styles） ------------------- */
  .astryx-popover__fallback-close-wrapper {
    position: absolute;
    bottom: 0;
    z-index: 1;
    inset-inline-start: 50%;
    transform: translateX(-50%) translateY(100%);
    pointer-events: none;
    padding-top: 0;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .astryx-popover__fallback-close-wrapper:focus-within {
    pointer-events: auto;
    padding-top: var(--spacing-1);
    width: auto;
    height: auto;
    overflow: visible;
    clip-path: none;
  }
  [dir='rtl'] .astryx-popover__fallback-close-wrapper {
    transform: translateX(50%) translateY(100%);
  }

  /* ---- sheetFallbackClose（官方 Popover.stylex.ts） -------------------- */
  .astryx-popover__sheet-fallback-close {
    position: absolute;
    clip-path: inset(50%);
    margin-top: 0;
  }
  .astryx-popover__sheet-fallback-close:focus {
    position: relative;
    clip-path: none;
    margin-top: var(--spacing-3);
    display: flex;
    width: fit-content;
  }
}
</style>

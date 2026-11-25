<template>
  <div ref="viewportRef" v-bind="viewportProps">
    <div ref="contentRef" v-bind="contentAttrs" :class="contentClass">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import {computed, normalizeStyle, useAttrs} from 'vue';
import type {CSSProperties} from 'vue';
import {cssVar, cx, themeProps, toStyle} from '../../utils';
import type {ClassInput} from '../../utils';
import {layoutStyleClass} from '../Layout';
import {
  useScrollableArea,
  type ScrollKeyboardAccess,
} from '../../composables/useScrollableArea';
import type {ScrollableAreaProps} from './ScrollableArea.types';

/**
 * ScrollableArea — 原生滚动 viewport + 被观测的内容盒。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/ScrollableArea/ScrollableArea.tsx`（263 行），
 * 行为核心是 `hooks/useScrollableArea.ts`（793 行；共享实现见
 * `packages/core/src/composables/useScrollableArea.ts`）。
 *
 * DOM 契约（与官方逐字符一致）：
 * ```html
 * <div class="astryx-scrollable-area" data-axis="block" role="group" aria-label="…"
 *      style="…--astryx-scrollable-area-overflow-x:clip;--astryx-scrollable-area-overflow-y:clip;
 *             overscroll-behavior-y:auto"
 *      data-scroll-axis="block" data-scroll-inline-start="true" data-scroll-inline-end="true"
 *      data-scroll-block-start="true" data-scroll-block-end="true">
 *   <div class="…__content" data-scroll-content="">children</div>
 * </div>
 * ```
 * - viewport：稳定类 `astryx-scrollable-area` + `data-axis`（来自 `themeProps`）；
 *   `role`/`aria-label` 由 `label`/`role` 产生；`tabindex` 只在有效可滚动时输出；
 *   `data-scroll-*` 由滚动状态反射（SSR 首帧：四个 start/end 都是 `true`）。
 * - 内容盒：`data-scroll-content=""`（空字符串属性），无稳定类。
 * - `overflow` / `overscroll-behavior` 是官方 hook 的**动态样式**（CSS 变量 + 类规则），
 *   元素内联只有变量与 overscroll 声明（ADR-4）；`isFullBleed` / 内容 padding 走类。
 * - sizing（width/height/maxWidth/minHeight）是官方组件自身的动态样式：内联
 *   `--astryx-scrollable-area-*` 变量 + 类规则（ADR-4）。
 */
defineOptions({name: 'ScrollableArea', inheritAttrs: false});

const props = withDefaults(defineProps<ScrollableAreaProps>(), {
  axis: 'block',
  role: 'group',
  overscroll: 'allow',
  stickyContainment: 'whenScrollable',
  padding: 0,
  isFullBleed: false,
});

const attrs = useAttrs();

/**
 * 键盘可达性归属：ScrollableArea 的 viewport 自己承接（官方
 * `keyboardAccess: {owner: 'viewport', label, role}`）。用 computed 保持
 * `label` / `role` props 的响应式（共享 composable 接受 MaybeRefOrGetter）。
 */
const keyboardAccess = computed<ScrollKeyboardAccess>(() => ({
  owner: 'viewport',
  label: props.label,
  role: props.role,
}));

const {viewportRef, contentRef, getViewportProps, getContentProps} = useScrollableArea({
  axis: () => props.axis,
  keyboardAccess,
  overscroll: () => props.overscroll,
  stickyContainment: () => props.stickyContainment,
});

/** 官方 `dynamicStyles.sizing(...)`：逐属性条件化的内联 CSS 变量。 */
const sizingVars = computed<CSSProperties | undefined>(() => {
  const style: Record<string, string> = {};
  const toCss = (value: number | string) =>
    typeof value === 'number' ? `${value}px` : value;
  if (props.width != null) style[cssVar('scrollable-area-width')] = toCss(props.width);
  if (props.height != null) style[cssVar('scrollable-area-height')] = toCss(props.height);
  if (props.maxWidth != null) {
    style[cssVar('scrollable-area-max-width')] = toCss(props.maxWidth);
  }
  if (props.minHeight != null) {
    style[cssVar('scrollable-area-min-height')] = toCss(props.minHeight);
  }
  return Object.keys(style).length > 0 ? (style as CSSProperties) : undefined;
});

/** 官方动态 sizing 类（逐属性条件化）。 */
const sizingClasses = computed<string[]>(() => {
  const classes: string[] = [];
  if (props.width != null) classes.push('astryx-scrollable-area__width');
  if (props.height != null) classes.push('astryx-scrollable-area__height');
  if (props.maxWidth != null) classes.push('astryx-scrollable-area__max-width');
  if (props.minHeight != null) classes.push('astryx-scrollable-area__min-height');
  return classes;
});

/** 内容盒 padding 类（共享 Layout padding 声明，逐边解析：边 prop → 轴 prop → padding）。 */
const contentPaddingClasses = computed<string[]>(() => {
  const classes: string[] = [];
  const padding = props.padding ?? 0;

  // 官方 paddingStyles + containerPaddingInlineVarStyles(padding) + block-start/end 变量。
  classes.push(layoutStyleClass('padding', padding));
  classes.push(layoutStyleClass('container-padding-inline', padding));
  classes.push(layoutStyleClass('container-padding-block-start', padding));
  classes.push(layoutStyleClass('container-padding-block-end', padding));

  if (props.paddingInline != null) {
    classes.push(layoutStyleClass('padding-inline', props.paddingInline));
    classes.push(layoutStyleClass('container-padding-inline', props.paddingInline));
  }
  if (props.paddingBlock != null) {
    classes.push(layoutStyleClass('padding-block', props.paddingBlock));
    classes.push(layoutStyleClass('container-padding-block-start', props.paddingBlock));
    classes.push(layoutStyleClass('container-padding-block-end', props.paddingBlock));
  }
  if (props.paddingInlineStart != null) {
    classes.push(layoutStyleClass('padding-inline-start', props.paddingInlineStart));
    classes.push(
      layoutStyleClass('container-padding-inline-start', props.paddingInlineStart),
    );
  }
  if (props.paddingInlineEnd != null) {
    classes.push(layoutStyleClass('padding-inline-end', props.paddingInlineEnd));
    classes.push(layoutStyleClass('container-padding-inline-end', props.paddingInlineEnd));
  }
  if (props.paddingBlockStart != null) {
    classes.push(layoutStyleClass('padding-block-start', props.paddingBlockStart));
    classes.push(
      layoutStyleClass('container-padding-block-start', props.paddingBlockStart),
    );
  }
  if (props.paddingBlockEnd != null) {
    classes.push(layoutStyleClass('padding-block-end', props.paddingBlockEnd));
    classes.push(layoutStyleClass('container-padding-block-end', props.paddingBlockEnd));
  }
  return classes;
});

/** 内容盒 class：官方 styles.content + 非 block 轴的 max-content inline sizing + padding。 */
const contentClass = computed(() =>
  cx(
    'astryx-scrollable-area__content',
    props.axis !== 'block' && 'astryx-scrollable-area__content-inline-overflow',
    contentPaddingClasses.value,
  ),
);

/** 官方 `getContentProps()`：只有 `data-scroll-content=""`（Vue 模板单独绑 class）。 */
const contentAttrs = computed(() => getContentProps());

/**
 * viewport props。官方顺序：调用方 attrs → theme data → 行为 props
 * （role/aria-label/tabindex/data-scroll-*）→ ref/style。行为 props 覆盖调用方同名 attrs。
 */
const viewportProps = computed(() => {
  const {class: consumerClass, style: consumerStyle, ...rest} = attrs;
  const {class: themeClass, ...themeData} = themeProps('scrollable-area', {
    axis: props.axis,
  });
  return {
    ...getViewportProps({
      ...rest,
      ...themeData,
      style: toStyle(
        sizingVars.value,
        props.xstyle,
        normalizeStyle(consumerStyle) as CSSProperties | undefined,
      ),
    }),
    class: cx(
      themeClass,
      props.isFullBleed && 'astryx-scrollable-area__full-bleed',
      sizingClasses.value,
      props.className,
      consumerClass as ClassInput,
    ),
  };
});

/** 官方 `ref` 转发到 viewport；Vue 版同时暴露 `el` 与内容盒引用。 */
defineExpose({el: viewportRef, viewport: viewportRef, content: contentRef});
</script>

<style>
@layer astryx-base {
  /* 官方 styles.viewport。 */
  .astryx-scrollable-area {
    box-sizing: border-box;
    max-inline-size: 100%;
    max-block-size: 100%;
    /* 触屏保留平台自己的滚动指示（iOS 仅在滚动时显示）；自定义颜色会变成
       一条常驻的淡条，也会出现在下拉打开的缝隙里。 */
    scrollbar-color: var(--color-neutral) transparent;
  }
  @media (pointer: coarse) {
    .astryx-scrollable-area {
      scrollbar-color: auto;
    }
  }
  @media (forced-colors: active) {
    .astryx-scrollable-area {
      scrollbar-color: auto;
    }
  }
  /* Chromium 可以为后代解析纯 CSS 的 stuck/edge 呈现；不支持的引擎仍以 hook 状态为准。 */
  @supports (container-type: scroll-state) {
    .astryx-scrollable-area {
      container-type: scroll-state;
    }
  }

  /* 官方 styles.fullBleed：viewport 逃逸继承的容器 padding。 */
  .astryx-scrollable-area__full-bleed {
    margin-inline-start: calc(-1 * var(--container-padding-inline-start, 0px));
    margin-inline-end: calc(-1 * var(--container-padding-inline-end, 0px));
    max-inline-size: calc(100% + var(--container-padding-inline-start, 0px) + var(--container-padding-inline-end, 0px));
  }
  .astryx-scrollable-area__full-bleed:first-child {
    margin-block-start: calc(-1 * var(--container-padding-block-start, 0px));
  }
  .astryx-scrollable-area__full-bleed:last-child {
    margin-block-end: calc(-1 * var(--container-padding-block-end, 0px));
  }

  /* 官方 styles.content：真实布局盒（100% 最小尺寸；inline 轴滚动时 max-content）。 */
  .astryx-scrollable-area__content {
    box-sizing: border-box;
    min-inline-size: 100%;
    min-block-size: 100%;
  }
  .astryx-scrollable-area__content-inline-overflow {
    inline-size: max-content;
  }

  /* 官方 dynamicStyles.sizing：变量间接（ADR-4）。 */
  .astryx-scrollable-area__width {
    width: var(--astryx-scrollable-area-width);
  }
  .astryx-scrollable-area__height {
    height: var(--astryx-scrollable-area-height);
  }
  .astryx-scrollable-area__max-width {
    max-width: var(--astryx-scrollable-area-max-width);
  }
  .astryx-scrollable-area__min-height {
    min-height: var(--astryx-scrollable-area-min-height);
  }
}
</style>

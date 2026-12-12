<template>
  <div ref="rootEl" v-bind="rootProps">
    <div :ref="setScrollerEl" v-bind="scrollerProps">
      <div
        v-for="{slide, key, label} in slides()"
        :key="key"
        role="group"
        aria-roledescription="slide"
        :aria-label="label"
        class="astryx-carousel__item">
        <SlideContent :vnode="slide" />
      </div>
    </div>
    <Layer
      v-if="hasButtons"
      :open="rootEl != null"
      :anchor="rootEl"
      positioning="custom"
      :is-dismissal-enabled="false"
      :return-focus="false"
      class="astryx-carousel__overlay"
      :style="overlayStyle">
      <div :inert="!canScrollStart || undefined" :class="startPillClasses">
        <Button
          ref="startButton"
          :icon="startIcon"
          :label="t('@astryx.carousel.scrollLeft')"
          variant="ghost"
          size="sm"
          :is-icon-only="true"
          :is-disabled="!canScrollStart"
          @focus="focusedNav = 'start'"
          @blur="onNavBlur('start', $event)"
          @click="scrollBy(-1)" />
      </div>
      <div :inert="!canScrollEnd || undefined" :class="endPillClasses">
        <Button
          ref="endButton"
          :icon="endIcon"
          :label="t('@astryx.carousel.scrollRight')"
          variant="ghost"
          size="sm"
          :is-icon-only="true"
          :is-disabled="!canScrollEnd"
          @focus="focusedNav = 'end'"
          @blur="onNavBlur('end', $event)"
          @click="scrollBy(1)" />
      </div>
    </Layer>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Carousel/Carousel.tsx（896 行）+ index.ts

/**
 * @file Carousel.vue
 * @input props：gap / hasButtons / hasEdgeFade / hasLoop / hasSnap / padding /
 *   ariaLabel / handleRef / xstyle；默认插槽 = slides
 * @output 横向滚动容器：根 `.astryx-carousel`（role="region" +
 *   aria-roledescription="carousel" + aria-label）、滚动区
 *   `.astryx-carousel-scroller`（role="group"、tabindex 由溢出决定、
 *   data-astryx-focus-owner、data-gap/data-padding/data-snap/data-edge-fade）、
 *   每个 child 的 slide group（role="group" + aria-roledescription="slide" +
 *   "Slide N of M"）、边缘渐变、可选的上层导航按钮
 * @position Carousel 模块核心实现
 *
 * 官方契约（逐条核对）：
 * - APG carousel：根 region 命名、每项 slide group 名为「Slide N of M」；
 *   滚动区是 focus owner（`data-astryx-focus-owner`），仅在溢出时进 Tab 序
 *   （`tabindex=0`，否则 -1），根上画共享焦点环；
 * - 导航按钮使用 Layer 的自定义锚点定位覆盖 Carousel 根区域。SSR 输出 Layer 哨兵；
 * - slide 编号来自 `Children.toArray` 语义（丢弃 null/boolean、展开 Fragment）；
 * - 溢出测量：scroll / ResizeObserver / MutationObserver + 1px tolerance；
 *   fade 与按钮可用性都由此驱动；
 * - 按钮和 slide 的标签由 i18n 生成。区域名称按 label、aria-label、翻译回退选择。
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {
  Comment,
  Fragment,
  computed,
  defineComponent,
  h,
  isRef,
  onBeforeUnmount,
  ref,
  shallowRef,
  useAttrs,
  useSlots,
  watch,
  type ComponentPublicInstance,
  type CSSProperties,
  type VNode,
} from 'vue';
import {cx, mergeRefs, themeProps, toStyle} from '../../utils';
import type {ClassInput} from '../../utils';
import {deepActiveElementFor} from '../../composables/flatTree';
import {isHTMLElement} from '../../composables/nodeType';
import {useImperativeHandle} from '../../composables/useMergedRefs';
import {Button} from '../Button';
import {Icon} from '../Icon';
import {Layer} from '../Layer';
import type {CarouselHandle, CarouselProps} from './Carousel.types';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Carousel/Carousel.generated';
import {isRtlElement, prefersReducedMotion} from './carouselDom';
import {
  attachSnapPaging,
  isSnapPaging,
  moveHeldSnapPaging,
  moveSnapPaging,
  nearestStop,
  snapStops,
  type SnapPaging,
} from './snapPagingValue';
import {useShownScrollOverflow} from '../../composables/useScrollOverflow';

registerEnglishFallback(english);

defineOptions({name: 'AstryxCarousel', inheritAttrs: false});

const t = useComponentTranslator();

const props = withDefaults(defineProps<CarouselProps>(), {
  gap: 1,
  hasButtons: true,
  hasEdgeFade: true,
  hasLoop: false,
  hasSnap: false,
  padding: undefined,
  ariaLabel: undefined,
  handleRef: null,
  xstyle: undefined,
});

const slots = useSlots();
const attrs = useAttrs();

const ariaLabel = computed(() => props.label ?? props.ariaLabel ?? t('@astryx.carousel.label'));

// ---------------------------------------------------------------------------
// children → slides（官方 Children.toArray 语义）
// ---------------------------------------------------------------------------

/** 丢弃 null/boolean/comment、展开 Fragment；文本/数字单子节点保留为 slide。 */
function collectSlides(nodes: unknown[], out: VNode[]): void {
  for (const node of nodes) {
    if (node == null || typeof node === 'boolean' || typeof node === 'string' || typeof node === 'number') {
      // 顶层字符串/数字在 Vue 里通常已是 Text vnode；直接字符串也保留。
      if (typeof node === 'string' || typeof node === 'number') {
        out.push(h('span', null, String(node)));
      }
      continue;
    }
    if (Array.isArray(node)) {
      collectSlides(node as unknown[], out);
      continue;
    }
    const vnode = node as VNode;
    if (vnode.type === Comment) continue;
    if (vnode.type === Fragment) {
      collectSlides((vnode.children as unknown[]) ?? [], out);
      continue;
    }
    out.push(vnode);
  }
}

// A parent render can replace the slot with a new closure over plain VNodes.
// Slots aren't reactive, so caching their result would leave both the items
// and the announced total stale. Read the slot once in each render instead.
function slides() {
  const out: VNode[] = [];
  collectSlides(slots.default?.() ?? [], out);
  return out.map((slide, index) => ({
    slide,
    key: slide.key ?? index,
    label: t('@astryx.carousel.slideLabel', {current: index + 1, total: out.length}),
  }));
}

/** 0-DOM 的 slide 内容渲染器（把 vnode 放进 role=group 的 slide 包装里）。 */
const SlideContent = defineComponent({
  name: 'CarouselSlideContent',
  props: {vnode: {type: null, required: true}},
  setup(slideProps) {
    return () => slideProps.vnode as VNode;
  },
});

// ---------------------------------------------------------------------------
// 溢出测量 / snap paging 挂载
// ---------------------------------------------------------------------------

const {scrollRef: overflowScrollRef, followShown, overflowStart, overflowEnd, hasOverflow, isFirstMeasurement} =
  useShownScrollOverflow();

const scrollerEl = shallowRef<HTMLElement | null>(null);

function setScrollerEl(el: Element | ComponentPublicInstance | null): void {
  const node = isHTMLElement(el) ? el : null;
  scrollerEl.value = node;
  overflowScrollRef(node);
}

// Keep the initial attachment through a settle, as upstream Carousel does.
// Passing a new object while paging stays enabled must not interrupt a flick.
const snapPaging = computed<SnapPaging | null>(previous =>
  isSnapPaging(props.hasSnap) ? previous ?? props.hasSnap : null,
);

let detachPaging: (() => void) | null = null;

function syncPaging(): void {
  detachPaging?.();
  detachPaging = null;
  const el = scrollerEl.value;
  const paging = snapPaging.value;
  if (el == null || paging == null) return;
  detachPaging = attachSnapPaging(paging, el, followShown);
}

watch([snapPaging, scrollerEl], syncPaging, {flush: 'post'});

// ---------------------------------------------------------------------------
// wheel：Shift + 滚轮映射为横向滚动（官方 native 非 passive 监听）。
// 触控板横向分页由 SnapPaging 的 pager 自己接管（本监听只处理 held 时的 wheel
// 与 Shift+wheel 原生滚动）。
// ---------------------------------------------------------------------------

let wheelEl: HTMLElement | null = null;

function onWheel(event: WheelEvent): void {
  if (event.defaultPrevented) return;
  const el = scrollerEl.value;
  if (!el) return;
  const delta = event.deltaX || (event.shiftKey ? event.deltaY : 0);
  if (
    delta !== 0 &&
    moveHeldSnapPaging(el, (at, end) =>
      nearestStop(snapStops(el, at, end), at + (isRtlElement(el) ? -delta : delta)),
    )
  ) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  if (!event.shiftKey || event.deltaY === 0 || event.deltaX !== 0) return;
  event.preventDefault();
  el.scrollBy({left: event.deltaY, behavior: 'auto'});
}

function syncWheelListener(): void {
  const el = scrollerEl.value;
  if (wheelEl !== el) {
    wheelEl?.removeEventListener('wheel', onWheel);
    wheelEl = el;
  }
  if (el == null) return;
  el.removeEventListener('wheel', onWheel);
  if (hasOverflow.value) {
    el.addEventListener('wheel', onWheel, {passive: false});
  }
}

watch([hasOverflow, scrollerEl], syncWheelListener, {flush: 'post'});

// ---------------------------------------------------------------------------
// 导航：官方 scrollBy / scrollToIndex / pagingStep
// ---------------------------------------------------------------------------

/**
 * Where an edge press under snap paging goes from offset `at`: about one view
 * on, to the nearest stop and at least one stop on. With `wraps`, a press past
 * an edge goes to the opposite edge.
 */
function pagingStep(
  el: HTMLElement,
  at: number,
  end: number,
  direction: -1 | 1,
  wraps: boolean,
): number {
  if (wraps && (direction === 1 ? at >= end - 0.5 : at <= 0.5)) {
    return direction === 1 ? 0 : end;
  }
  const firstChild = el.firstElementChild as HTMLElement | null;
  const itemWidth = firstChild ? firstChild.offsetWidth : 0;
  const amount = el.clientWidth - itemWidth * 0.5;
  const stops = snapStops(el, at, end);
  const nearest = nearestStop(stops, at + direction * Math.max(amount, itemWidth));
  if (direction === 1 && nearest <= at + 0.5) {
    return stops.find(stop => stop > at + 0.5) ?? nearest;
  }
  if (direction === -1 && nearest >= at - 0.5) {
    return [...stops].reverse().find(stop => stop < at - 0.5) ?? nearest;
  }
  return nearest;
}

const isPaging = computed(() => snapPaging.value != null);

function scrollBy(direction: -1 | 1): void {
  const el = scrollerEl.value;
  if (!el) return;
  // 分页值存在时由 pager 移动行：接管 held-row、按速度选停止点、惯性 settle，
  // settle 结束后 hand-back 到原生滚动（官方 scrollBy 的 paging 分支）。
  if (
    moveSnapPaging(el, (at, end) =>
      pagingStep(el, at, end, direction, props.hasLoop && hasOverflow.value),
    )
  ) {
    return;
  }
  const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth';
  const rtlSign = isRtlElement(el) ? -1 : 1;

  // Wrap-around：溢出且 hasLoop 时，越过边缘的按压跳到另一侧边缘。
  if (props.hasLoop && hasOverflow.value) {
    const atEnd = direction === 1 && !overflowEnd.value;
    const atStart = direction === -1 && !overflowStart.value;
    if (atEnd || atStart) {
      el.scrollBy({left: rtlSign * -direction * el.scrollWidth, behavior});
      return;
    }
  }

  const firstChild = el.firstElementChild as HTMLElement | null;
  const itemWidth = firstChild ? firstChild.offsetWidth : 0;
  const amount = el.clientWidth - itemWidth * 0.5;
  if (isPaging.value) {
    const end = Math.max(0, el.scrollWidth - el.clientWidth);
    const next = pagingStep(el, Math.abs(el.scrollLeft), end, direction, false);
    el.scrollTo({left: rtlSign * next, behavior});
    return;
  }
  el.scrollBy({
    left: rtlSign * direction * Math.max(amount, itemWidth),
    behavior,
  });
}

function scrollToIndex(index: number): void {
  const el = scrollerEl.value;
  const items = el?.children;
  if (!el || !items || items.length === 0) return;
  const clamped = Math.max(0, Math.min(index, items.length - 1));
  const target = items[clamped] as HTMLElement | undefined;
  if (target == null) return;
  const containerRect = el.getBoundingClientRect();
  const itemRect = target.getBoundingClientRect();
  const delta = isRtlElement(el)
    ? itemRect.right - containerRect.right
    : itemRect.left - containerRect.left;
  if (
    moveSnapPaging(el, (at, end) =>
      nearestStop(snapStops(el, at, end), at + (isRtlElement(el) ? -delta : delta)),
    )
  ) {
    return;
  }
  el.scrollBy({left: delta, behavior: prefersReducedMotion() ? 'auto' : 'smooth'});
}

// ---------------------------------------------------------------------------
// 按钮可用性 + 焦点交接
// ---------------------------------------------------------------------------

/** With loop, both directions stay reachable whenever the content overflows. */
const canScrollStart = computed(() =>
  props.hasLoop && hasOverflow.value ? true : overflowStart.value,
);
const canScrollEnd = computed(() =>
  props.hasLoop && hasOverflow.value ? true : overflowEnd.value,
);

const focusedNav = ref<'start' | 'end' | null>(null);
const startButton = ref<ComponentPublicInstance | null>(null);
const endButton = ref<ComponentPublicInstance | null>(null);

function navButtonElement(side: 'start' | 'end'): HTMLElement | null {
  const instance = side === 'start' ? startButton.value : endButton.value;
  const el = (instance as unknown as {el?: unknown} | null)?.el;
  return isHTMLElement(el) && el.localName === 'button' ? el : null;
}

function onNavBlur(side: 'start' | 'end', event: FocusEvent): void {
  const el = event.currentTarget as HTMLElement | null;
  // 被 commit 禁用的按钮会先失焦：那不是人移开焦点，不能清掉记录。
  if (side != null && el?.getAttribute('aria-disabled') !== 'true') {
    focusedNav.value = null;
  }
}

// 导航按钮在脚下变禁用时，浏览器会把焦点丢到 <body>；把焦点交回滚动区
// （官方同一 Effect；只在「刚变禁用且原本持有焦点」的这一次转场生效）。
watch(
  [canScrollStart, canScrollEnd],
  (next, previous) => {
    const side = focusedNav.value;
    if (previous == null || side == null) return;
    const wasEnabled = side === 'start' ? previous[0] : previous[1];
    const isEnabled = side === 'start' ? next[0] : next[1];
    if (!wasEnabled || isEnabled) return;
    const pressed = navButtonElement(side);
    if (pressed == null) return;
    const doc = pressed.ownerDocument;
    const active = deepActiveElementFor(pressed);
    if (active !== pressed && active !== doc.body) return;
    const receiver = scrollerEl.value;
    if (receiver == null) return;
    focusedNav.value = null;
    receiver.focus({preventScroll: true});
  },
  {flush: 'post'},
);

// ---------------------------------------------------------------------------
// Imperative handle（官方 useImperativeHandle → defineExpose）
// ---------------------------------------------------------------------------

const handle: CarouselHandle = {
  scrollNext: () => scrollBy(1),
  scrollPrev: () => scrollBy(-1),
  scrollTo: (index: number) => scrollToIndex(index),
  canScrollNext: () => (props.hasLoop ? hasOverflow.value : overflowEnd.value),
  canScrollPrev: () => (props.hasLoop ? hasOverflow.value : overflowStart.value),
};

useImperativeHandle(() => {
  const target = props.handleRef;
  if (typeof target === 'function' || isRef(target) || (target && 'current' in target)) return target;
  return null;
}, handle);

onBeforeUnmount(() => {
  detachPaging?.();
  detachPaging = null;
  wheelEl?.removeEventListener('wheel', onWheel);
  wheelEl = null;
});

// ---------------------------------------------------------------------------
// 主题属性 / 类 / 内联样式
// ---------------------------------------------------------------------------

const rootProps = computed<Record<string, unknown>>(() => {
  const {class: themeClass} = themeProps('carousel');
  const {class: consumerClass, style: consumerStyle, ...rest} = attrs;
  const style = toStyle(props.xstyle, consumerStyle as CSSProperties | undefined);
  return {
    ...rest,
    'data-testid': getDataTestId(props),
    role: 'region',
    'aria-label': ariaLabel.value,
    'aria-roledescription': 'carousel',
    class: cx(themeClass, props.className, consumerClass as ClassInput),
    ...(style !== undefined ? {style} : {}),
  };
});

/** 边缘渐变（只在客户端由溢出状态驱动；SSR 无 class）。 */
const fadeModifier = computed<string | null>(() => {
  if (!props.hasEdgeFade) return null;
  if ((props.hasLoop && hasOverflow.value) || (overflowStart.value && overflowEnd.value)) {
    return 'astryx-carousel--fade-both';
  }
  if (overflowStart.value) return 'astryx-carousel--fade-start';
  if (overflowEnd.value) return 'astryx-carousel--fade-end';
  return null;
});

const scrollerProps = computed<Record<string, unknown>>(() => {
  const {class: themeClass, ...themeData} = themeProps('carousel-scroller', {
    gap: props.gap,
    padding: props.padding,
    snap: props.hasSnap ? 'snap' : null,
    edgeFade: props.hasEdgeFade ? 'edge-fade' : null,
  });
  return {
    role: 'group',
    'aria-label': ariaLabel.value,
    tabindex: hasOverflow.value ? 0 : -1,
    'data-astryx-focus-owner': '',
    ...themeData,
    class: cx(themeClass, fadeModifier.value),
  };
});

// ---------------------------------------------------------------------------
// 覆盖层（Layer 自定义锚点定位）
// ---------------------------------------------------------------------------

const rootEl = shallowRef<HTMLDivElement | null>(null);
watch([rootEl, () => props.containerRef], ([element, target], _, onCleanup) => {
  if (!element || !target) return;
  const detach = mergeRefs(target)(element);
  if (detach) onCleanup(detach);
}, {flush: 'post'});
const overlayStyle: CSSProperties = {
  positionArea: 'center',
  width: 'anchor-size(width)',
  height: 'anchor-size(height)',
};

const startIcon = computed(() =>
  h(Icon, {icon: 'chevronLeft', size: 'xsm', class: 'astryx-carousel__nav-icon'}),
);
const endIcon = computed(() =>
  h(Icon, {icon: 'chevronRight', size: 'xsm', class: 'astryx-carousel__nav-icon'}),
);

const startPillClasses = computed<ClassInput[]>(() => [
  'astryx-carousel__button-pill',
  'astryx-carousel__button-pill--start',
  isFirstMeasurement.value && 'astryx-carousel__button-pill--unfaded',
  !canScrollStart.value && 'astryx-carousel__button-pill--hidden',
]);

const endPillClasses = computed<ClassInput[]>(() => [
  'astryx-carousel__button-pill',
  'astryx-carousel__button-pill--end',
  isFirstMeasurement.value && 'astryx-carousel__button-pill--unfaded',
  !canScrollEnd.value && 'astryx-carousel__button-pill--hidden',
]);

defineExpose({
  ...handle,
  el: scrollerEl,
  root: rootEl,
});
</script>

<style>
@layer astryx-base {
  /*
   * 官方 Carousel.tsx stylex.create({root, scroller, fadeStart, fadeEnd, fadeBoth,
   * snap, item, buttonOverlay, buttonPill, buttonPillStart, buttonPillEnd,
   * buttonHidden, buttonPillUnfaded, buttonUnfaded, buttonRadiusOverride}) + gapStyles + paddingStyles
   * + focusWithinOwnerOverlay + focusOwnerProps + rtlStyles.mirror —— 逐条翻译。
   */

  /* ---- styles.root ------------------------------------------------------ */
  .astryx-carousel {
    position: relative;
    display: flex;
    align-items: center;
    min-width: 0;
    max-width: 100%;
    overflow: clip;
    overflow-clip-margin: 1px;
  }

  /* Paint the scroller's ring over its edge-fade mask. */
  .astryx-carousel::after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    border-radius: inherit;
    outline-style: none;
  }

  .astryx-carousel:has(> [data-astryx-focus-owner]:focus-visible)::after {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: calc(-1 * var(--focus-outline-width));
  }

  /* ---- styles.scroller -------------------------------------------------- */
  .astryx-carousel-scroller {
    display: flex;
    align-items: center;
    overflow-x: auto;
    overflow-y: hidden;
    /* 1px bleed for tab indicator; no token at this size */
    padding-bottom: 1px;
    margin-bottom: -1px;
    overscroll-behavior-x: contain;
    scroll-behavior: smooth;
    scrollbar-width: none;
    mask-image: none;
    /* focusOutlineStyles.suppressed：环由根绘制。 */
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-carousel-scroller {
      scroll-behavior: auto;
    }
  }

  /* ---- fade 边（官方按溢出状态挂 fadeStart / fadeEnd / fadeBoth 类） ---- */
  .astryx-carousel-scroller.astryx-carousel--fade-start {
    mask-image: linear-gradient(to right, transparent 0%, rgba(0,0,0,0.3) 2px, black var(--spacing-1));
  }

  .astryx-carousel-scroller.astryx-carousel--fade-start:is([dir='rtl'] *) {
    mask-image: linear-gradient(to left, transparent 0%, rgba(0,0,0,0.3) 2px, black var(--spacing-1));
  }

  .astryx-carousel-scroller.astryx-carousel--fade-end {
    mask-image: linear-gradient(to left, transparent 0%, rgba(0,0,0,0.3) 2px, black var(--spacing-1));
  }

  .astryx-carousel-scroller.astryx-carousel--fade-end:is([dir='rtl'] *) {
    mask-image: linear-gradient(to right, transparent 0%, rgba(0,0,0,0.3) 2px, black var(--spacing-1));
  }

  .astryx-carousel-scroller.astryx-carousel--fade-both {
    mask-image: linear-gradient(to right, transparent 0%, rgba(0,0,0,0.3) 2px, black var(--spacing-1), black calc(100% - var(--spacing-1)), rgba(0,0,0,0.3) calc(100% - 2px), transparent 100%);
  }

  /* ---- styles.snap ------------------------------------------------------ */
  .astryx-carousel-scroller[data-snap='snap'] {
    scroll-snap-type: x mandatory;
  }

  /* ---- styles.item ------------------------------------------------------ */
  .astryx-carousel__item {
    scroll-snap-align: start;
    display: flex;
    flex-shrink: 0;
  }

  /* ---- gapStyles（官方以 data-gap 反射） -------------------------------- */
  .astryx-carousel-scroller[data-gap='0'] {
    gap: var(--spacing-0);
  }
  .astryx-carousel-scroller[data-gap='0.5'] {
    gap: var(--spacing-0-5);
  }
  .astryx-carousel-scroller[data-gap='1'] {
    gap: var(--spacing-1);
  }
  .astryx-carousel-scroller[data-gap='1.5'] {
    gap: var(--spacing-1-5);
  }
  .astryx-carousel-scroller[data-gap='2'] {
    gap: var(--spacing-2);
  }
  .astryx-carousel-scroller[data-gap='3'] {
    gap: var(--spacing-3);
  }
  .astryx-carousel-scroller[data-gap='4'] {
    gap: var(--spacing-4);
  }

  /* ---- paddingStyles（padding-inline + scroll-padding-inline 成对） ----- */
  .astryx-carousel-scroller[data-padding='0'] {
    padding-inline: var(--spacing-0);
    scroll-padding-inline: var(--spacing-0);
  }
  .astryx-carousel-scroller[data-padding='0.5'] {
    padding-inline: var(--spacing-0-5);
    scroll-padding-inline: var(--spacing-0-5);
  }
  .astryx-carousel-scroller[data-padding='1'] {
    padding-inline: var(--spacing-1);
    scroll-padding-inline: var(--spacing-1);
  }
  .astryx-carousel-scroller[data-padding='1.5'] {
    padding-inline: var(--spacing-1-5);
    scroll-padding-inline: var(--spacing-1-5);
  }
  .astryx-carousel-scroller[data-padding='2'] {
    padding-inline: var(--spacing-2);
    scroll-padding-inline: var(--spacing-2);
  }
  .astryx-carousel-scroller[data-padding='3'] {
    padding-inline: var(--spacing-3);
    scroll-padding-inline: var(--spacing-3);
  }
  .astryx-carousel-scroller[data-padding='4'] {
    padding-inline: var(--spacing-4);
    scroll-padding-inline: var(--spacing-4);
  }
  .astryx-carousel-scroller[data-padding='5'] {
    padding-inline: var(--spacing-5);
    scroll-padding-inline: var(--spacing-5);
  }
  .astryx-carousel-scroller[data-padding='6'] {
    padding-inline: var(--spacing-6);
    scroll-padding-inline: var(--spacing-6);
  }
  .astryx-carousel-scroller[data-padding='8'] {
    padding-inline: var(--spacing-8);
    scroll-padding-inline: var(--spacing-8);
  }
  .astryx-carousel-scroller[data-padding='10'] {
    padding-inline: var(--spacing-10);
    scroll-padding-inline: var(--spacing-10);
  }

  /* ---- styles.buttonOverlay（覆盖层本体；定位由内联 style 提供） -------- */
  .astryx-carousel__overlay {
    display: flex;
    justify-content: space-between;
    align-items: center;
    pointer-events: none;
  }

  /* ---- styles.buttonPill ------------------------------------------------ */
  .astryx-carousel__button-pill {
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: var(--color-background-popover);
    border-radius: var(--radius-full);
    box-shadow: var(--shadow-med);
    pointer-events: auto;
    opacity: 1;
    transition-property: opacity;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    /* 官方 buttonRadiusOverride：覆写 Button 的圆角变量。 */
    --_button-radius: var(--radius-full);
  }

  .astryx-carousel__button-pill--start {
    margin-inline-start: calc(var(--focus-outline-offset) + var(--focus-outline-width));
  }

  .astryx-carousel__button-pill--end {
    margin-inline-end: calc(var(--focus-outline-offset) + var(--focus-outline-width));
  }

  /* ---- styles.buttonHidden ---------------------------------------------- */
  .astryx-carousel__button-pill--hidden {
    opacity: 0;
    pointer-events: none;
  }

  /* Apply initial overflow edges before paint. Only the disabled fade is
     suppressed on the button, so a hover or press still transitions. */
  .astryx-carousel__button-pill--unfaded {
    transition-property: none;
  }

  .astryx-carousel__button-pill--unfaded > .astryx-button {
    transition-property: background-image, background-color, color, transform;
  }

  /* ---- utils/rtlStyles.mirror（导航箭头在 RTL 下镜像） ------------------ */
  .astryx-carousel__nav-icon:is([dir='rtl'] *) {
    transform: scaleX(-1);
  }
}
</style>

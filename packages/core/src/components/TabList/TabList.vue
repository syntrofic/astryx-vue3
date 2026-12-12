<template>
  <component
    :is="wrapperTag"
    :ref="setListEl"
    v-bind="rootAttrs"
    :class="[rootClass, attrs.class]"
    @keydown="handleRootKeyDown"
    @focusin="handleRootFocus"
    @focusout="handleRootBlur">
    <div
      :ref="setStripEl"
      v-bind="stripAttrs"
      :class="stripClass">
      <slot />
    </div>
    <button
      v-if="hasScroll && overflowStart"
      type="button"
      aria-hidden="true"
      tabindex="-1"
      :class="arrowClass('start')"
      @mousedown.prevent
      @click="scrollToStart">
      <Icon
        icon="chevronLeft"
        size="sm"
        color="inherit"
        class="astryx-tab-scroll-button__icon-mirror" />
    </button>
    <button
      v-if="hasScroll && overflowEnd"
      type="button"
      aria-hidden="true"
      tabindex="-1"
      :class="arrowClass('end')"
      @mousedown.prevent
      @click="scrollToEnd">
      <Icon
        icon="chevronRight"
        size="sm"
        color="inherit"
        class="astryx-tab-scroll-button__icon-mirror" />
    </button>
    <component :is="hintElement" />
  </component>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TabList/TabList.tsx（775 行）

/**
 * @file TabList.vue
 * @input props: value / onChange / size / layout / hasDivider / isFullBleed /
 *   role / overflow / xstyle；默认插槽 = Tab / TabMenu
 * @output 默认 `<nav class="astryx-tab-list" data-size aria-label="Tabs">` +
 *   内层 `<div class="astryx-tab-strip">`；`role="tablist"` 时外层改 `<div>`、
 *   内层承载 `role="tablist"` + aria-selected/aria-controls 模式。
 * @position Tab 家族容器；通过 TabListContext 提供 value/onChange/size/layout/pattern。
 *
 * 行为逐条对齐官方：
 * - roving tabindex（单一 Tab stop）+ 方向键 / Home / End（tabs 模式仅左右，
 *   nav 模式四向），跳过 disabled，wrap；RTL 感知；
 * - 默认 aria-label 使用 i18n 的 Tabs 文案；
 * - `data-astryx-edge-comp=""` 始终输出（官方 EDGE_COMP_ATTR）；
 * - strip 溢出时渲染两侧滚动按钮（hover 指针可见，aria-hidden + tabindex=-1），
 *   选中项变化滚动到可见区；
 * - 复用共享键盘提示和滚动边缘观测。
 */

import {useSize} from '../SizeContext';
import {computed, onMounted, onUpdated, provide, reactive, shallowRef, useAttrs, watch} from 'vue';
import {cx, observeResize, themeProps, toStyle, type XStyle} from '../../utils';
import {createDevWarnings} from '../../composables/devWarning';
import {isRtlElement} from '../../composables/isRtlElement';
import {isElement, isHTMLElement} from '../../composables/nodeType';
import {useKeyboardHint} from '../../composables/useKeyboardHint';
import {useListFocus} from '../../composables/useListFocus';
import {useScrollOverflow} from '../../composables/useScrollOverflow';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/TabList/TabList.generated';
import {Icon} from '../Icon';
import {TabListContext, type TabListLayout, type TabListSize} from './TabListContext';
import type {TabListProps} from './TabList.types';

defineOptions({name: 'AstryxTabList', inheritAttrs: false});

const props = withDefaults(defineProps<TabListProps>(), {
  size: undefined,
  layout: 'hug',
  hasDivider: false,
  isFullBleed: undefined,
  role: undefined,
  overflow: 'auto',
  xstyle: undefined,
});

const attrs = useAttrs();
const emit = defineEmits<{change: [value: string]; 'update:value': [value: string]}>();

registerEnglishFallback(english);
const t = useComponentTranslator();

/** 官方 useSize(sizeProp, 'md')。 */
const size = useSize<TabListSize>(() => props.size, 'md');
const layout = computed<TabListLayout>(() => props.layout);
const edge = computed(() => props.edge ?? (props.isFullBleed ? 'bleed' : 'padded'));
const isOutset = computed(() => layout.value !== 'fill' && edge.value.startsWith('outset'));
const isTabList = computed(() => props.role === 'tablist');
const hasScroll = computed(() => props.overflow !== 'visible');
const wrapperTag = computed(() => (isTabList.value ? 'div' : 'nav'));

const TAB_STOP_SELECTOR = '[data-tab-value],[data-tab-menu]';
const TAB_LIST_BOUNDARY = '.astryx-tab-list, [popover]';

const {listRef, handleKeyDown, handleFocus} = useListFocus<HTMLElement>({
  itemSelector: TAB_STOP_SELECTOR,
  boundarySelector: TAB_LIST_BOUNDARY,
  get orientation() {
    return isTabList.value ? 'horizontal' : 'both';
  },
  hasRovingTabIndex: true,
});

const wrapperEl = listRef;
const stripEl = shallowRef<HTMLDivElement | null>(null);
const {scrollRef, overflowStart, overflowEnd} = useScrollOverflow();
const hint = useKeyboardHint();
const {hintElement} = hint;
let focusRevealedValue: string | null = null;

function setListEl(el: unknown): void {
  wrapperEl.value = isHTMLElement(el) ? el : null;
}
function setStripEl(el: unknown): void {
  stripEl.value = isHTMLElement(el) ? (el as HTMLDivElement) : null;
}

watch([stripEl, hasScroll], ([strip, enabled]) => scrollRef(enabled ? strip : null), {flush: 'post'});

function revealStop(stop: HTMLElement | null): void {
  const strip = stripEl.value;
  if (!hasScroll.value || !strip || !stop || !strip.contains(stop)) return;
  const stripBox = strip.getBoundingClientRect();
  const stopBox = stop.getBoundingClientRect();
  const style = strip.ownerDocument.defaultView?.getComputedStyle(strip);
  const inset = Number.parseFloat(style?.scrollPaddingLeft ?? '') || 0;
  const pastEnd = stopBox.right - (stripBox.right - inset);
  const pastStart = stopBox.left - (stripBox.left + inset);
  const tooWide = stopBox.width > stripBox.width - 2 * inset;
  const delta = tooWide
    ? (isRtlElement(strip) ? pastEnd : pastStart)
    : (pastEnd > 0 ? pastEnd : Math.min(0, pastStart));
  if (delta !== 0) strip.scrollBy?.({left: delta, behavior: 'instant'});
}

function revealSelectedTab(): void {
  const strip = stripEl.value;
  const selected = strip == null ? null : Array.from(strip.querySelectorAll<HTMLElement>('[data-tab-value]'))
    .find(tab => tab.dataset.tabValue === props.value && tab.closest(TAB_LIST_BOUNDARY) === wrapperEl.value) ?? null;
  revealStop(selected);
}

watch(() => props.value, (value, _oldValue, onCleanup) => {
  const view = stripEl.value?.ownerDocument.defaultView;
  if (value === focusRevealedValue && typeof view?.requestAnimationFrame === 'function') {
    const frame = view.requestAnimationFrame(revealSelectedTab);
    onCleanup(() => view.cancelAnimationFrame(frame));
  } else {
    revealSelectedTab();
  }
}, {flush: 'post'});

watch([wrapperEl, hasScroll], ([wrapper, enabled], _previous, onCleanup) => {
  if (wrapper && enabled) onCleanup(observeResize(wrapper, revealSelectedTab));
}, {flush: 'post'});

function scrollByPage(direction: -1 | 1): void {
  const strip = stripEl.value;
  if (strip == null) return;
  const sign = isRtlElement(strip) ? -1 : 1;
  strip.scrollBy?.({left: sign * direction * strip.clientWidth * 0.8});
}
function scrollToStart(): void {
  scrollByPage(-1);
}
function scrollToEnd(): void {
  scrollByPage(1);
}

// ---------------------------------------------------------------------------
// 键盘 / 焦点
// ---------------------------------------------------------------------------
function callerHandler(...names: string[]): ((event: Event) => void) | undefined {
  const record = attrs as Record<string, unknown>;
  for (const name of names) {
    const handler = record[name];
    if (typeof handler === 'function') return handler as (event: Event) => void;
  }
  return undefined;
}

function handleRootKeyDown(event: KeyboardEvent): void {
  const onKeyDown = callerHandler('onKeydown') ?? props.onKeyDown;
  onKeyDown?.(event);
  if (event.defaultPrevented) return;
  hint.onKeyDown(event);
  handleKeyDown(event);
}

function handleRootFocus(event: FocusEvent): void {
  props.onFocus?.(event);
  if (event.defaultPrevented) return;
  hint.onFocus(event);
  handleFocus(event);
  const stop = isElement(event.target) ? event.target.closest<HTMLElement>(TAB_STOP_SELECTOR) : null;
  if (!stop || stop.closest(TAB_LIST_BOUNDARY) !== wrapperEl.value) return;
  revealStop(stop);
  focusRevealedValue = stop.dataset.tabValue ?? null;
}

function handleRootBlur(event: FocusEvent): void {
  props.onBlur?.(event);
  focusRevealedValue = null;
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
  TabListContext,
  reactive({
    value: computed(() => props.value),
    onChange: (next: string) => commitChange(next),
    size,
    layout,
    pattern: computed(() => (isTabList.value ? ('tabs' as const) : ('nav' as const))),
  }),
);

// ---------------------------------------------------------------------------
// 根 / strip 属性与类
// ---------------------------------------------------------------------------
const ariaLabelFromProps = computed(() => {
  const value = (attrs as Record<string, unknown>)['aria-label'];
  return typeof value === 'string' ? value : undefined;
});
const ariaLabelledBy = computed(() => {
  const value = (attrs as Record<string, unknown>)['aria-labelledby'];
  return typeof value === 'string' ? value : undefined;
});
const ariaLabel = computed(() => ariaLabelFromProps.value ?? t('@astryx.tabList.label'));

const callerAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    onKeydown: _a,
    onKeyDown: _b,
    onFocus: _c,
    onBlur: _d,
    'aria-orientation': _e,
    'aria-label': _g,
    'aria-labelledby': _h,
    'data-astryx-edge-comp': _f,
    ...rest
  } = attrs as Record<string, unknown> & {class?: unknown; style?: unknown};
  return rest;
});

const themedData = computed(() => themeProps('tab-list', {size: size.value}));

const rootAttrs = computed(() => {
  const out: Record<string, unknown> = {};
  if (!isTabList.value) {
    if (props.role !== undefined) out['role'] = props.role;
    out['aria-label'] = ariaLabel.value;
    if (ariaLabelledBy.value != null) out['aria-labelledby'] = ariaLabelledBy.value;
  }
  out['data-astryx-edge-comp'] = '';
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
    layout.value === 'fill' && 'astryx-tab-list--fill',
    props.hasDivider && 'astryx-tab-list--divider',
    edge.value === 'bleed' && 'astryx-tab-list--full-bleed',
    isOutset.value && edge.value !== 'outsetEnd' && 'astryx-tab-list--outset-start',
    isOutset.value && edge.value !== 'outsetStart' && 'astryx-tab-list--outset-end',
    props.className,
  ),
);

const rootStyle = computed(() => toStyle(props.xstyle, attrs.style as XStyle));

const stripAttrs = computed(() => {
  const out: Record<string, unknown> = {};
  if (isTabList.value) {
    out['role'] = 'tablist';
    out['aria-label'] = ariaLabel.value;
    if (ariaLabelledBy.value != null) out['aria-labelledby'] = ariaLabelledBy.value;
  }
  return out;
});

const stripClass = computed(() =>
  cx(
    'astryx-tab-strip',
    hasScroll.value && 'astryx-tab-strip--scroll',
    edge.value === 'bleed' && 'astryx-tab-strip--full-bleed',
    hasScroll.value && overflowStart.value && overflowEnd.value && 'astryx-tab-strip--fade-both',
    hasScroll.value && overflowStart.value && !overflowEnd.value && 'astryx-tab-strip--fade-start',
    hasScroll.value && overflowEnd.value && !overflowStart.value && 'astryx-tab-strip--fade-end',
  ),
);

function arrowClass(side: 'start' | 'end'): string {
  return cx(
    'astryx-tab-scroll-button',
    `astryx-tab-scroll-button--${side}`,
    `astryx-tab-scroll-button--size-${size.value}`,
  );
}

const warn = createDevWarnings();
function warnInvalidTabContent(): void {
  if (import.meta.env?.PROD) return;
  if (props.edge != null && props.isFullBleed != null) {
    warn('TabList', 'Both edge and the deprecated isFullBleed were supplied. edge takes precedence.', 'edge');
  }
  if (!isTabList.value || !stripEl.value) return;
  const stranger = Array.from(stripEl.value.children).find(child => child.getAttribute('role') !== 'tab');
  if (stranger) {
    warn('TabList',
      `role="tablist" owns only tabs, but the strip contains a <${stranger.localName}> that is not one. ` +
      'Render menus and other controls outside the strip, or drop the role for the navigation pattern.',
      'content');
  }
}
onMounted(warnInvalidTabContent);
onUpdated(warnInvalidTabContent);

defineExpose({el: wrapperEl});
</script>

<style>
@layer astryx-base {
  /* ---- nav ---- */
  .astryx-tab-list {
    display: flex;
    align-items: stretch;
    gap: var(--spacing-0-5);
    max-width: 100%;
    min-width: 0;
    position: relative;
  }

  /* TabList.styles.fill */
  .astryx-tab-list--fill {
    width: 100%;
  }

  /* divider */
  .astryx-tab-list--divider {
    border-bottom-width: var(--border-width);
    border-bottom-style: solid;
    border-bottom-color: var(--color-border);
    padding-bottom: var(--spacing-1);
    --_tab-indicator-bottom: calc(-1 * (var(--spacing-1) + var(--border-width)));
  }

  /* fullBleed */
  .astryx-tab-list--full-bleed {
    margin-inline-start: calc(-1 * var(--container-padding-inline-start, 0px));
    margin-inline-end: calc(-1 * var(--container-padding-inline-end, 0px));
    max-width: none;
    width: calc(100% + var(--container-padding-inline-start, 0px) + var(--container-padding-inline-end, 0px));
  }

  /* ---- strip ---- */
  .astryx-tab-strip {
    display: flex;
    align-items: stretch;
    gap: inherit;
    flex-grow: 1;
    flex-shrink: 1;
    min-width: 0;
    align-self: flex-start;
  }

  /* ---- stripScroll ---- */
  .astryx-tab-strip--scroll {
    overflow-x: auto;
    overflow-y: hidden;
    overscroll-behavior-x: contain;
    scroll-padding-inline: calc(var(--_tab-strip-bleed) + var(--spacing-8));
    scrollbar-width: none;
    scroll-behavior: smooth;
    --_tab-strip-bleed: 0px;
    padding-top: var(--_tab-strip-bleed);
    margin-top: calc(-1 * (var(--_tab-strip-bleed)));
    padding-bottom: max(var(--_tab-strip-bleed), calc(-1 * var(--_tab-indicator-bottom, -1px)));
    margin-bottom: calc(-1 * (max(var(--_tab-strip-bleed), calc(-1 * var(--_tab-indicator-bottom, -1px)))));
    padding-inline: var(--_tab-strip-bleed);
    margin-inline: calc(-1 * (var(--_tab-strip-bleed)));
    mask-image: none;
    transition-property: mask-image;
    transition-duration: var(--duration-medium);
    transition-timing-function: var(--ease-standard);
  }

  .astryx-tab-strip--scroll:has(:focus-visible) {
    --_tab-strip-bleed: calc(var(--focus-outline-width) + var(--focus-outline-offset));
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-tab-strip--scroll {
      scroll-behavior: auto;
      transition-duration: 0;
    }
  }

  /* fullBleedStrip */
  .astryx-tab-strip--full-bleed {
    padding-inline-start: calc(var(--_tab-strip-bleed, 0px) + max(var(--container-padding-inline-start, 0px) - var(--spacing-3), 0px));
    padding-inline-end: calc(var(--_tab-strip-bleed, 0px) + max(var(--container-padding-inline-end, 0px) - var(--spacing-3), 0px));
  }

  /* ---- 边缘 fade ---- */
  .astryx-tab-strip--fade-start {
    mask-image: linear-gradient(to right, transparent var(--_tab-strip-bleed), black calc(var(--_tab-strip-bleed) + var(--spacing-8)));
  }

  .astryx-tab-strip--fade-start:is([dir='rtl'] *) {
    mask-image: linear-gradient(to left, transparent var(--_tab-strip-bleed), black calc(var(--_tab-strip-bleed) + var(--spacing-8)));
  }

  .astryx-tab-strip--fade-end {
    mask-image: linear-gradient(to left, transparent var(--_tab-strip-bleed), black calc(var(--_tab-strip-bleed) + var(--spacing-8)));
  }

  .astryx-tab-strip--fade-end:is([dir='rtl'] *) {
    mask-image: linear-gradient(to right, transparent var(--_tab-strip-bleed), black calc(var(--_tab-strip-bleed) + var(--spacing-8)));
  }

  .astryx-tab-strip--fade-both {
    mask-image: linear-gradient(to right, transparent var(--_tab-strip-bleed), black calc(var(--_tab-strip-bleed) + var(--spacing-8)), black calc(100% - calc(var(--_tab-strip-bleed) + var(--spacing-8))), transparent calc(100% - var(--_tab-strip-bleed)));
  }

  /* ---- 滚动按钮 ---- */
  /* src/utils/rtlStyles.ts :: mirror（TabList.tsx 两个滚动按钮的 Icon xstyle） */
  .astryx-tab-scroll-button__icon-mirror:is([dir='rtl'] *) {
    transform: scaleX(-1);
  }

  .astryx-tab-scroll-button {
    position: absolute;
    top: 0;
    display: none;
    align-items: center;
    justify-content: center;
    padding: 0;
    border-width: 0;
    border-style: none;
    border-radius: var(--radius-full);
    background-color: var(--color-background-popover);
    box-shadow: var(--shadow-low);
    color: var(--color-text-secondary);
    cursor: pointer;
  }

  @media (hover: hover) {
    .astryx-tab-scroll-button {
      display: flex;
    }
  }

  .astryx-tab-scroll-button:hover:where(:not(:disabled, [aria-disabled='true'])) {
    color: var(--color-text-primary);
  }

  .astryx-tab-scroll-button:where(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  .astryx-tab-scroll-button--start {
    inset-inline-start: 0;
  }

  .astryx-tab-scroll-button--end {
    inset-inline-end: 0;
  }

  .astryx-tab-scroll-button--size-sm {
    width: var(--size-element-sm);
    height: var(--size-element-sm);
  }

  .astryx-tab-scroll-button--size-md {
    width: var(--size-element-md);
    height: var(--size-element-md);
  }

  .astryx-tab-scroll-button--size-lg {
    width: var(--size-element-lg);
    height: var(--size-element-lg);
  }
}
</style>

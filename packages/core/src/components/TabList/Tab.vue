<template>
  <component
    :is="rootTag"
    :ref="setRootEl"
    v-bind="rootAttrs"
    :class="[rootClass, props.className, $attrs.class]"
    @click="handleSelect">
    <span aria-hidden="true" :class="hoverClass" />
    <span v-if="hasIcon" :class="iconClass">
      <slot name="icon"><IconContent /></slot>
    </span>
    <span v-if="hasVisibleLabel" class="astryx-tab__label-container">
      <span class="astryx-tab__label-text"><slot name="label">{{ label }}</slot></span>
      <span aria-hidden="true" class="astryx-tab__label-sizer">{{ label }}</span>
    </span>
    <span v-if="hasEndContent" class="astryx-tab__end-content">
      <slot name="end-content"><EndContent /></slot>
    </span>
    <span class="astryx-tab-indicator" :data-selected="isSelected ? 'selected' : undefined" />
  </component>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TabList/Tab.tsx（492 行）

/**
 * @file Tab.vue
 * @input props: value / label / isLabelHidden / href / panelId / icon /
 *   selectedIcon / endContent / xstyle；slots: #icon / #label / #end-content
 * @output `<button>`（或 href 且非 tabs 模式时的 `<a>`）：
 *   class="astryx-tab" + data-selected，data-tab-value、data-astryx-pressable、
 *   data-astryx-edge-comp；tabs 模式 `role="tab" aria-selected aria-controls`，
 *   nav 模式 `aria-current`；内部 hover 层 / 图标 / label（含粗体 sizer）/ endContent / indicator。
 * @position Tab 家族单项；必须位于 TabList 内（否则与官方一样抛错）。
 *
 * 行为逐条对齐官方：
 * - 选中：aria-selected（tabs）或 aria-current="true"（nav）；
 * - tabs 模式忽略 href（仍渲染 button）；nav 模式 href → anchor；
 * - 禁用 = aria-disabled；点击拦下且不调用 consumer handler（focus/blur 除外）；
 * - consumer onClick 先执行，preventDefault() 阻止选中；
 * - tabindex：选中 0，其余 -1（roving tabindex 由 TabList 统一 stamp）。
 *
 * - 导航链接支持 as 和 LinkProvider；禁用时使用无 href 的原生 anchor。
 */

import {computed, h, isVNode, shallowRef, toRef, useAttrs, useSlots, type Component, type FunctionalComponent, type VNodeChild} from 'vue';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import {focusOutlineStyles} from '../../utils/focusOutline';
import {interactionOverlayStyles} from '../../utils/interactionOverlay';
import {withholdCallerHandlers} from '../../utils/disabledInteraction';
import {useDevWarning} from '../../composables/useDevWarning';
import {usePressFeedback} from '../../composables/usePressFeedback';
import {resolveAnchor} from '../Layer';
import {tabEdgeStop} from '../Layout/edgeCompensation.internal.stylex';
import {useLinkComponent} from '../Link';
import {useTabListContext} from './TabListContext';
import type {TabProps} from './Tab.types';

defineOptions({name: 'AstryxTab', inheritAttrs: false});

const props = withDefaults(defineProps<TabProps>(), {
  isLabelHidden: false,
  href: undefined,
  panelId: undefined,
  icon: null,
  selectedIcon: null,
  endContent: null,
  xstyle: undefined,
});

const slots = useSlots();
const attrs = useAttrs();
usePressFeedback();
const ctx = useTabListContext();
const linkComponent = useLinkComponent(toRef(props, 'as'));

const isSelected = computed(() => ctx.value === props.value);
const isFill = computed(() => ctx.layout === 'fill');
const isTabsPattern = computed(() => ctx.pattern === 'tabs');
const isDisabled = computed(() => {
  const value = (attrs as Record<string, unknown>)['aria-disabled'];
  return value === true || value === 'true';
});
const isLink = computed(() => props.href != null && !isTabsPattern.value);
const isTabRole = computed(() => isTabsPattern.value && !isLink.value);
const hasVisibleLabel = computed(() => !props.isLabelHidden && props.label !== '');

function isRenderable(node: unknown): boolean {
  return node != null && typeof node !== 'boolean' && node !== '';
}
const displayIcon = computed(() =>
  isSelected.value && isRenderable(props.selectedIcon) ? props.selectedIcon : props.icon,
);
const hasIcon = computed(() => slots.icon != null || isRenderable(displayIcon.value));
function renderContent(node: VNodeChild | Component): VNodeChild {
  if (typeof node === 'function' || (node != null && typeof node === 'object' && !isVNode(node) && !Array.isArray(node))) {
    return h(node as Component);
  }
  return node as VNodeChild;
}
const IconContent: FunctionalComponent = () => renderContent(displayIcon.value);
const EndContent: FunctionalComponent = () => renderContent(props.endContent);
const hasEndContent = computed(
  () => slots['end-content'] != null || isRenderable(props.endContent),
);

const rootTag = computed(() => {
  if (!isLink.value) return 'button';
  return isDisabled.value ? 'a' : linkComponent.value;
});

// ---------------------------------------------------------------------------
// 选择
// ---------------------------------------------------------------------------
function handleSelect(event: MouseEvent): void {
  if (isDisabled.value) {
    event.preventDefault();
    return;
  }
  const caller = (attrs as Record<string, unknown>)['onClick'];
  if (typeof caller === 'function') (caller as (event: MouseEvent) => void)(event);
  if (event.defaultPrevented) return;
  ctx.onChange(props.value);
}

// ---------------------------------------------------------------------------
// 根元素属性 / 类
// ---------------------------------------------------------------------------
const rootEl = shallowRef<HTMLElement | null>(null);
function setRootEl(value: unknown): void {
  rootEl.value = resolveAnchor(value);
}

const themedData = computed(() =>
  themeProps('tab', {selected: isSelected.value ? 'selected' : null}),
);

const callerAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    onClick: _onClick,
    ...rest
  } = attrs as Record<string, unknown> & {class?: unknown; style?: unknown};
  return withholdCallerHandlers(rest, isDisabled.value);
});

const controls = computed(() => {
  const fromAttrs = (attrs as Record<string, unknown>)['aria-controls'];
  return props.panelId ?? (typeof fromAttrs === 'string' ? fromAttrs : undefined);
});

useDevWarning('Tab', 'href is ignored in a role="tablist" TabList — a tab swaps a panel in place rather than navigating. Drop the href, or drop the role for the navigation pattern.',
  () => isTabRole.value && props.href != null);
useDevWarning('Tab', 'a tab in a role="tablist" TabList controls nothing: pass panelId with the id of the panel it opens, so assistive technology can associate the two.',
  () => isTabRole.value && controls.value == null);
useDevWarning('Tab', 'panelId does nothing outside a role="tablist" TabList — the navigation pattern has no panel to associate. Give the TabList role="tablist", or drop the panelId.',
  () => !isTabsPattern.value && props.panelId != null);

const rootAttrs = computed(() => {
  const out: Record<string, unknown> = {...callerAttrs.value};
  out['data-astryx-pressable'] = '';
  if (props.isLabelHidden) out['aria-label'] = props.label;
  out['data-astryx-edge-comp'] = '';
  out['data-tab-value'] = props.value;
  if (isTabRole.value) {
    out['role'] = 'tab';
    out['aria-selected'] = isSelected.value ? 'true' : 'false';
    out['aria-controls'] = controls.value;
  } else {
    out['aria-current'] = isSelected.value ? 'true' : undefined;
  }
  out['tabindex'] = isSelected.value ? 0 : -1;
  const {class: _themedClass, ...themedAttrs} = themedData.value;
  Object.assign(out, themedAttrs);
  if (isLink.value) {
    if (!isDisabled.value) out['href'] = props.href;
  } else {
    out['type'] = 'button';
  }
  const style = rootStyle.value;
  if (style != null) out['style'] = style;
  return out;
});

const rootClass = computed(() =>
  cx(
    themedData.value.class,
    // 官方 focusOutlineProps.focusVisible(styles.base, …, !isDisabled && tabScope,
    // !isDisabled && interactionOverlayStyles.pressedAlpha)：按压强度与释放动画
    // 写在 tab 自身，hover 层继承强度变量涂装（见 tab-extra.css 与下方 hover 规则）。
    focusOutlineStyles.focusVisible,
    tabEdgeStop.stop,
    !isDisabled.value && interactionOverlayStyles.pressedAlpha,
    isSelected.value && 'astryx-tab--selected',
    isFill.value ? 'astryx-tab--fill' : 'astryx-tab--hug',
    `astryx-tab--size-${ctx.size}`,
    isDisabled.value && 'astryx-tab--disabled',
  ),
);

const hoverClass = computed(() =>
  cx('astryx-tab__hover', `astryx-tab__hover--size-${ctx.size}`),
);
const iconClass = computed(() =>
  cx('astryx-tab__icon', `astryx-tab__icon--size-${ctx.size}`),
);

const rootStyle = computed(() => toStyle(props.xstyle, attrs.style as XStyle));

defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* ---- base ---- */
  .astryx-tab {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--spacing-1);
    isolation: isolate;
    --_tab-inset-inline-start: var(--spacing-3);
    --_tab-inset-inline-end: var(--spacing-3);
    padding-inline: var(--_tab-inset-inline-start) var(--_tab-inset-inline-end);
    outline-offset: 0;
    background-color: transparent;
    border-width: 0;
    border-style: none;
    border-radius: var(--radius-element);
    font-family: inherit;
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    font-weight: var(--font-weight-normal);
    color: var(--color-text-secondary);
    cursor: pointer;
    text-decoration: none;
    white-space: nowrap;
    transition-property: color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }

  .astryx-tab:where(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* ---- selected ---- */
  .astryx-tab--selected {
    color: var(--color-text-primary);
    font-weight: var(--font-weight-semibold);
  }

  /* ---- hoverBg（官方用 tabScope 祖先标记 + :hover/:active） ---- */
  .astryx-tab.astryx-tab-list__edge-stop:focus-visible {
    outline-offset: calc(0px - var(--focus-outline-width) - 2px);
  }
  .astryx-tab__hover {
    z-index: -1;
    position: absolute;
    inset: 0;
    margin: auto;
    width: 100%;
    border-radius: var(--radius-element);
    pointer-events: none;
    background-color: transparent;
    transition-property: background-color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }

  @media (hover: hover) {
    .astryx-tab:hover .astryx-tab__hover {
      background-color: var(--color-overlay-hover);
    }
  }

  .astryx-tab:active .astryx-tab__hover {
    background-color: var(--color-overlay-pressed);
  }

  @media (pointer: coarse) {
    .astryx-tab:active .astryx-tab__hover {
      background-color: transparent;
    }
  }

  /* 触摸按压：interactionOverlayStyles.pressedAlpha 共享类在 tab 自身声明
     --_press-paint / --astryx-press-alpha 强度与释放动画（官方同）；hover 层
     继承强度变量涂装 image 层。 */
  @media (pointer: coarse) {
    .astryx-tab[data-astryx-press='on'] .astryx-tab__hover,
    .astryx-tab[data-astryx-press='fading'] .astryx-tab__hover {
      background-image: var(--_press-paint-image);
    }
  }

  .astryx-tab__hover--size-sm {
    min-height: var(--size-element-sm);
  }

  .astryx-tab__hover--size-md {
    min-height: var(--size-element-md);
  }

  .astryx-tab__hover--size-lg {
    min-height: var(--size-element-lg);
  }

  /* ---- indicator ---- */
  .astryx-tab-indicator {
    position: absolute;
    bottom: var(--_tab-indicator-bottom, -1px);
    inset-inline-start: var(--_tab-inset-inline-start);
    inset-inline-end: var(--_tab-inset-inline-end);
    height: 2px;
    border-radius: var(--radius-full);
    pointer-events: none;
    transition-property: opacity, background-color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    background-color: transparent;
    opacity: 0;
  }

  .astryx-tab-indicator[data-selected='selected'] {
    background-color: var(--color-accent);
    opacity: 1;
  }

  /* ---- icon ---- */
  .astryx-tab__icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .astryx-tab__icon--size-sm {
    width: 14px;
    height: 14px;
  }

  .astryx-tab__icon--size-md {
    width: 16px;
    height: 16px;
  }

  .astryx-tab__icon--size-lg {
    width: 18px;
    height: 18px;
  }

  /* ---- label ---- */
  .astryx-tab__label-container {
    display: inline-grid;
    text-align: center;
  }

  .astryx-tab__label-text {
    grid-row-start: 1;
    grid-column-start: 1;
    align-self: center;
  }

  .astryx-tab__label-sizer {
    grid-row-start: 1;
    grid-column-start: 1;
    align-self: center;
    visibility: hidden;
    pointer-events: none;
    font-weight: var(--font-weight-semibold);
  }

  .astryx-tab__end-content {
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
  }

  /* ---- sizeStyles / layoutStyles ---- */
  .astryx-tab--size-sm {
    min-height: var(--size-element-sm);
  }

  .astryx-tab--size-md {
    min-height: var(--size-element-md);
  }

  .astryx-tab--size-lg {
    min-height: var(--size-element-lg);
  }

  .astryx-tab--hug {
    flex-shrink: 0;
  }

  .astryx-tab--fill {
    flex: 1;
    justify-content: center;
  }
}
</style>

<template>
  <component
    :is="Root"
    :ref="setRootEl"
    v-bind="mergeProps(forwardedAttrs(), theme, pressable)"
    :href="isDisabled ? undefined : href"
    :target="isDisabled ? undefined : target"
    :rel="rel"
    :download="download"
    :referrerpolicy="referrerPolicy"
    :aria-label="isIconOnly ? label : undefined"
    :aria-current="isSelected ? 'page' : undefined"
    :role="resolvedRole"
    :aria-disabled="isDisabled ? 'true' : undefined"
    :tabindex="resolvedTabIndex"
    :style="[toStyle(props.xstyle), attrs.style]"
    :class="[rootClasses, interactionOverlayStyles.backgroundColor, props.className]"
    @click="handleClick"
    @keydown="handleKeyDown"
    @keyup="handleKeyUp"
    @blur="handleBlur">
    <slot name="icon"><RenderNode :node="icon" /></slot>
    <template v-if="!isIconOnly">
      <slot>
        <RenderNode v-if="isRenderableValue(children)" :node="children" />
        <template v-else>{{ label }}</template>
      </slot>
    </template>
  </component>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TopNav/TopNavItem.tsx（370 行）

/**
 * @file TopNavItem.vue
 * @input href / target / rel / download / referrerPolicy / as / label /
 *   isSelected / isDisabled / isIconOnly / icon / children / size / onClick
 * @output TopNav startContent 里的导航条目：`<a>` / 自定义链接 / action 按钮语义，
 *   选中 aria-current、禁用可聚焦 aria-disabled、icon-only、抽屉模式行外观
 * @position TopNav 家族导航条目。
 *
 * DOM（默认模式，逐字符对齐官方 SSR）：
 * ```
 * <a class="astryx-top-nav-item astryx-top-nav-item__base" aria-current="page"
 *    href="/" data-selected="selected">Home</a>
 * ```
 * 抽屉模式：`<a class="astryx-top-nav-item" data-mode="drawer" data-selected>…</a>`
 * 使用 NavItem 共享行外观（见 topNavShared.css）。
 *
 * 已登记偏差（docs/parity/TopNavItem.md）：
 * - 禁用时仅转发 focus/blur 监听，触摸按压使用共享控制器与覆盖层。
 * - 抽屉模式的 `useCloseMobileDrawerOnActivate` 已按官方规则实现。
 */
defineOptions({name: 'TopNavItem', inheritAttrs: false});

import {computed, mergeProps, ref, useAttrs, type Component} from 'vue';
import {usePressFeedback} from '../../composables/usePressFeedback';
import {interactionOverlayStyles, themeProps, toStyle} from '../../utils';
import {useCloseMobileDrawerOnActivate} from '../AppShell/useCloseMobileDrawerOnActivate';
import {resolveAnchor} from '../Layer';
import {useLinkComponent} from '../Link';
import RenderNode, {isRenderableValue} from './renderNode';
import {useTopNavRenderMode} from './topNavContexts';
import type {TopNavItemProps} from './TopNavItem.types';

const props = withDefaults(defineProps<TopNavItemProps>(), {
  download: undefined,
  isSelected: false,
  isDisabled: false,
  isIconOnly: false,
  size: 'md',
});

const attrs = useAttrs();
const pressable = usePressFeedback();
function forwardedAttrs() {
  if (!props.isDisabled) return attrs;
  return Object.fromEntries(Object.entries(attrs).filter(([key]) =>
    !/^on[A-Z]/.test(key) || /^on(Focus|Blur)/.test(key),
  ));
}

const renderMode = useTopNavRenderMode();
const LinkComponent = useLinkComponent(props.as);
const rootEl = ref<HTMLElement | null>(null);
function setRootEl(target: unknown): void {
  rootEl.value = resolveAnchor(target);
}

const isAction = computed(() => props.href == null && props.onClick != null);
const isDrawer = computed(() => renderMode.value === 'drawer');

// 禁用链接渲染为无 href 的 <a>（保留 link 语义与 Tab 停靠点），跳过路由 Link 组件；
// 禁用 action 保持可聚焦、不可操作。
const Root = computed<string | Component>(() =>
  props.isDisabled && !isAction.value ? 'a' : (LinkComponent.value as string | Component),
);

const theme = computed(() =>
  isDrawer.value
    ? themeProps('top-nav-item', {
        mode: 'drawer',
        selected: props.isSelected ? 'selected' : null,
      })
    : themeProps('top-nav-item', {
        selected: props.isSelected ? 'selected' : null,
      }),
);

const resolvedRole = computed<string | undefined>(() => {
  if (isAction.value) return props.role ?? 'button';
  if (props.isDisabled) return 'link';
  return props.role;
});

const resolvedTabIndex = computed<number | undefined>(() => {
  if (isAction.value) return props.tabIndex ?? 0;
  if (props.isDisabled) return 0;
  return props.tabIndex;
});

const rootClasses = computed(() => {
  if (isDrawer.value) {
    return [
      'astryx-top-nav__nav-item',
      `astryx-top-nav__nav-item-${props.size}`,
      props.isSelected && 'astryx-top-nav__nav-item-selected',
      props.isDisabled && 'astryx-top-nav__nav-item-disabled',
      'astryx-top-nav__focus-visible',
    ]
      .filter(Boolean)
      .join(' ');
  }
  return [
    'astryx-top-nav-item__base',
    props.isSelected && 'astryx-top-nav-item__selected',
    props.isDisabled && 'astryx-top-nav-item__disabled',
    props.isIconOnly && 'astryx-top-nav-item__icon-only',
    'astryx-top-nav__focus-visible',
  ]
    .filter(Boolean)
    .join(' ');
});

// ===== action 键盘激活：Enter 立即、Space 在 keyup（像原生 button） =====
const spacePressed = ref<HTMLElement | null>(null);

const closeDrawerAfterActivation = useCloseMobileDrawerOnActivate(isDrawer);

function handleClick(event: MouseEvent): void {
  if (props.isDisabled) {
    event.preventDefault();
    return;
  }
  props.onClick?.(event);
  closeDrawerAfterActivation(event);
}

function handleKeyDown(event: KeyboardEvent): void {
  if (!isAction.value || event.target !== event.currentTarget) return;
  if (props.isDisabled && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    return;
  }
  if (event.key === 'Enter') {
    if (event.defaultPrevented) return;
    event.preventDefault();
    (event.currentTarget as HTMLElement).click();
  } else if (event.key === ' ') {
    if (event.defaultPrevented) return;
    event.preventDefault();
    spacePressed.value = event.currentTarget as HTMLElement;
  }
}

function handleKeyUp(event: KeyboardEvent): void {
  if (!isAction.value) return;
  const activate =
    event.key === ' ' && spacePressed.value === event.currentTarget;
  if (event.key === ' ') spacePressed.value = null;
  if (
    activate &&
    !props.isDisabled &&
    !event.defaultPrevented &&
    event.target === event.currentTarget
  ) {
    event.preventDefault();
    (event.currentTarget as HTMLElement).click();
  }
}

function handleBlur(): void {
  spacePressed.value = null;
}

defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* src/TopNav/TopNavItem.tsx :: base */
  .astryx-top-nav-item__base {
    display: inline-flex;
    align-items: center;
    gap: var(--spacing-2);
    padding-block: var(--spacing-1-5);
    padding-inline: var(--spacing-3);
    border-radius: var(--radius-element);
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
    text-decoration: none;
    cursor: pointer;
    transition-property: background-color, color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }
  .astryx-top-nav-item__base:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* src/TopNav/TopNavItem.tsx :: selected */
  .astryx-top-nav-item__base.astryx-top-nav-item__selected {
    color: var(--color-text-primary);
    font-weight: var(--font-weight-semibold);
    background-color: var(--color-neutral);
  }
  @media (hover: hover) {
    .astryx-top-nav-item__base.astryx-top-nav-item__selected:hover:where(:not(:disabled, [aria-disabled='true'])) {
      background-color: var(--color-neutral);
    }
  }
  .astryx-top-nav-item__base.astryx-top-nav-item__selected:active {
    background-color: var(--color-neutral);
  }
  .astryx-top-nav-item__base.astryx-top-nav-item__selected[data-astryx-press='on'],
  .astryx-top-nav-item__base.astryx-top-nav-item__selected[data-astryx-press='fading'] {
    background-color: var(--color-neutral);
    background-image: none;
  }

  /* src/TopNav/TopNavItem.tsx :: iconOnly */
  .astryx-top-nav-item__base.astryx-top-nav-item__icon-only {
    padding-inline: var(--spacing-2);
  }

  /* interactionOverlayStyles.backgroundColor（TopNavItem 合成的共享覆盖层） */
  @media (hover: hover) {
    .astryx-top-nav-item__base:hover:where(:not(:disabled, [aria-disabled='true'])):not(.astryx-top-nav-item__selected) {
      background-color: var(--color-overlay-hover);
    }
  }
  .astryx-top-nav-item__base:active:not(.astryx-top-nav-item__selected) {
    background-color: var(--color-overlay-pressed);
  }

  /* 官方 navItemStyles.disabled（默认横向模式也合成它，且在 selected 之后：
     stylex.props(styles.base, ..., isSelected && styles.selected,
     isDisabled && navItemStyles.disabled)）。放在样式块末尾，保证禁用项
     压过 selected 的 color，并停止接收指针事件。 */
  .astryx-top-nav-item__base.astryx-top-nav-item__disabled {
    color: var(--color-text-disabled);
    pointer-events: none;
  }
}
</style>

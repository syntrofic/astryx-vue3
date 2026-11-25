<template>
  <!-- 抽屉模式：与 SideNavItem / TopNavMenu 抽屉行外观一致 -->
  <component
    :is="drawerElement"
    v-if="isDrawer"
    v-bind="{...theme, ...pressable}"
    :ref="setRootEl"
    :href="href"
    :type="drawerElement === 'button' ? 'button' : undefined"
    :tabindex="tabIndex"
    :style="toStyle(props.xstyle)"
    :class="[drawerClasses, props.className]"
    @click="handleDrawerClick">
    <div v-if="$slots.icon || isRenderableValue(icon)" :class="drawerIconClass">
      <slot name="icon"><RenderNode :node="icon" /></slot>
    </div>
    <div :class="drawerContentClass">
      {{ title }}
      <span v-if="description" :class="drawerDescriptionClass">{{ description }}</span>
    </div>
  </component>

  <!-- 默认（桌面）模式：大图标 + 标题 + 描述 -->
  <component
    :is="desktopElement"
    v-else
    v-bind="{...theme, ...pressable}"
    :ref="setRootEl"
    :type="desktopElement === 'button' ? 'button' : undefined"
    :href="href"
    :tabindex="tabIndex"
    :style="toStyle(props.xstyle)"
    :class="[desktopClasses, props.className]"
    @click="handleDesktopClick">
    <div v-if="$slots.icon || isRenderableValue(icon)" :class="desktopIconClass">
      <slot name="icon"><RenderNode :node="icon" /></slot>
    </div>
    <div :class="desktopContentClass">
      <span :class="desktopTitleClass">{{ title }}</span>
      <span v-if="description" :class="desktopDescriptionClass">{{ description }}</span>
    </div>
  </component>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TopNav/TopNavMegaMenuItem.tsx（313 行）

/**
 * @file TopNavMegaMenuItem.vue
 * @input title / description / icon / href / onClick / hasCloseOnSelect / as / tabIndex
 * @output mega menu 里的一行：桌面（弹出面板内）/ 抽屉（移动抽屉内）
 * @position TopNav 家族 mega menu 条目。
 *
 * DOM（桌面默认模式）：
 * ```
 * <a class="astryx-top-nav-mega-menu-item astryx-top-nav-mega-menu-item__desktop" href="/x">
 *   <div class="desktop-icon">…</div>
 *   <div class="desktop-content"><span>Title</span><span>Description</span></div>
 * </a>
 * ```
 *
 * 桌面选中读取共享输入流。抽屉链接沿用 AppShell 的导航关闭规则。
 */
defineOptions({name: 'TopNavMegaMenuItem', inheritAttrs: true});

import {computed, ref} from 'vue';
import {usePressFeedback} from '../../composables/usePressFeedback';
import {interactionOverlayStyles, themeProps, toStyle} from '../../utils';
import {resolveAnchor} from '../Layer';
import {useLinkComponent} from '../Link';
import RenderNode, {isRenderableValue} from './renderNode';
import {useCloseMobileDrawerOnActivate} from '../AppShell/useCloseMobileDrawerOnActivate';
import {
  pickCloses,
  useTopNavMegaMenuClose,
  useTopNavRenderMode,
} from './topNavContexts';
import type {TopNavMegaMenuItemProps} from './TopNavMegaMenuItem.types';

const props = withDefaults(defineProps<TopNavMegaMenuItemProps>(), {
  hasCloseOnSelect: true,
});

const renderMode = useTopNavRenderMode();
const closePanel = useTopNavMegaMenuClose();
const LinkComponent = useLinkComponent(computed(() => props.as));
const pressable = usePressFeedback();
const rootEl = ref<HTMLElement | null>(null);

const isDrawer = computed(() => renderMode.value === 'drawer');
const closeDrawer = useCloseMobileDrawerOnActivate(isDrawer);
const theme = computed(() =>
  isDrawer.value
    ? themeProps('top-nav-mega-menu-item', {mode: 'drawer'})
    : themeProps('top-nav-mega-menu-item'),
);

const drawerElement = computed(() =>
  props.href ? LinkComponent.value : 'button',
);
const desktopElement = computed(() => {
  if (props.href) return LinkComponent.value;
  if (props.onClick != null) return 'button';
  return 'div';
});

const focusClass = 'astryx-top-nav__focus-visible';
const desktopClasses = computed(() =>
  ['astryx-top-nav-mega-menu-item__desktop', focusClass, interactionOverlayStyles.backgroundColor].join(' '),
);
const desktopIconClass = 'astryx-top-nav-mega-menu-item__desktop-icon';
const desktopContentClass = 'astryx-top-nav-mega-menu-item__desktop-content';
const desktopTitleClass = 'astryx-top-nav-mega-menu-item__desktop-title';
const desktopDescriptionClass = 'astryx-top-nav-mega-menu-item__desktop-description';
const drawerClasses = computed(() =>
  ['astryx-top-nav__nav-item', 'astryx-top-nav-mega-menu-item__drawer-item', focusClass, interactionOverlayStyles.backgroundColor].join(' '),
);
const drawerIconClass = 'astryx-top-nav-mega-menu-item__drawer-item-icon';
const drawerContentClass = 'astryx-top-nav-mega-menu-item__drawer-item-content';
const drawerDescriptionClass = 'astryx-top-nav-mega-menu-item__drawer-item-description';

function setRootEl(target: unknown): void {
  rootEl.value = resolveAnchor(target);
}

function handleDrawerClick(event?: MouseEvent): void {
  props.onClick?.();
  closeDrawer(event);
}

function handleDesktopClick(event?: MouseEvent): void {
  props.onClick?.();
  if (
    props.hasCloseOnSelect &&
    (props.href != null || props.onClick != null) &&
    pickCloses((event?.currentTarget as Element | null | undefined) ?? null)
  ) {
    closePanel.value?.();
  }
}

defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* src/TopNav/TopNavMegaMenuItem.tsx :: desktop */
  .astryx-top-nav-mega-menu-item__desktop {
    display: flex;
    align-items: flex-start;
    gap: var(--spacing-3);
    padding-block: var(--spacing-3);
    padding-inline: var(--spacing-3);
    border-radius: var(--radius-element);
    text-decoration: none;
    cursor: pointer;
    transition-property: background-color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    border-width: 0;
    border-style: none;
    color: inherit;
    font-family: inherit;
    text-align: start;
    box-sizing: border-box;
    width: 100%;
    background-color: transparent;
  }
  .astryx-top-nav-mega-menu-item__desktop:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  @media (hover: hover) {
    .astryx-top-nav-mega-menu-item__desktop:hover:where(:not(:disabled, [aria-disabled='true'])) {
      background-color: var(--color-overlay-hover);
    }
  }

  /* src/TopNav/TopNavMegaMenuItem.tsx :: desktopIcon */
  .astryx-top-nav-mega-menu-item__desktop-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    border-radius: var(--radius-element);
    background-color: var(--color-neutral);
    flex-shrink: 0;
    color: var(--color-icon-secondary);
  }

  /* src/TopNav/TopNavMegaMenuItem.tsx :: desktopContent */
  .astryx-top-nav-mega-menu-item__desktop-content {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-1);
    min-width: 0;
  }

  /* src/TopNav/TopNavMegaMenuItem.tsx :: desktopTitle */
  .astryx-top-nav-mega-menu-item__desktop-title {
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
  }

  /* src/TopNav/TopNavMegaMenuItem.tsx :: desktopDescription */
  .astryx-top-nav-mega-menu-item__desktop-description {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-weight: var(--font-weight-normal);
    color: var(--color-text-secondary);
  }

  /* src/TopNav/TopNavMegaMenuItem.tsx :: drawerItem */
  .astryx-top-nav-mega-menu-item__drawer-item {
    padding-inline-start: var(--spacing-6);
    align-items: flex-start;
    text-decoration: none;
  }

  /* src/TopNav/TopNavMegaMenuItem.tsx :: drawerItemIcon */
  .astryx-top-nav-mega-menu-item__drawer-item-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: var(--radius-element);
    background-color: var(--color-neutral);
    flex-shrink: 0;
    color: var(--color-icon-secondary);
    margin-block-start: var(--spacing-0-5);
  }

  /* src/TopNav/TopNavMegaMenuItem.tsx :: drawerItemContent */
  .astryx-top-nav-mega-menu-item__drawer-item-content {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0-5);
    min-width: 0;
  }

  /* src/TopNav/TopNavMegaMenuItem.tsx :: drawerItemDescription */
  .astryx-top-nav-mega-menu-item__drawer-item-description {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    font-weight: var(--font-weight-normal);
  }
}
</style>

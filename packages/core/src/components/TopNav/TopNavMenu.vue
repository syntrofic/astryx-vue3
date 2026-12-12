<template>
  <!-- 移动顶栏模式：菜单整个隐藏（官方返回 null） -->
  <template v-if="renderMode === 'mobile-bar'" />

  <!-- 抽屉模式：可折叠 section -->
  <div v-else-if="renderMode === 'drawer'" :class="drawerSectionClass">
    <button
      :ref="setTriggerRef"
      v-bind="mergeProps(attrs, pressable)"
      type="button"
      :style="[toStyle(props.xstyle), attrs.style]"
      :class="[drawerTriggerClasses, props.className]"
      :aria-expanded="drawerExpanded ? 'true' : 'false'"
      :aria-controls="`${menuId}-items`"
      @click="handleDrawerTriggerClick"
      @mouseenter="noopEnter"
      @mouseleave="noopLeave">
      {{ label }}
      <Icon
        icon="chevronDown"
        size="sm"
        color="inherit"
        :class="[drawerChevronClass, drawerExpanded && drawerChevronExpandedClass, iconEmClass]" />
    </button>
    <div
      :id="`${menuId}-items`"
      :aria-hidden="!drawerExpanded"
      :inert="!drawerExpanded ? true : undefined"
      :class="[drawerItemsClass, drawerExpanded && drawerItemsExpandedClass]">
      <div :class="drawerItemsInnerClass">
        <component
          :is="drawerItemElement(item)"
          v-for="item in items"
          :key="item.title"
          :type="drawerItemElement(item) === 'button' ? 'button' : undefined"
          :href="item.href"
          :class="drawerItemClasses"
          v-bind="pressable"
          @click="handleDrawerItemClick(item, $event)">
          <span v-if="isRenderableValue(item.icon)" :class="drawerItemIconClass">
            <RenderNode :node="item.icon" />
          </span>
          <span :class="drawerItemTextClass">
            {{ item.title }}
            <span v-if="item.description" :class="drawerItemDescriptionClass">{{ item.description }}</span>
          </span>
        </component>
      </div>
    </div>
  </div>

  <!-- 默认（桌面）：hover/click 打开 overflow popover -->
  <template v-else>
    <button
      :ref="setTriggerRef"
      v-bind="triggerAttrs"
      type="button"
      :style="[toStyle(props.xstyle), attrs.style]"
      :class="[triggerClasses, props.className]"
      :aria-haspopup="'true'"
      :aria-expanded="panel.isOpen.value ? 'true' : 'false'"
      :aria-controls="panel.layerId"
      :popovertarget="panel.layerId"
      @click="handleTriggerClick"
      @keydown="panel.handleTriggerKeyDown"
      @mouseenter="panel.handleTriggerEnter"
      @mouseleave="panel.handleTriggerLeave">
      {{ label }}
      <Icon
        icon="chevronDown"
        size="sm"
        color="inherit"
        :class="[chevronClass, panel.isOpen.value && chevronOpenClass, iconEmClass]" />
    </button>
    <Layer
      :id="panel.layerId"
      :open="panel.isOpen.value"
      mode="context"
      :anchor="panel.anchorEl.value"
      placement="below"
      :alignment="alignment"
      :offset="4"
      :light-dismiss="true"
      :dismiss-on-escape="true"
      :dismiss-on-outside-press="true"
      :trap-focus="false"
      :autofocus="false"
      :scroll-lock="false"
      :has-entrance-animation="false"
      @dismiss="panel.handleLayerDismiss"
      @update:open="panel.handleLayerOpenChange">
      <PopoverSurfaceBox :open="panel.isOpen.value" role="none" :has-close-button="true" @close="panel.close()">
      <div
        :ref="setPanelEl"
        role="menu"
        :aria-label="label"
        :class="menuContainerClass"
        tabindex="-1"
        @mouseenter="panel.handlePanelEnter"
        @mouseleave="panel.handlePanelLeave"
        v-bind="panel.menuPressProps"
        :style="panel.menuTouchStyle.value"
        @focusin="panel.handleMenuFocus?.($event)"
        @keydown="panel.handlePanelKeyDown">
        <component
          :is="item.href ? 'a' : 'div'"
          v-for="item in items"
          :key="item.title"
          role="menuitem"
          tabindex="-1"
          :href="safeHref(item.href)"
          :draggable="item.href != null ? false : undefined"
          :class="menuItemClass"
          @click="handleItemClick(item, $event)">
          <div :class="menuItemIconClass"><RenderNode :node="item.icon" /></div>
          <div :class="menuItemContentClass">
            <span :class="menuItemTitleClass">{{ item.title }}</span>
            <span v-if="item.description" :class="menuItemDescriptionClass">{{ item.description }}</span>
          </div>
        </component>
      </div>
      </PopoverSurfaceBox>
    </Layer>
  </template>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TopNav/TopNavMenu.tsx（699 行）

/**
 * @file TopNavMenu.vue
 * @input label / items / delay / hideDelay / onClick
 * @output TopNav startContent 里的导航条目 + hover 触发的 overflow 菜单：
 *   桌面（按钮 + 复用 `Layer` 的 role=menu popover）/ 移动顶栏（隐藏）/
 *   抽屉（可折叠 section）
 * @position TopNav 家族菜单组件。
 *
 * DOM（默认模式，关闭态）：`<button class="astryx-top-nav-menu astryx-top-nav-menu__trigger"
 * aria-haspopup="true" aria-expanded="false" aria-controls="…">Label<Icon/></button>`
 * + Layer 的惰性 `<template>` 哨兵（与官方 popover 关闭态一致）。
 *
 * 已登记偏差（docs/parity/TopNavMenu.md）：
 * - 面板入场动画已接共享 motion 层（P1-M3，`topNavPanelMotion.ts`：共享
 *   animator + motion role `springs.menuOpen`，Reduce Motion 走
 *   `themeReducesMotion`）；开合编排与最终状态不变；
 * - `inert` 属性在 Vue 模板用同名 attr 绑定，SSR 兼容；
 * - 菜单关闭后不常驻（官方 keepsMountAfterShow），关闭即卸载。
 */
defineOptions({name: 'TopNavMenu', inheritAttrs: false});

import {computed, mergeProps, ref, useAttrs, useId, type ComponentPublicInstance} from 'vue';
import {devPropError} from '../../composables/devWarning';
import {themeProps, toStyle} from '../../utils';
import {isSafeUrl} from '../../utils/safeUrl';
import {Icon} from '../Icon';
import {Layer} from '../Layer';
import PopoverSurfaceBox from '../Popover/PopoverSurfaceBox.vue';
import {useLinkComponent} from '../Link';
import RenderNode, {isRenderableValue} from './renderNode';
import {pickCloses, useTopNavSlot, useTopNavRenderMode} from './topNavContexts';
import {reactHookId, reactId} from './reactId';
import {useTopNavPanel} from './useTopNavPanel';
import {usePressFeedback} from '../../composables/usePressFeedback';
import {useCloseMobileDrawerOnActivate} from '../AppShell/useCloseMobileDrawerOnActivate';
import type {TopNavMenuItemData, TopNavMenuProps} from './TopNavMenu.types';

const props = withDefaults(defineProps<TopNavMenuProps>(), {
  delay: 150,
  hideDelay: 200,
});

if (import.meta.env.DEV && !Array.isArray(props.items)) {
  throw devPropError('TopNavMenu', 'items',
    "must be an array of menu items, for example items={[{title: 'Docs', href: '/docs'}]}. TopNavMenu does not read children.");
}

const pressable = usePressFeedback();
const attrs = useAttrs();
const renderMode = useTopNavRenderMode();
const slot = useTopNavSlot();
const closeDrawer = useCloseMobileDrawerOnActivate(() => renderMode.value === 'drawer');
const LinkComponent = useLinkComponent();
const rawMenuId = useId();
const menuId = reactId(rawMenuId);
const panel = useTopNavPanel({
  layerId: reactHookId(rawMenuId, 1),
  showDelay: () => props.delay,
  hideDelay: () => props.hideDelay,
  hasNativeInvoker: () => true,
  isEnabled: () => renderMode.value === 'default',
  usePress: true,
  menuContent: () => props.items,
});

const theme = computed(() => themeProps('top-nav-menu'));
const triggerAttrs = computed(() => mergeProps(theme.value, attrs));
const alignment = computed(() => slot.value);
const drawerExpanded = ref(false);

// ===== 类名 =====
const focusClass = 'astryx-top-nav__focus-visible';
const iconEmClass = 'astryx-top-nav__icon-em';
const triggerClass = 'astryx-top-nav-menu__trigger';
const triggerOpenClass = 'astryx-top-nav-menu__trigger-open';
const chevronClass = 'astryx-top-nav-menu__chevron';
const chevronOpenClass = 'astryx-top-nav-menu__chevron-open';
const menuContainerClass = 'astryx-top-nav-menu__menu-container';
const menuItemClass = 'astryx-top-nav-menu__menu-item';
const menuItemIconClass = 'astryx-top-nav-menu__menu-item-icon';
const menuItemContentClass = 'astryx-top-nav-menu__menu-item-content';
const menuItemTitleClass = 'astryx-top-nav-menu__menu-item-title';
const menuItemDescriptionClass = 'astryx-top-nav-menu__menu-item-description';
const drawerSectionClass = 'astryx-top-nav-menu__section';
const drawerHeaderClass = 'astryx-top-nav-menu__header';
const drawerChevronClass = 'astryx-top-nav-menu__drawer-chevron';
const drawerChevronExpandedClass = 'astryx-top-nav-menu__drawer-chevron-expanded';
const drawerItemsClass = 'astryx-top-nav-menu__items';
const drawerItemsExpandedClass = 'astryx-top-nav-menu__items-expanded';
const drawerItemsInnerClass = 'astryx-top-nav-menu__items-inner';
const drawerItemClass = 'astryx-top-nav-menu__item';
const drawerItemIconClass = 'astryx-top-nav-menu__item-icon';
const drawerItemTextClass = 'astryx-top-nav-menu__item-text';
const drawerItemDescriptionClass = 'astryx-top-nav-menu__item-description';

const triggerClasses = computed(() =>
  [triggerClass, focusClass, panel.isOpen.value && triggerOpenClass]
    .filter(Boolean)
    .join(' '),
);
const drawerTriggerClasses = computed(() =>
  ['astryx-top-nav__nav-item', drawerHeaderClass, focusClass].join(' '),
);
const drawerItemClasses = computed(() =>
  ['astryx-top-nav__nav-item', drawerItemClass, focusClass].join(' '),
);

type TemplateRefValue = Element | ComponentPublicInstance | null;

function setTriggerRef(el: TemplateRefValue): void {
  const element = el instanceof HTMLElement ? el : null;
  panel.setTriggerEl(element);
  panel.setAnchorEl(element);
}
function setPanelEl(el: TemplateRefValue): void {
  panel.setPanelEl(el instanceof HTMLElement ? el : null);
}

const noopEnter = (): void => {};
const noopLeave = (): void => {};

// ===== 默认模式交互 =====
function handleTriggerClick(event: MouseEvent): void {
  props.onClick?.(event);
  panel.handleTriggerClick(event);
}

function safeHref(href?: string): string | undefined {
  return href != null && isSafeUrl(href) ? href : undefined;
}

function handleItemClick(item: TopNavMenuItemData, event?: MouseEvent): void {
  item.onClick?.();
  if (item.hasCloseOnSelect !== false && pickCloses((event?.currentTarget as Element | null | undefined) ?? null)) {
    panel.close();
  }
}

// ===== 抽屉模式 =====
function toggleDrawer(): void {
  drawerExpanded.value = !drawerExpanded.value;
}
function handleDrawerTriggerClick(event: MouseEvent): void {
  props.onClick?.(event);
  if (!event.defaultPrevented) toggleDrawer();
}
function drawerItemElement(item: TopNavMenuItemData) {
  return item.href == null && item.onClick != null ? 'button' : LinkComponent.value;
}
function handleDrawerItemClick(item: TopNavMenuItemData, event?: MouseEvent): void {
  item.onClick?.();
  closeDrawer(event);
}

defineExpose({el: panel.anchorEl, close: () => panel.close(), isOpen: panel.isOpen});
</script>

<style>
@layer astryx-base {
  /* src/TopNav/TopNavMenu.tsx :: trigger */
  .astryx-top-nav-menu__trigger {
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
    background-color: transparent;
    border-width: 0;
    border-style: none;
    font-family: inherit;
  }
  .astryx-top-nav-menu__trigger:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  @media (hover: hover) {
    .astryx-top-nav-menu__trigger:hover:where(:not(:disabled, [aria-disabled='true'])) {
      background-color: var(--color-overlay-hover);
    }
  }

  /* src/TopNav/TopNavMenu.tsx :: triggerOpen */
  .astryx-top-nav-menu__trigger.astryx-top-nav-menu__trigger-open {
    color: var(--color-text-primary);
    background-color: var(--color-overlay-hover);
  }

  /* src/TopNav/TopNavMenu.tsx :: chevron */
  .astryx-top-nav-menu__chevron {
    display: inline-flex;
    align-items: center;
    transition-property: transform;
    transition-duration: calc(var(--duration-fast) * (1 - var(--_astryx-reduced-motion, 0)));
    transition-timing-function: var(--ease-standard);
  }
  .astryx-top-nav-menu__chevron.astryx-icon,
  .astryx-top-nav-menu__chevron.astryx-icon__wrapper {
    width: 1em;
    height: 1em;
    font-size: inherit;
  }

  /* src/TopNav/TopNavMenu.tsx :: chevronOpen */
  .astryx-top-nav-menu__chevron.astryx-top-nav-menu__chevron-open {
    transform: rotate(180deg);
  }

  /* src/TopNav/TopNavMenu.tsx :: menuContainer */
  .astryx-top-nav-menu__menu-container {
    user-select: none;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-1);
    min-width: 280px;
    padding: var(--spacing-1);
  }

  /* src/TopNav/TopNavMenu.tsx :: menuItem */
  .astryx-top-nav-menu__menu-item {
    display: flex;
    align-items: center;
    gap: var(--spacing-3);
    padding-block: var(--spacing-3);
    padding-inline: var(--spacing-3);
    border-radius: var(--radius-element);
    text-decoration: none;
    cursor: pointer;
    transition-property: background-color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    background-color: transparent;
    border-width: 0;
    border-style: none;
  }
  .astryx-top-nav-menu__menu-item:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  @media (hover: hover) {
    .astryx-top-nav-menu__menu-item:hover:where(:not(:disabled, [aria-disabled='true'])) {
      background-color: var(--color-overlay-hover);
    }
  }

  /* src/TopNav/TopNavMenu.tsx :: menuItemIcon */
  .astryx-top-nav-menu__menu-item-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    border-radius: var(--radius-element);
    background-color: var(--color-neutral);
    flex-shrink: 0;
  }

  /* src/TopNav/TopNavMenu.tsx :: menuItemContent */
  .astryx-top-nav-menu__menu-item-content {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-1);
    min-width: 0;
  }

  /* src/TopNav/TopNavMenu.tsx :: menuItemTitle */
  .astryx-top-nav-menu__menu-item-title {
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
  }

  /* src/TopNav/TopNavMenu.tsx :: menuItemDescription */
  .astryx-top-nav-menu__menu-item-description {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-weight: var(--font-weight-normal);
    color: var(--color-text-secondary);
  }

  /* src/TopNav/TopNavMenu.tsx :: drawerStyles.section */
  .astryx-top-nav-menu__section {
    display: flex;
    flex-direction: column;
  }

  /* src/TopNav/TopNavMenu.tsx :: drawerStyles.header */
  .astryx-top-nav-menu__header {
    justify-content: space-between;
    border-width: 0;
    border-style: none;
    background-color: transparent;
  }

  /* src/TopNav/TopNavMenu.tsx :: drawerStyles.chevron */
  .astryx-top-nav-menu__drawer-chevron {
    display: inline-flex;
    transition-property: transform;
    transition-duration: calc(var(--duration-fast) * (1 - var(--_astryx-reduced-motion, 0)));
    transition-timing-function: var(--ease-standard);
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-top-nav-menu__chevron,
    .astryx-top-nav-menu__drawer-chevron {
      transition-duration: 0s;
    }
  }
  .astryx-top-nav-menu__drawer-chevron.astryx-icon,
  .astryx-top-nav-menu__drawer-chevron.astryx-icon__wrapper {
    width: 1em;
    height: 1em;
    font-size: inherit;
  }

  /* src/TopNav/TopNavMenu.tsx :: drawerStyles.chevronExpanded */
  .astryx-top-nav-menu__drawer-chevron.astryx-top-nav-menu__drawer-chevron-expanded {
    transform: rotate(180deg);
  }

  /* src/TopNav/TopNavMenu.tsx :: drawerStyles.items */
  .astryx-top-nav-menu__items {
    display: grid;
    grid-template-rows: 0fr;
    overflow: hidden;
    transition-property: grid-template-rows, overflow;
    transition-behavior: allow-discrete;
    transition-duration: var(--duration-medium), 0s;
    transition-timing-function: var(--ease-standard);
  }

  /* src/TopNav/TopNavMenu.tsx :: drawerStyles.itemsExpanded */
  .astryx-top-nav-menu__items.astryx-top-nav-menu__items-expanded {
    grid-template-rows: 1fr;
    overflow: visible;
    transition-delay: 0s, var(--duration-medium);
  }

  /* src/TopNav/TopNavMenu.tsx :: drawerStyles.itemsInner */
  .astryx-top-nav-menu__items-inner {
    min-height: 0;
  }

  /* src/TopNav/TopNavMenu.tsx :: drawerStyles.item */
  .astryx-top-nav-menu__item {
    padding-inline-start: var(--spacing-6);
    text-decoration: none;
  }

  /* src/TopNav/TopNavMenu.tsx :: drawerStyles.itemIcon */
  .astryx-top-nav-menu__item-icon {
    flex-shrink: 0;
    width: 20px;
    height: 20px;
  }

  /* src/TopNav/TopNavMenu.tsx :: drawerStyles.itemText */
  .astryx-top-nav-menu__item-text {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0-5);
  }

  /* src/TopNav/TopNavMenu.tsx :: drawerStyles.itemDescription */
  .astryx-top-nav-menu__item-description {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    font-weight: var(--font-weight-normal);
  }
}
</style>

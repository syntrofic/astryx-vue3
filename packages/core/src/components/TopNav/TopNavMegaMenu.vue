<template>
  <!-- 移动顶栏模式：mega menu 隐藏（官方返回 null） -->
  <template v-if="renderMode === 'mobile-bar'">
    <slot name="mobile-bar-empty" />
  </template>

  <!-- 抽屉模式：内联可折叠 section -->
  <div v-else-if="renderMode === 'drawer'" :class="drawerSectionClass">
    <button
      :ref="panel.setTriggerEl"
      v-bind="mergeProps(drawerTriggerAttrs, pressable)"
      type="button"
      :style="[toStyle(props.xstyle), attrs.style]"
      :class="[drawerHeaderClasses, props.className]"
      :aria-expanded="drawerExpanded ? 'true' : 'false'"
      :aria-controls="drawerItemsId"
      @click="handleDrawerTriggerClick">
      {{ label }}
      <Icon
        icon="chevronDown"
        size="sm"
        color="inherit"
        :class="[drawerChevronClass, drawerExpanded && drawerChevronExpandedClass, iconEmClass]" />
    </button>
    <div
      :id="drawerItemsId"
      :aria-hidden="!drawerExpanded"
      :inert="!drawerExpanded ? true : undefined"
      :class="[drawerItemsClass, drawerExpanded && drawerItemsExpandedClass]">
      <div :class="drawerItemsInnerClass">
        <slot name="items"><RenderNode :node="props.items" /></slot>
        <div v-if="hasFeatured" :class="drawerFeaturedClass">
          <slot name="featured"><RenderNode :node="props.featured" /></slot>
        </div>
      </div>
    </div>
  </div>

  <!-- 默认（桌面）：hover/click 打开的全宽 mega 面板 -->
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
      :class="layerFrameClasses"
      @dismiss="panel.handleLayerDismiss"
      @update:open="panel.handleLayerOpenChange">
      <PopoverSurfaceBox
        :open="panel.isOpen.value"
        role="none"
        :has-surface="false"
        :has-close-button="true"
        @close="closePanel">
      <div
        :ref="setPanelEl"
        role="group"
        :aria-label="label"
        :class="panelContainerClass"
        @mouseenter="panel.handlePanelEnter"
        @mouseleave="panel.handlePanelLeave">
        <TopNavCloseProvider :close="closePanel">
          <div :class="panelContentClass">
            <Grid v-if="hasItems" :columns="2" :gap="2" :class="menuWrapperClass">
              <slot name="items"><RenderNode :node="props.items" /></slot>
            </Grid>
            <div v-if="hasFeatured" :class="featuredClass">
              <slot name="featured"><RenderNode :node="props.featured" /></slot>
            </div>
          </div>
        </TopNavCloseProvider>
      </div>
      </PopoverSurfaceBox>
    </Layer>
  </template>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TopNav/TopNavMegaMenu.tsx（650 行）

/**
 * @file TopNavMegaMenu.vue
 * @input label / items / featured / delay / hideDelay / onOpenChange
 * @output TopNav startContent 里的导航条目 + hover 触发的全宽 mega menu：
 *   桌面（trigger + `Layer` 定位的全宽面板 / role=group）/ 移动顶栏（隐藏）/
 *   抽屉（内联可折叠 section + featured 卡）
 * @position TopNav 家族 mega menu 组件。
 *
 * 已登记偏差（docs/parity/TopNavMegaMenu.md）：
 * - 面板动画（`panelAnimation`）已接共享 motion 层（P1-M3：`topNavPanelMotion.ts`
 *   的 `animatorFor` + motion role `springs.menuOpen`，Reduce Motion 走
 *   `themeReducesMotion`）；视口收敛声明见面板私有样式；
 * - Mega 面板定位：官方把 CSS anchor 指向最近的 `<nav>`（全宽面板），Vue 版
 *   `onMounted` 后锚定最近的 `nav`，行为等价；
 * - 关闭态只输出 Layer 惰性哨兵（与官方一致）。
 */
defineOptions({name: 'TopNavMegaMenu', inheritAttrs: true});

import {computed, mergeProps, onMounted, ref, useAttrs, useId, useSlots, type ComponentPublicInstance} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {Grid} from '../Grid';
import {Icon} from '../Icon';
import {Layer} from '../Layer';
import PopoverSurfaceBox from '../Popover/PopoverSurfaceBox.vue';
import RenderNode, {isRenderableValue} from './renderNode';
import TopNavCloseProvider from './TopNavCloseProvider.vue';
import {reactHookId} from './reactId';
import {useTopNavPanel} from './useTopNavPanel';
import {usePressFeedback} from '../../composables/usePressFeedback';
import {useTopNavRenderMode, useTopNavSlot} from './topNavContexts';
import type {TopNavMegaMenuProps} from './TopNavMegaMenu.types';

const props = withDefaults(defineProps<TopNavMegaMenuProps>(), {
  delay: 150,
  hideDelay: 250,
});

const emit = defineEmits<{(e: 'openChange', isOpen: boolean): void}>();
const pressable = usePressFeedback();
const attrs = useAttrs();
const slots = useSlots();
const renderMode = useTopNavRenderMode();
const slot = useTopNavSlot();
const megaMenuId = useId();
const panel = useTopNavPanel({
  layerId: reactHookId(megaMenuId, 0),
  showDelay: () => props.delay,
  hideDelay: () => props.hideDelay,
  itemSelector: 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
  hasNativeInvoker: () => true,
  isEnabled: () => renderMode.value === 'default',
  onOpenChange: value => emit('openChange', value),
});

const theme = computed(() => themeProps('top-nav-mega-menu'));
const drawerTheme = computed(() => themeProps('top-nav-mega-menu', {mode: 'drawer'}));
const triggerAttrs = computed(() => mergeProps(theme.value, attrs));
const drawerTriggerAttrs = computed(() => mergeProps(drawerTheme.value, attrs));
const alignment = computed(() => slot.value);
const drawerExpanded = ref(false);
const drawerItemsId = `mega-menu-${props.label.toLowerCase().replace(/\s+/g, '-')}-items`;

const hasItems = computed(() => isRenderableValue(props.items) || slots.items != null);
const hasFeatured = computed(() => isRenderableValue(props.featured) || slots.featured != null);

// ===== 类名 =====
const focusClass = 'astryx-top-nav__focus-visible';
const iconEmClass = 'astryx-top-nav__icon-em';
const triggerClass = 'astryx-top-nav-mega-menu__trigger';
const triggerOpenClass = 'astryx-top-nav-mega-menu__trigger-open';
const chevronClass = 'astryx-top-nav-mega-menu__chevron';
const chevronOpenClass = 'astryx-top-nav-mega-menu__chevron-open';
const panelContainerClass = 'astryx-top-nav-mega-menu__panel-container';
const panelContentClass = 'astryx-top-nav-mega-menu__panel-content';
const menuWrapperClass = 'astryx-top-nav-mega-menu__menu-wrapper';
const featuredClass = 'astryx-top-nav-mega-menu__featured';
const layerFrameClasses = 'astryx-top-nav-mega-menu__panel-animation astryx-top-nav-mega-menu__panel-viewport-fit';
const drawerSectionClass = 'astryx-top-nav-mega-menu__drawer-section';
const drawerHeaderClass = 'astryx-top-nav-mega-menu__drawer-header';
const drawerChevronClass = 'astryx-top-nav-mega-menu__drawer-chevron';
const drawerChevronExpandedClass = 'astryx-top-nav-mega-menu__drawer-chevron-expanded';
const drawerItemsClass = 'astryx-top-nav-mega-menu__drawer-items';
const drawerItemsExpandedClass = 'astryx-top-nav-mega-menu__drawer-items-expanded';
const drawerItemsInnerClass = 'astryx-top-nav-mega-menu__drawer-items-inner';
const drawerFeaturedClass = 'astryx-top-nav-mega-menu__drawer-featured';

const triggerClasses = computed(() =>
  [triggerClass, focusClass, panel.isOpen.value && triggerOpenClass]
    .filter(Boolean)
    .join(' '),
);
const drawerHeaderClasses = computed(() =>
  ['astryx-top-nav__nav-item', drawerHeaderClass, focusClass].join(' '),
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

// 面板锚定最近的 <nav>（官方 triggerRef(closest('nav'))），保持全宽面板。
onMounted(() => {
  const nav = panel.triggerEl.value?.closest('nav') ?? null;
  if (nav != null) panel.setAnchorEl(nav);
});

// ===== 默认模式交互 =====
function handleTriggerClick(event: MouseEvent): void {
  panel.handleTriggerClick(event);
}
function closePanel(): void {
  panel.close();
}

// ===== 抽屉模式 =====
function handleDrawerTriggerClick(): void {
  drawerExpanded.value = !drawerExpanded.value;
}

defineExpose({el: panel.triggerEl, close: closePanel, isOpen: panel.isOpen});
</script>

<style>
@layer astryx-base {
  /* src/TopNav/TopNavMegaMenu.tsx :: trigger */
  .astryx-top-nav-mega-menu__trigger {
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
  .astryx-top-nav-mega-menu__trigger:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  @media (hover: hover) {
    .astryx-top-nav-mega-menu__trigger:hover:where(:not(:disabled, [aria-disabled='true'])) {
      background-color: var(--color-overlay-hover);
    }
  }

  /* src/TopNav/TopNavMegaMenu.tsx :: triggerOpen */
  .astryx-top-nav-mega-menu__trigger.astryx-top-nav-mega-menu__trigger-open {
    color: var(--color-text-primary);
    background-color: var(--color-overlay-hover);
  }

  /* src/TopNav/TopNavMegaMenu.tsx :: chevron */
  .astryx-top-nav-mega-menu__chevron {
    display: inline-flex;
    align-items: center;
    width: 1em;
    height: 1em;
    font-size: inherit;
    transition-property: transform;
    transition-duration: calc(var(--duration-fast) * (1 - var(--_astryx-reduced-motion, 0)));
    transition-timing-function: var(--ease-standard);
  }
  .astryx-top-nav-mega-menu__chevron.astryx-icon,
  .astryx-top-nav-mega-menu__chevron.astryx-icon__wrapper {
    width: 1em;
    height: 1em;
    font-size: inherit;
  }

  /* src/TopNav/TopNavMegaMenu.tsx :: chevronOpen */
  .astryx-top-nav-mega-menu__chevron.astryx-top-nav-mega-menu__chevron-open {
    transform: rotate(180deg);
  }

  /* src/TopNav/TopNavMegaMenu.tsx :: panelAnimation
   * 声明保留用于 L3 对齐与关闭态终态；运行时入场播放已交给共享 motion 层
   * （topNavPanelMotion.ts：内联 animation-name/transition-property: none 关掉
   * CSS 播放，由 animator + springs.menuOpen 驱动，Reduce Motion 走
   * themeReducesMotion）。 */
  .astryx-top-nav-mega-menu__panel-animation {
    opacity: 0;
    transform: translateY(-4px);
    transition-property: opacity, transform, overlay, display;
    transition-duration: var(--duration-medium-min);
    transition-timing-function: var(--ease-standard);
    transition-behavior: allow-discrete;
  }
  .astryx-top-nav-mega-menu__panel-animation:popover-open {
    opacity: 1;
    transform: translateY(0);
  }
  @starting-style {
    .astryx-top-nav-mega-menu__panel-animation {
      opacity: 0;
      transform: translateY(-4px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-top-nav-mega-menu__panel-animation {
      transform: none;
      transition-property: opacity, overlay, display;
    }
    @media (pointer: coarse) {
      .astryx-top-nav-mega-menu__panel-animation {
        transition-duration: 200ms;
        transition-timing-function: cubic-bezier(0.42, 0, 0.58, 1);
      }
    }
    @media (not (pointer: coarse)) {
      .astryx-top-nav-mega-menu__panel-animation {
        transition-duration: 0s;
      }
    }
  }

  /* src/TopNav/TopNavMegaMenu.tsx :: panelViewportFit */
  .astryx-top-nav-mega-menu__panel-viewport-fit {
    display: none;
    flex-direction: column;
    max-height: -webkit-fill-available;
    max-height: stretch;
  }
  .astryx-top-nav-mega-menu__panel-viewport-fit:popover-open {
    display: flex;
  }

  /* src/TopNav/TopNavMegaMenu.tsx :: panelContainer */
  .astryx-top-nav-mega-menu__panel-container {
    background-color: var(--color-background-popover);
    border-top-width: var(--border-width);
    border-top-style: solid;
    border-top-color: var(--color-border);
    border-radius: var(--radius-container);
    box-shadow: var(--shadow-low);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  /* src/TopNav/TopNavMegaMenu.tsx :: panelContent */
  .astryx-top-nav-mega-menu__panel-content {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-6);
    padding-block: var(--spacing-3);
    padding-inline: var(--spacing-3);
    max-width: min(960px, calc(100dvw - var(--spacing-4)));
    box-sizing: border-box;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  /* src/TopNav/TopNavMegaMenu.tsx :: menuWrapper */
  .astryx-top-nav-mega-menu__menu-wrapper {
    flex-grow: 2;
    flex-shrink: 1;
    flex-basis: 300px;
    min-width: 0;
  }

  /* src/TopNav/TopNavMegaMenu.tsx :: featured */
  .astryx-top-nav-mega-menu__featured {
    flex-grow: 1;
    flex-shrink: 1;
    flex-basis: 200px;
    border-radius: var(--radius-container);
    background-color: var(--color-background-muted);
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  /* src/TopNav/TopNavMegaMenu.tsx :: drawerSection */
  .astryx-top-nav-mega-menu__drawer-section {
    display: flex;
    flex-direction: column;
  }

  /* src/TopNav/TopNavMegaMenu.tsx :: drawerHeader */
  .astryx-top-nav-mega-menu__drawer-header {
    justify-content: space-between;
    border-width: 0;
    border-style: none;
    background-color: transparent;
  }

  /* src/TopNav/TopNavMegaMenu.tsx :: drawerChevron */
  .astryx-top-nav-mega-menu__drawer-chevron {
    display: inline-flex;
    width: 1em;
    height: 1em;
    font-size: inherit;
    transition-property: transform;
    transition-duration: calc(var(--duration-fast) * (1 - var(--_astryx-reduced-motion, 0)));
    transition-timing-function: var(--ease-standard);
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-top-nav-mega-menu__chevron,
    .astryx-top-nav-mega-menu__drawer-chevron {
      transition-duration: 0s;
    }
  }
  .astryx-top-nav-mega-menu__drawer-chevron.astryx-icon,
  .astryx-top-nav-mega-menu__drawer-chevron.astryx-icon__wrapper {
    width: 1em;
    height: 1em;
    font-size: inherit;
  }

  /* src/TopNav/TopNavMegaMenu.tsx :: drawerChevronExpanded */
  .astryx-top-nav-mega-menu__drawer-chevron.astryx-top-nav-mega-menu__drawer-chevron-expanded {
    transform: rotate(180deg);
  }

  /* src/TopNav/TopNavMegaMenu.tsx :: drawerItems */
  .astryx-top-nav-mega-menu__drawer-items {
    display: grid;
    grid-template-rows: 0fr;
    overflow: hidden;
    transition-property: grid-template-rows, overflow;
    transition-behavior: allow-discrete;
    transition-duration: var(--duration-medium), 0s;
    transition-timing-function: var(--ease-standard);
  }

  /* src/TopNav/TopNavMegaMenu.tsx :: drawerItemsExpanded */
  .astryx-top-nav-mega-menu__drawer-items.astryx-top-nav-mega-menu__drawer-items-expanded {
    grid-template-rows: 1fr;
    overflow: visible;
    transition-delay: 0s, var(--duration-medium);
  }

  /* src/TopNav/TopNavMegaMenu.tsx :: drawerItemsInner */
  .astryx-top-nav-mega-menu__drawer-items-inner {
    min-height: 0;
  }

  /* src/TopNav/TopNavMegaMenu.tsx :: drawerFeatured */
  .astryx-top-nav-mega-menu__drawer-featured {
    margin-top: var(--spacing-2);
    margin-inline-start: var(--spacing-6);
    border-radius: var(--radius-container);
    background-color: var(--color-background-muted);
    overflow: hidden;
  }
}
</style>

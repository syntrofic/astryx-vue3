<template>
  <!-- =====================================================================
       移动顶栏模式（AppShell 提供 renderMode='mobile-bar'）：heading + endContent + toggle
       ===================================================================== -->
  <nav
    v-if="renderMode === 'mobile-bar'"
    ref="navEl"
    v-bind="mobileBarTheme"
    :class="[mobileBarClasses, props.className]"
    :style="toStyle(props.xstyle)"
    role="navigation"
    :aria-label="resolvedLabel">
    <div v-if="hasHeading" :class="mobileBarHeadingClasses">
      <span v-if="!headingSlotProvided && isTextNode(props.heading)" :class="mobileBarHeadingTextClasses" v-bind="cutTextProps(props.heading)">{{ props.heading }}</span>
      <slot v-else name="heading"><RenderNode :node="props.heading" /></slot>
    </div>
    <div :class="mobileBarEndClasses">
      <slot name="endContent"><RenderNode :node="props.endContent" /></slot>
      <MobileNavToggle v-if="hasMobileDrawerContent && hasAutoToggle" />
    </div>
  </nav>

  <!-- =====================================================================
       移动抽屉模式（AppShell 提供 renderMode='drawer'）：垂直列表 + 附加内容。
       官方在没有可折叠条目、也没有附加（SideNav）内容时返回 null（不渲染空抽屉）。
       ===================================================================== -->
  <template v-else-if="renderMode === 'drawer'">
    <MobileNav v-if="hasMobileDrawerContent" :header="props.heading">
      <div v-if="hasCollapsibleContent" :class="drawerItemsClasses">
        <slot name="startContent">
          <RenderNode v-if="isRenderableValue(props.startContent)" :node="props.startContent" />
          <slot v-else><RenderNode v-if="isRenderableValue(props.children)" :node="props.children" /></slot>
        </slot>
        <slot name="centerContent">
          <RenderNode v-if="isRenderableValue(props.centerContent)" :node="props.centerContent" />
        </slot>
      </div>
      <Divider v-if="hasCollapsibleContent && hasMobileContent" :class="drawerDividerClass" />
      <div v-if="hasMobileContent" :class="drawerExtraContentClass">
        <RenderNode :node="mobileContent" />
      </div>
    </MobileNav>
  </template>

  <!-- =====================================================================
       默认模式：完整顶栏
       ===================================================================== -->
  <nav
    v-else
    ref="navEl"
    v-bind="theme"
    :class="[rootClasses, props.className]"
    :style="toStyle(props.xstyle)"
    role="navigation"
    :aria-label="resolvedLabel">
    <div :class="leftSectionClass">
      <div v-if="hasHeading" :class="headingClass">
        <slot name="heading"><RenderNode :node="props.heading" /></slot>
      </div>
      <TopNavSlotProvider v-if="hasStartContent" slot-name="start">
        <div :class="startContentClasses">
          <slot name="startContent">
            <RenderNode v-if="isRenderableValue(props.startContent)" :node="props.startContent" />
            <slot v-else><RenderNode v-if="isRenderableValue(props.children)" :node="props.children" /></slot>
          </slot>
        </div>
      </TopNavSlotProvider>
    </div>
    <TopNavSlotProvider v-if="hasCenterContent" slot-name="center">
      <div :class="centerContentClasses">
        <slot name="centerContent">
          <RenderNode v-if="isRenderableValue(props.centerContent)" :node="props.centerContent" />
        </slot>
      </div>
    </TopNavSlotProvider>
    <div v-if="hasCenterContent" :class="rightSectionClass">
      <TopNavSlotProvider slot-name="end">
        <slot name="endContent"><RenderNode :node="props.endContent" /></slot>
      </TopNavSlotProvider>
    </div>
    <div v-else-if="isRenderable(slots.endContent, props.endContent)" :class="endContentClasses">
      <TopNavSlotProvider slot-name="end">
        <slot name="endContent"><RenderNode :node="props.endContent" /></slot>
      </TopNavSlotProvider>
    </div>
  </nav>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TopNav/TopNav.tsx（379 行）

/**
 * @file TopNav.vue
 * @input heading / startContent / children / centerContent / endContent / label
 * @output 应用顶栏：四区域槽位布局（heading + start + center + end），
 *   两种 AppShell 渲染模式（mobile-bar / drawer）与默认完整顶栏
 * @position TopNav 家族根组件。
 *
 * DOM（默认模式，逐字符对齐官方 SSR）：
 * ```
 * <nav role="navigation" aria-label class="astryx-top-nav astryx-top-nav__base astryx-top-nav__base-flex">
 *   <div class="left-section">
 *     <div class="heading">…</div>
 *     <div class="start-content">…</div>          ← TopNavSlotContext = 'start'
 *   </div>
 *   <div class="center-content">…</div>          ← 仅 hasCenterContent
 *   <div class="right-section">…</div> | <div class="end-content">…</div>
 * </nav>
 * ```
 *
 * 已登记偏差（docs/parity/TopNav.md）：
 * - AppShell 已按官方形状 provide `TopNavRenderContext` / `TopNavMobileContentContext`
 *   （见 `AppShell/appShellNavProviders.ts`），`mobile-bar` / `drawer` 分支在 AppShell 内生效；
 */
defineOptions({name: 'TopNav', inheritAttrs: true});

import {cutTextProps} from '../../utils/textDirection';
import {computed, provide, useSlots, useTemplateRef} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {Divider} from '../Divider';
import MobileNav from '../MobileNav/MobileNav.vue';
import MobileNavToggle from '../MobileNav/MobileNavToggle.vue';
import {useAppShellMobile} from '../AppShell';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/TopNav/TopNav.generated';
import RenderNode, {isRenderable, isRenderableValue} from './renderNode';
import TopNavSlotProvider from './TopNavSlotProvider.vue';
import {TopNavPanelHandoff} from './useTopNavPanel';
import {
  useTopNavMobileContent,
  useTopNavRenderMode,
  useTopNavUnreadRegionClass,
} from './topNavContexts';
import type {TopNavProps} from './TopNav.types';

const navEl = useTemplateRef<HTMLElement>('navEl');
defineExpose({el: navEl});

registerEnglishFallback(english);

let dismissPanel: (() => void) | undefined;
provide(TopNavPanelHandoff, dismiss => {
  if (dismissPanel !== dismiss) {
    dismissPanel?.();
    dismissPanel = dismiss;
  }
  return () => {
    if (dismissPanel === dismiss) dismissPanel = undefined;
  };
});

const props = withDefaults(defineProps<TopNavProps>(), {
  label: undefined,
});

const slots = useSlots();
const renderMode = useTopNavRenderMode();
const mobileContent = useTopNavMobileContent();
const appShellMobile = useAppShellMobile();
/**
 * 官方 `useAppShellMobile().hasAutoToggle`（AppShell 的 `mobileNav.hasToggle`）：
 * 保持响应式读取，调用方动态关闭自动 toggle 时顶栏同步消失。
 */
const hasAutoToggle = computed(() => appShellMobile.hasAutoToggle);

// ===== i18n（官方 generated-english/TopNav 同名 key） =====
const t = useComponentTranslator();
const resolvedLabel = computed(
  () => props.label ?? t('@astryx.topNav.landmarkLabel'),
);

function isTextNode(node: unknown): node is string | number {
  return typeof node === 'string' || typeof node === 'number';
}

const headingSlotProvided = computed(() => slots.heading != null);
const hasHeading = computed(() => isRenderable(slots.heading, props.heading));
const hasStartContent = computed(
  () =>
    slots.startContent != null ||
    isRenderableValue(props.startContent) ||
    slots.default != null ||
    isRenderableValue(props.children),
);
const hasCenterContent = computed(() =>
  isRenderable(slots.centerContent, props.centerContent),
);
const hasMobileContent = computed(() =>
  isRenderableValue(mobileContent.value),
);
const hasCollapsibleContent = computed(
  () => hasStartContent.value || hasCenterContent.value,
);
const hasMobileDrawerContent = computed(
  () => hasCollapsibleContent.value || hasMobileContent.value,
);

// ===== 稳定类名 + data-* 反射 =====
const theme = computed(() => themeProps('top-nav'));
const mobileBarTheme = computed(() => themeProps('top-nav', {mode: 'mobile-bar'}));

const rootClasses = computed(() =>
  [
    'astryx-top-nav__base',
    hasCenterContent.value ? 'astryx-top-nav__base-three-region' : 'astryx-top-nav__base-flex',
  ].join(' '),
);
const leftSectionClass = 'astryx-top-nav__left-section';
const headingClass = 'astryx-top-nav__heading';
const unreadRegionClass = useTopNavUnreadRegionClass();
const startContentClasses = computed(() =>
  ['astryx-top-nav__start-content', 'astryx-top-nav__focus-visible', unreadRegionClass.value],
);
const centerContentClasses = computed(() =>
  ['astryx-top-nav__center-content', 'astryx-top-nav__focus-visible', unreadRegionClass.value],
);
const rightSectionClass = 'astryx-top-nav__right-section';
const endContentClasses = 'astryx-top-nav__end-content';

const mobileBarClasses = 'astryx-top-nav__mobile-bar';
const mobileBarHeadingClasses = 'astryx-top-nav__mobile-bar-heading';
const mobileBarHeadingTextClasses = 'astryx-top-nav__mobile-bar-heading-text';
const mobileBarEndClasses = 'astryx-top-nav__mobile-bar-end';

const drawerItemsClasses = 'astryx-top-nav__drawer-items';
const drawerDividerClass = 'astryx-top-nav__drawer-divider';
const drawerExtraContentClass = 'astryx-top-nav__drawer-extra-content';
</script>

<style>
@layer astryx-base {
  /* src/TopNav/TopNav.tsx :: base */
  .astryx-top-nav__base {
    align-items: center;
    width: 100%;
    padding: var(--spacing-2);
    box-sizing: border-box;
  }

  /* src/TopNav/TopNav.tsx :: baseFlex / baseThreeRegion */
  .astryx-top-nav__base-flex,
  .astryx-top-nav__base-three-region {
    display: flex;
    flex-wrap: wrap;
  }

  /* src/TopNav/TopNav.tsx :: leftSection */
  .astryx-top-nav__left-section {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--spacing-4);
    flex: 1 1 0%;
    min-width: -webkit-fit-content;
    min-width: fit-content;
  }

  /* src/TopNav/TopNav.tsx :: heading */
  .astryx-top-nav__heading {
    display: flex;
    align-items: center;
    flex-shrink: 1;
  }

  /* src/TopNav/TopNav.tsx :: startContent */
  .astryx-top-nav__start-content {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--spacing-1);
  }

  /* src/TopNav/TopNav.tsx :: centerContent */
  .astryx-top-nav__center-content {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--spacing-1);
    flex-grow: 1000;
    flex-shrink: 1;
    flex-basis: min-content;
    min-width: 0;
    max-width: max-content;
  }

  /* src/TopNav/TopNav.tsx :: rightSection */
  .astryx-top-nav__right-section {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: var(--spacing-1);
    flex: 1 1 0%;
    min-width: -webkit-fit-content;
    min-width: fit-content;
  }

  /* src/TopNav/TopNav.tsx :: endContent */
  .astryx-top-nav__end-content {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: var(--spacing-1);
    flex-shrink: 0;
    margin-inline-start: auto;
    min-width: -webkit-fit-content;
    min-width: fit-content;
    max-width: 100%;
  }

  /* src/TopNav/TopNav.tsx :: mobileBar */
  .astryx-top-nav__mobile-bar {
    display: flex;
    align-items: center;
    width: 100%;
    padding: var(--spacing-2);
    box-sizing: border-box;
  }

  /* src/TopNav/TopNav.tsx :: mobileBarHeading */
  .astryx-top-nav__mobile-bar-heading {
    display: flex;
    align-items: center;
    flex: 0 1 auto;
    min-width: 0;
  }

  /* src/TopNav/TopNav.tsx :: mobileBarHeadingText */
  .astryx-top-nav__mobile-bar-heading-text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* src/TopNav/TopNav.tsx :: mobileBarEnd */
  .astryx-top-nav__mobile-bar-end {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    flex-shrink: 0;
    margin-inline-start: auto;
    max-width: 100%;
  }

  /* src/TopNav/TopNav.tsx :: drawerItems */
  .astryx-top-nav__drawer-items {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0-5);
  }

  /* src/TopNav/TopNav.tsx :: drawerDivider */
  .astryx-top-nav__drawer-divider {
    margin-block: var(--spacing-2);
  }

  /* src/TopNav/TopNav.tsx :: drawerExtraContent（无声明） */
}
</style>

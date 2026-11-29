<template>
  <!-- =====================================================================
       A. 只有 logo（无标题文本、无菜单）
       ===================================================================== -->
  <component
    :is="simpleRoot"
    v-if="!props.heading && !hasMenu"
    :ref="setRootEl"
    v-bind="rootAttrs"
    :class="simpleRootClasses"
    :href="props.headingHref"
    :aria-label="props.headingHref ? logoLinkLabel : undefined"
    :style="xstyleStyle">
    <span v-if="hasLogo" :class="logoClass">
      <slot name="logo"><RenderNode :node="props.logo" /></slot>
    </span>
  </component>

  <!-- =====================================================================
       B. 整个标题是一个链接（无菜单、仅 headingHref）
       ===================================================================== -->
  <component
    :is="LinkComponent"
    v-else-if="isWholeHeadingLink"
    :ref="setRootEl"
    v-bind="rootAttrs"
    :class="wholeHeadingLinkClasses"
    :href="props.headingHref"
    :style="xstyleStyle">
    <span v-if="hasLogo" :class="logoClass">
      <slot name="logo"><RenderNode :node="props.logo" /></slot>
    </span>
    <RenderNode :node="staticTextContent" />
    <span v-if="hasHeaderEndContent" :class="headerEndContentClass">
      <slot name="headerEndContent"><RenderNode :node="props.headerEndContent" /></slot>
    </span>
  </component>

  <!-- =====================================================================
       C. 整个标题是 popover trigger（有菜单、无 href）
       ===================================================================== -->
  <div
    v-else-if="isWholeHeadingTrigger"
    :ref="setRootEl"
    v-bind="rootAttrs"
    :class="wholeHeadingTriggerClasses"
    :style="xstyleStyle"
    @click="panel.handleTriggerClick"
    @mouseenter="panel.handleTriggerEnter"
    @mouseleave="panel.handleTriggerLeave">
    <span v-if="hasLogo" :class="logoClass">
      <slot name="logo"><RenderNode :node="props.logo" /></slot>
    </span>
    <RenderNode :node="triggerTextContent" />
    <span v-if="hasHeaderEndContent" :class="headerEndContentClass">
      <slot name="headerEndContent"><RenderNode :node="props.headerEndContent" /></slot>
    </span>
  </div>

  <!-- =====================================================================
       D. 混合模式：独立链接 + chevron trigger
       ===================================================================== -->
  <div
    v-else-if="hasMenu && hasAnyHref"
    :ref="setRootEl"
    v-bind="rootAttrs"
    :class="mixedRootClasses"
    :style="xstyleStyle"
    @click="panel.handleTriggerClick"
    @mouseenter="panel.handleTriggerEnter"
    @mouseleave="panel.handleTriggerLeave">
    <component
      :is="props.headingHref ? LinkComponent : 'span'"
      v-if="hasLogo"
      :class="logoClass"
      :href="props.headingHref"
      :aria-label="props.headingHref ? logoLinkLabel : undefined"
      @click.stop>
      <slot name="logo"><RenderNode :node="props.logo" /></slot>
    </component>
    <RenderNode :node="triggerTextContent" />
    <span v-if="hasHeaderEndContent" :class="headerEndContentClass">
      <slot name="headerEndContent"><RenderNode :node="props.headerEndContent" /></slot>
    </span>
  </div>

  <!-- =====================================================================
       E/F. 静态标题（独立链接或无链接）
       ===================================================================== -->
  <div
    v-else
    :ref="setRootEl"
    v-bind="rootAttrs"
    :class="staticRootClasses"
    :style="xstyleStyle">
    <template v-if="hasLogo">
      <component
        :is="props.headingHref ? LinkComponent : 'span'"
        :class="logoClass"
        :href="props.headingHref"
        :aria-label="props.headingHref ? logoLinkLabel : undefined">
        <slot name="logo"><RenderNode :node="props.logo" /></slot>
      </component>
    </template>
    <span :class="textContainerClass">
      <template v-if="props.superheading">
        <Link
          v-if="hasAnyHref && props.superheadingHref"
          :href="props.superheadingHref"
          color="secondary"
          size="xsm"
          :class="linkedLineClass">{{ props.superheading }}</Link>
        <span v-else :class="superheadingClass">{{ props.superheading }}</span>
      </template>
      <template v-if="hasAnyHref">
        <Link
          v-if="props.headingHref"
          :href="props.headingHref"
          color="primary"
          weight="semibold"
          :class="linkedLineClass">{{ props.heading }}</Link>
        <span v-else :class="headingClass">{{ props.heading }}</span>
      </template>
      <span v-else :class="headingRowClass">
        <span :class="headingClass">{{ props.heading }}</span>
      </span>
      <template v-if="props.subheading">
        <Link
          v-if="hasAnyHref && props.subheadingHref"
          :href="props.subheadingHref"
          color="secondary"
          size="xsm"
          :class="linkedLineClass">{{ props.subheading }}</Link>
        <span v-else :class="subheadingClass">{{ props.subheading }}</span>
      </template>
    </span>
    <span v-if="hasHeaderEndContent" :class="headerEndContentClass">
      <slot name="headerEndContent"><RenderNode :node="props.headerEndContent" /></slot>
    </span>
  </div>

  <!-- =====================================================================
       菜单浮层（C / D 分支共用）
       ===================================================================== -->
  <Layer
    v-if="hasMenu && (isWholeHeadingTrigger || hasAnyHref)"
    :id="panel.layerId"
    :xstyle="headingPopoverOverlap"
    :open="panel.isOpen.value"
    mode="context"
    :anchor="panel.anchorEl.value"
    placement="below"
    alignment="start"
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
      <PopoverSurfaceBox :open="panel.isOpen.value" role="none" :has-close-button="false" @close="panel.close()">
    <div
      :ref="panel.setPanelEl"
      :class="popoverContentClass"
      @mouseenter="panel.handlePanelEnter"
      @mouseleave="panel.handlePanelLeave">
      <button type="button" :class="popoverHeadingClass" @click="panel.close()">
        <span v-if="hasLogo" :class="logoClass">
          <slot name="logo"><RenderNode :node="props.logo" /></slot>
        </span>
        <RenderNode :node="popoverTextContent" />
      </button>
      <div
        :ref="panel.setMenuEl"
        role="menu"
        :aria-label="resolvedDialogLabel"
        tabindex="-1"
        v-bind="panel.menuPressProps"
        :style="panel.menuTouchStyle.value"
        @focusin="panel.handleMenuFocus?.($event)"
        @keydown="panel.handlePanelKeyDown">
        <NavHeadingMenuHost :close="panel.close" :closes-on-select="true">
          <slot name="menu"><RenderNode :node="props.menu" /></slot>
        </NavHeadingMenuHost>
      </div>
    </div>
      </PopoverSurfaceBox>
    </Layer>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TopNav/TopNavHeading.tsx（856 行）

/**
 * @file TopNavHeading.vue
 * @input logo / logoLabel / heading / headingHref / superheading(+Href) /
 *   subheading(+Href) / headerEndContent / menu / as
 * @output TopNav heading 槽：产品/套件/账号标题，智能交互边界（整标题链接 /
 *   整标题 trigger / 独立链接 + chevron trigger / 静态），menu 提供时组合
 *   浮层（复用 `Layer`）并显示 chevron
 * @position TopNav 家族标题组件。
 *
 * DOM（默认静态分支）：
 * ```
 * <div class="astryx-top-nav-heading astryx-top-nav-heading__root …">
 *   [logo span] <span class="text-container"><span class="heading">Name</span></span>
 *   [headerEndContent span] [chevron Icon]
 * </div>
 * ```
 *
 * 已登记偏差（docs/parity/TopNavHeading.md）：
 * - 关闭态浮层只输出 Layer 惰性哨兵（与官方一致）；
 * - 浮层入场动画已接共享 motion 层（P1-M3，`topNavPanelMotion.ts`：共享
 *   animator + motion role `springs.menuOpen`，Reduce Motion 走
 *   `themeReducesMotion`）；浮层锚点改走 `Layer/resolveAnchor`
 *   （自定义 link 组件实例经 `$el` / `defineExpose({el})` 解析）；
 * - `menu`/`logo`/`headerEndContent` 的 ReactNode 供参在 Vue 用 VNode / 组件 /
 *   插槽表达（fixtures 只用可序列化 props）。
 */
defineOptions({name: 'TopNavHeading', inheritAttrs: false});

import NavHeadingMenuHost from '../NavMenu/NavHeadingMenuHost.vue';
import {headingPopoverOverlap} from '../NavMenu/navHeadingPopoverStyles';
import {computed, h, mergeProps, useAttrs, useId, useSlots, type Component, type ComponentPublicInstance, type CSSProperties, type VNode, type VNodeChild} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {Icon} from '../Icon';
import {Link, useLinkComponent} from '../Link';
import {Layer} from '../Layer';
import PopoverSurfaceBox from '../Popover/PopoverSurfaceBox.vue';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/TopNav/TopNavHeading.generated';
import RenderNode, {isRenderableValue} from './renderNode';
import {reactHookId} from './reactId';
import {useTopNavPanel} from './useTopNavPanel';
import {useTopNavRenderMode} from './topNavContexts';
import type {TopNavHeadingProps} from './TopNavHeading.types';

registerEnglishFallback(english);

const props = withDefaults(defineProps<TopNavHeadingProps>(), {
  heading: undefined,
});

const attrs = useAttrs();
const slots = useSlots();
const renderMode = useTopNavRenderMode();
const LinkComponent = useLinkComponent(props.as);
const headingId = useId();
const hasMenu = computed(() => isRenderableValue(props.menu) || slots.menu != null);
const panel = useTopNavPanel({
  layerId: reactHookId(headingId, 0),
  hasNestedMenu: true,
  showDelay: 0,
  usePress: true,
  isEnabled: () => hasMenu.value,
  menuContent: () => props.menu,
});

// ===== i18n（官方 generated-english/TopNav/TopNavHeading 同名 key） =====
const t = useComponentTranslator();
/** `role="menu"` 的 aria-label：heading 优先，其次 catalog 的 dialogLabel。 */
const resolvedDialogLabel = computed(
  () => props.heading ?? t('@astryx.topNav.heading.dialogLabel'),
);

const theme = computed(() =>
  themeProps('top-nav-heading', {
    mode: renderMode.value === 'drawer' ? 'drawer' : null,
  }),
);
const rootAttrs = computed(() => mergeProps(theme.value, attrs, {class: props.className}));
const xstyleStyle = computed<CSSProperties | undefined>(() => toStyle(props.xstyle, props.style));


const hasLogo = computed(() => isRenderableValue(props.logo) || slots.logo != null);
const hasHeaderEndContent = computed(
  () => isRenderableValue(props.headerEndContent) || slots.headerEndContent != null,
);
const logoLinkLabel = computed(() => props.logoLabel ?? props.heading);
const hasAnyHref = computed(
  () => Boolean(props.headingHref || props.superheadingHref || props.subheadingHref),
);
const isWholeHeadingTrigger = computed(() => hasMenu.value && !hasAnyHref.value);
const isWholeHeadingLink = computed(
  () =>
    Boolean(props.headingHref) &&
    !hasMenu.value &&
    !props.superheadingHref &&
    !props.subheadingHref,
);
const showChevron = computed(() => hasMenu.value);

// ===== 类名 =====
const rootBaseClass = 'astryx-top-nav-heading__root';
const logoClass = 'astryx-top-nav-heading__logo';
const textContainerClass = 'astryx-top-nav-heading__text-container';
const superheadingClass = 'astryx-top-nav-heading__superheading';
const headingClass = 'astryx-top-nav-heading__heading';
const subheadingClass = 'astryx-top-nav-heading__subheading';
const headingRowClass = 'astryx-top-nav-heading__heading-row';
const headingLinkClass = 'astryx-top-nav-heading__heading-link';
const linkedLineClass = 'astryx-top-nav-heading__linked-line';
const chevronClass = 'astryx-top-nav-heading__chevron';
const chevronGlyphClass = 'astryx-top-nav__icon-em';
const chevronFlippedClass = 'astryx-top-nav-heading__popover-chevron';
const headerEndContentClass = 'astryx-top-nav-heading__header-end-content';
const popoverContentClass = 'astryx-top-nav-heading__popover-content';
const popoverHeadingClass = 'astryx-top-nav-heading__popover-heading';
const interactiveClass = 'astryx-top-nav-heading__interactive';
const menuTriggerClass = 'astryx-top-nav-heading__menu-trigger';
const focusClass = 'astryx-top-nav__focus-visible';

const rootColumnsClass = computed<string | null>(() => {
  if (!props.heading && !hasMenu.value) return null;
  if (hasLogo.value) {
    return hasMenu.value
      ? 'astryx-top-nav-heading__columns-with-logo-and-menu'
      : 'astryx-top-nav-heading__columns-with-logo';
  }
  return hasMenu.value
    ? 'astryx-top-nav-heading__columns-with-menu'
    : 'astryx-top-nav-heading__columns-text';
});
const simpleRootClasses = computed(() =>
  [rootBaseClass, rootColumnsClass.value, props.headingHref && menuTriggerClass]
    .filter(Boolean)
    .join(' '),
);
const wholeHeadingLinkClasses = computed(() =>
  [rootBaseClass, rootColumnsClass.value, menuTriggerClass]
    .filter(Boolean)
    .join(' '),
);
const wholeHeadingTriggerClasses = computed(() =>
  [rootBaseClass, rootColumnsClass.value, menuTriggerClass]
    .filter(Boolean)
    .join(' '),
);
const mixedRootClasses = computed(() =>
  [rootBaseClass, rootColumnsClass.value].filter(Boolean).join(' '),
);
const staticRootClasses = computed(() => {
  const columns =
    hasAnyHref.value && !isWholeHeadingLink.value
      ? hasLogo.value
        ? 'astryx-top-nav-heading__columns-with-logo-and-links'
        : 'astryx-top-nav-heading__columns-with-links'
      : rootColumnsClass.value;
  return [rootBaseClass, columns].filter(Boolean).join(' ');
});

const simpleRoot = computed<string | Component>(() =>
  props.headingHref ? (LinkComponent.value as string | Component) : 'div',
);

// ===== 根元素 ref（同时作为浮层锚点） =====
function setRootEl(el: Element | ComponentPublicInstance | null): void {
  // 自定义 link 组件时模板 ref 是组件实例：交给 `resolveAnchor` 解析出真实元素，
  // 否则锚点被丢弃、菜单落到默认位置。
  panel.setAnchorEl(el);
}

// ===== 文本内容（官方 renderTextContent 的 VNode 等价物） =====
// 官方 `{hasHeading, select, …}Open menu`：无 heading 时只输出 "Open menu"。
const openMenuLabel = computed(() =>
  t('@astryx.topNav.heading.openMenu', {
    heading: props.heading ?? '',
    hasHeading: props.heading ? 'true' : 'false',
  }),
);

function flippedChevron(): VNode {
  return h(Icon, {
    icon: 'chevronDown',
    size: 'sm',
    color: 'secondary',
    class: [chevronClass, chevronGlyphClass, chevronFlippedClass],
  });
}

function inlineChevronTrigger(): VNode {
  return h(
    'button',
    {
      type: 'button',
      ref: panel.setTriggerEl,
      onKeydown: panel.handleTriggerKeyDown,
      'aria-label': openMenuLabel.value,
      'aria-haspopup': 'true',
      'aria-expanded': panel.isOpen.value ? 'true' : 'false',
      'aria-controls': panel.layerId,
      class: [chevronClass, interactiveClass, focusClass],
      onClick: (event: MouseEvent) => {
        event.stopPropagation();
        panel.handleTriggerClick(event);
      },
    },
    [
      h(Icon, {
        icon: 'chevronDown',
        size: 'sm',
        color: 'inherit',
        class: chevronGlyphClass,
      }),
    ],
  );
}

function renderTextContent(inlineChevron?: VNode): VNode {
  const children: VNodeChild[] = [];
  if (props.superheading) {
    if (hasAnyHref.value && props.superheadingHref && hasMenu.value) {
      children.push(
        h(
          Link,
          {
            href: props.superheadingHref,
            color: 'secondary',
            size: 'xsm',
            class: linkedLineClass,
            onClick: (event: MouseEvent) => event.stopPropagation(),
          },
          () => props.superheading,
        ),
      );
    } else {
      children.push(
        h('span', {class: superheadingClass}, props.superheading),
      );
    }
  }
  const headingRowChildren: VNodeChild[] = [];
  if (hasAnyHref.value && props.headingHref && hasMenu.value) {
    headingRowChildren.push(
      h(
        LinkComponent.value as Component | string,
        {
          href: props.headingHref,
          class: [headingClass, headingLinkClass],
          onClick: (event: MouseEvent) => event.stopPropagation(),
        },
        () => props.heading,
      ),
    );
  } else {
    headingRowChildren.push(h('span', {class: headingClass}, props.heading));
  }
  if (inlineChevron) headingRowChildren.push(inlineChevron);
  children.push(h('span', {class: headingRowClass}, headingRowChildren));
  if (props.subheading) {
    if (hasAnyHref.value && props.subheadingHref && hasMenu.value) {
      children.push(
        h(
          Link,
          {
            href: props.subheadingHref,
            color: 'secondary',
            size: 'xsm',
            class: linkedLineClass,
            onClick: (event: MouseEvent) => event.stopPropagation(),
          },
          () => props.subheading,
        ),
      );
    } else {
      children.push(h('span', {class: subheadingClass}, props.subheading));
    }
  }
  return h('span', {class: textContainerClass}, children);
}

const staticTextContent = computed(() => renderTextContent());
const triggerTextContent = computed(() =>
  renderTextContent(showChevron.value ? inlineChevronTrigger() : undefined),
);
const popoverTextContent = computed(() => renderTextContent(flippedChevron()));

// ===== 点击/触发 =====
const closeMenu = (): void => panel.close();

defineExpose({el: panel.anchorEl, close: closeMenu});
</script>

<style>
@layer astryx-base {
  /* src/TopNav/TopNavHeading.tsx :: root */
  .astryx-top-nav-heading__root {
    display: grid;
    grid-auto-flow: column;
    justify-content: start;
    align-items: center;
    gap: var(--spacing-2);
    min-height: var(--spacing-8);
    min-width: 0;
    padding-inline-start: var(--spacing-2);
    padding-inline-end: var(--spacing-2);
    padding-block: 0;
    box-sizing: border-box;
    text-decoration: none;
    color: var(--color-text-primary);
    cursor: default;
  }
  .astryx-top-nav-heading__root:has(.astryx-nav-icon) {
    padding-inline-start: 0;
  }

  /* src/TopNav/TopNavHeading.tsx :: columnsWithLogo */
  .astryx-top-nav-heading__columns-with-logo {
    grid-template-columns: auto minmax(0, 1fr);
  }
  /* columnsText */
  .astryx-top-nav-heading__columns-text {
    grid-template-columns: minmax(0, 1fr);
  }
  /* columnsWithLogoAndLinks */
  .astryx-top-nav-heading__columns-with-logo-and-links {
    grid-template-columns: auto minmax(min-content, 1fr);
  }
  /* columnsWithLinks */
  .astryx-top-nav-heading__columns-with-links {
    grid-template-columns: minmax(min-content, 1fr);
  }
  /* columnsWithLogoAndMenu */
  .astryx-top-nav-heading__columns-with-logo-and-menu {
    grid-template-columns: auto minmax(calc(var(--spacing-7) + var(--spacing-1)), 1fr);
  }
  /* columnsWithMenu */
  .astryx-top-nav-heading__columns-with-menu {
    grid-template-columns: minmax(calc(var(--spacing-7) + var(--spacing-1)), 1fr);
  }

  /* src/TopNav/TopNavHeading.tsx :: interactive */
  .astryx-top-nav-heading__interactive {
    cursor: pointer;
    border-radius: var(--radius-element);
    border-width: 0;
    border-style: none;
    background-color: transparent;
    font-family: inherit;
    font-size: inherit;
    font-weight: var(--font-weight-normal);
    text-align: start;
  }
  .astryx-top-nav-heading__interactive:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  @media (hover: hover) {
    .astryx-top-nav-heading__interactive:hover:where(:not(:disabled, [aria-disabled='true'])) {
      background-color: var(--color-overlay-hover);
    }
  }

  /* src/TopNav/TopNavHeading.tsx :: menuTrigger */
  .astryx-top-nav-heading__menu-trigger {
    cursor: pointer;
    border-radius: var(--radius-element);
    border-width: 0;
    border-style: none;
    background-color: transparent;
    font-family: inherit;
    font-size: inherit;
    font-weight: var(--font-weight-normal);
    text-align: start;
  }
  .astryx-top-nav-heading__menu-trigger:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* src/TopNav/TopNavHeading.tsx :: logo */
  .astryx-top-nav-heading__logo {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* src/TopNav/TopNavHeading.tsx :: textContainer */
  .astryx-top-nav-heading__text-container {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  /* src/TopNav/TopNavHeading.tsx :: superheading */
  .astryx-top-nav-heading__superheading {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    text-decoration: none;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* src/TopNav/TopNavHeading.tsx :: heading */
  .astryx-top-nav-heading__heading {
    font-size: var(--text-large-size);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-large-leading);
    color: var(--color-text-primary);
    text-decoration: none;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* src/TopNav/TopNavHeading.tsx :: subheading */
  .astryx-top-nav-heading__subheading {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    text-decoration: none;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* src/TopNav/TopNavHeading.tsx :: headingRow */
  .astryx-top-nav-heading__heading-row {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
  }

  /* src/TopNav/TopNavHeading.tsx :: headingLink */
  .astryx-top-nav-heading__heading-link {
    text-decoration: none;
    color: inherit;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* src/TopNav/TopNavHeading.tsx :: linkedLine */
  .astryx-top-nav-heading__linked-line {
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
  }

  /* src/TopNav/TopNavHeading.tsx :: chevron */
  .astryx-top-nav-heading__chevron {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: var(--spacing-7);
    min-height: var(--spacing-7);
    color: var(--color-icon-secondary);
  }
  .astryx-top-nav-heading__chevron.astryx-icon,
  .astryx-top-nav-heading__chevron.astryx-icon__wrapper {
    width: 1em;
    height: 1em;
    font-size: inherit;
  }

  /* src/TopNav/TopNavHeading.tsx :: chevronGlyph */
  .astryx-top-nav-heading__chevron .astryx-top-nav__icon-em {
    width: 1em;
    height: 1em;
    font-size: inherit;
  }

  /* src/TopNav/TopNavHeading.tsx :: headerEndContent */
  .astryx-top-nav-heading__header-end-content {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    margin-inline-start: auto;
  }

  /* src/TopNav/TopNavHeading.tsx :: popoverContent */
  .astryx-top-nav-heading__popover-content {
    padding: var(--spacing-1);
    overflow: hidden;
  }

  /* src/TopNav/TopNavHeading.tsx :: popoverHeading */
  .astryx-top-nav-heading__popover-heading {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    width: 100%;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    font-family: inherit;
    font-size: inherit;
    color: inherit;
    text-align: start;
    min-height: var(--spacing-8);
    padding-inline-start: var(--spacing-2);
    padding-inline-end: var(--spacing-2);
    padding-block: 0;
    margin-top: var(--spacing-1);
    margin-bottom: var(--spacing-2);
    margin-inline: var(--spacing-1);
    cursor: pointer;
  }
  .astryx-top-nav-heading__popover-heading:has(.astryx-nav-icon) {
    padding-inline-start: 0;
  }
  .astryx-top-nav-heading__popover-heading:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* src/TopNav/TopNavHeading.tsx :: popoverChevron */
  .astryx-top-nav-heading__popover-chevron {
    transform: rotate(180deg);
  }

  /* src/TopNav/TopNavHeading.tsx :: popover / popoverOverlap（Layer 定位参数承担，
     叠压位移在 docs/parity/TopNavHeading.md 登记为 TEMP-PENDING） */
}
</style>

<template>
  <!-- =====================================================================
       折叠模式（仅 icon）：链接 / 菜单按钮 / 纯图标
       ===================================================================== -->
  <component
    :is="LinkComponent"
    v-if="isCollapsed && hasIcon && props.headingHref"
    :ref="setCollapsedEl"
    v-bind="{...rootAttrs, ...pressable}"
    :href="props.headingHref"
    :aria-label="props.heading"
    :class="collapsedLinkClasses"
    :style="xstyleStyle">
    <span :class="iconClass"><slot name="icon"><RenderNode :node="props.icon" /></slot></span>
  </component>

  <template v-else-if="isCollapsed && hasIcon && hasMenu">
    <button
      :ref="setCollapsedTriggerEl"
      type="button"
      v-bind="{...rootAttrs, ...pressable}"
      :aria-label="props.heading"
      :aria-haspopup="'true'"
      :aria-expanded="panel.isOpen.value ? 'true' : 'false'"
      :aria-controls="panel.layerId"
      :class="collapsedMenuButtonClasses"
      :style="xstyleStyle"
      :popovertarget="panel.invoker()"
      @keydown="panel.handleTriggerKeyDown"
      @click="panel.handleTriggerClick"
      @mouseenter="panel.handleTriggerEnter"
      @mouseleave="panel.handleTriggerLeave">
      <span :class="iconClass"><slot name="icon"><RenderNode :node="props.icon" /></slot></span>
    </button>
    <Layer
      :id="panel.layerId"
      class="astryx-side-nav-heading__popover"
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
        <button type="button" :class="[popoverHeadingClass, focusClass]" @click="panel.close()">
          <span :class="iconClass"><slot name="icon"><RenderNode :node="props.icon" /></slot></span>
          <span :class="textContainerClass">
            <span v-if="props.superheading" :class="superheadingClass">{{ props.superheading }}</span>
            <span :class="headingRowClass">
              <span :class="[headingClass, hasCompactHeading && headingCompactClass]">{{ props.heading }}</span>
              <Icon
                icon="chevronDown"
                size="sm"
                color="secondary"
                :class="chevronFlippedClass" />
            </span>
            <span v-if="props.subheading" :class="subheadingClass">{{ props.subheading }}</span>
          </span>
        </button>
        <div
          :ref="panel.setMenuEl"
          role="menu"
          :aria-label="props.heading"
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

  <div
    v-else-if="isCollapsed && hasIcon"
    :ref="setCollapsedEl"
    v-bind="rootAttrs"
    :class="collapsedPlainClasses"
    :style="xstyleStyle">
    <span :class="iconClass"><slot name="icon"><RenderNode :node="props.icon" /></slot></span>
  </div>

  <!-- 折叠模式但无 icon：官方返回 null -->
  <template v-else-if="isCollapsed">
    <slot name="collapsed-empty" />
  </template>

  <!-- =====================================================================
       展开模式 B：整标题链接 + endContent（endContent 不能放进 <a>）
       ===================================================================== -->
  <div
    v-else-if="isWholeHeadingLink && props.headingHref && hasHeaderEndContent"
    :ref="setRootEl"
    v-bind="rootAttrs"
    :class="staticRootClasses"
    :style="xstyleStyle">
    <component
      :is="LinkComponent"
      :href="props.headingHref"
      :class="linkBesideEndContentClass">
      <span v-if="hasIcon" :class="iconClass"><slot name="icon"><RenderNode :node="props.icon" /></slot></span>
      <RenderNode :node="staticTextContent" />
    </component>
    <span :class="headerEndContentClass">
      <slot name="headerEndContent"><RenderNode :node="props.headerEndContent" /></slot>
    </span>
  </div>

  <!-- =====================================================================
       展开模式 B'：整标题链接
       ===================================================================== -->
  <component
    :is="LinkComponent"
    v-else-if="isWholeHeadingLink && props.headingHref"
    :ref="setRootEl"
    v-bind="rootAttrs"
    :href="props.headingHref"
    :class="wholeHeadingLinkClasses"
    :style="xstyleStyle">
    <span v-if="hasIcon" :class="iconClass"><slot name="icon"><RenderNode :node="props.icon" /></slot></span>
    <RenderNode :node="staticTextContent" />
    <span v-if="hasHeaderEndContent" :class="headerEndContentClass">
      <slot name="headerEndContent"><RenderNode :node="props.headerEndContent" /></slot>
    </span>
  </component>

  <!-- =====================================================================
       展开模式 C：整标题 popover trigger（有菜单、无 href）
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
    <span v-if="hasIcon" :class="iconClass"><slot name="icon"><RenderNode :node="props.icon" /></slot></span>
    <RenderNode :node="triggerTextContent" />
    <span v-if="hasHeaderEndContent" :class="headerEndContentClass">
      <slot name="headerEndContent"><RenderNode :node="props.headerEndContent" /></slot>
    </span>
  </div>

  <!-- =====================================================================
       展开模式 D：独立链接 + chevron trigger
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
      v-if="hasIcon"
      :class="iconClass"
      :href="props.headingHref"
      :aria-label="props.headingHref ? props.heading : undefined">
      <slot name="icon"><RenderNode :node="props.icon" /></slot>
    </component>
    <RenderNode :node="triggerTextContent" />
    <span v-if="hasHeaderEndContent" :class="headerEndContentClass">
      <slot name="headerEndContent"><RenderNode :node="props.headerEndContent" /></slot>
    </span>
  </div>

  <!-- =====================================================================
       展开模式 E/F：静态标题（独立链接或无链接）
       ===================================================================== -->
  <div
    v-else
    :ref="setRootEl"
    v-bind="rootAttrs"
    :class="staticRootClasses"
    :style="xstyleStyle">
    <component
      :is="props.headingHref ? LinkComponent : 'span'"
      v-if="hasIcon"
      :class="iconClass"
      :href="props.headingHref"
      :aria-label="props.headingHref ? props.heading : undefined">
      <slot name="icon"><RenderNode :node="props.icon" /></slot>
    </component>
    <span :class="textContainerClass">
      <template v-if="props.superheading">
        <Link
          v-if="hasAnyHref && props.superheadingHref"
          :href="props.superheadingHref"
          color="secondary"
          size="xsm">{{ props.superheading }}</Link>
        <span v-else :class="superheadingClass">{{ props.superheading }}</span>
      </template>
      <template v-if="hasAnyHref">
        <Link
          v-if="props.headingHref"
          :href="props.headingHref"
          color="primary"
          weight="semibold">{{ props.heading }}</Link>
        <span
          v-else
          :class="[headingClass, hasCompactHeading && headingCompactClass]">{{ props.heading }}</span>
      </template>
      <span v-else :class="headingRowClass">
        <span :class="headingClass">{{ props.heading }}</span>
      </span>
      <template v-if="props.subheading">
        <Link
          v-if="hasAnyHref && props.subheadingHref"
          :href="props.subheadingHref"
          color="secondary"
          size="xsm">{{ props.subheading }}</Link>
        <span v-else :class="subheadingClass">{{ props.subheading }}</span>
      </template>
    </span>
    <span v-if="hasHeaderEndContent" :class="headerEndContentClass">
      <slot name="headerEndContent"><RenderNode :node="props.headerEndContent" /></slot>
    </span>
  </div>

  <!-- =====================================================================
       菜单浮层（C / D / 折叠菜单模式共用）
       ===================================================================== -->
  <Layer
    v-if="hasMenu && !isCollapsed && (isWholeHeadingTrigger || hasAnyHref)"
    :id="panel.layerId"
    class="astryx-side-nav-heading__popover-overlap"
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
      <button type="button" :class="[popoverHeadingClass, focusClass]" @click="panel.close()">
        <span v-if="hasIcon" :class="iconClass"><slot name="icon"><RenderNode :node="props.icon" /></slot></span>
        <RenderNode :node="popoverTextContent" />
      </button>
      <div
        :ref="panel.setMenuEl"
        role="menu"
        :aria-label="props.heading"
        tabindex="-1"
        v-bind="panel.menuPressProps"
        :style="panel.menuTouchStyle.value"
        @focusin="panel.handleMenuFocus?.($event)"
        @keydown="panel.handlePanelKeyDown">
        <NavHeadingMenuHost :close="panel.close" :closes-on-select="false">
          <slot name="menu"><RenderNode :node="props.menu" /></slot>
        </NavHeadingMenuHost>
      </div>
    </div>
      </PopoverSurfaceBox>
    </Layer>

  <!-- 折叠模式：图标按钮的 tooltip（官方 Tooltip placement=end） -->
  <Tooltip
    v-if="isCollapsed && hasIcon"
    :content="props.heading"
    placement="end"
    :anchor="panel.anchorEl.value" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/SideNav/SideNavHeading.tsx（1014 行）

/**
 * @file SideNavHeading.vue
 * @input icon / heading / headingHref / superheading(+Href) / subheading(+Href) /
 *   headerEndContent / menu / as
 * @output SideNav header 槽：产品/套件/账号标题；智能交互边界（整标题链接 /
 *   整标题 trigger / 独立链接 + chevron trigger / 静态）；折叠模式（icon-only +
 *   tooltip + 菜单浮层）
 * @position SideNav 家族标题组件（SideNav 目录内，遵循其 README/index 风格）。
 *
 * 官方行为逐条对齐：
 * - 折叠模式：无 icon → 不渲染；有 headingHref → 链接；有 menu → popover trigger；
 *   否则纯图标 div（均带 Tooltip placement='end'）；
 * - 可访问名称：logo/icon 链接用 heading；chevron trigger 的 aria-label 为
 *   catalog `@astryx.sideNav.heading.openMenu`（英文 `"{heading}, Open menu"`）；
 * - menu + hrefs 时链接保持独立（stopPropagation），chevron 区域是 trigger；
 * - endContent 在整标题链接分支移到链接外（`<a>` 内不能放交互内容）。
 *
 * 已登记偏差（docs/parity/SideNavHeading.md）：
 * - Tooltip 以 sibling 模式锚定折叠元素（官方 anchorRef 同义）；
 * - 浮层锚点改走 `Layer/resolveAnchor`（自定义 link 组件实例经 `$el` /
 *   `defineExpose({el})` 解析，不再被 `instanceof HTMLElement` 丢弃）。
 */
defineOptions({name: 'SideNavHeading', inheritAttrs: false});

import {usePressFeedback} from '../../composables/usePressFeedback';
import {interactionOverlayStyles} from '../../utils/interactionOverlay';
import NavHeadingMenuHost from '../NavMenu/NavHeadingMenuHost.vue';
import {computed, createTextVNode, defineComponent, Fragment, h, isVNode, mergeProps, useAttrs, useId, useSlots, type Component, type ComponentPublicInstance, type CSSProperties, type VNode, type VNodeChild} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {Icon} from '../Icon';
import {Layer, resolveAnchor} from '../Layer';
import PopoverSurfaceBox from '../Popover/PopoverSurfaceBox.vue';
import {Link, useLinkComponent} from '../Link';
import {Tooltip} from '../Tooltip';
import {Text} from '../Text';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/SideNav/SideNavHeading.generated';
import {useSideNavCollapse} from './sideNavContexts';
import {useSideNavHeadingPanel} from './sideNavHeadingPopover';
import type {SideNavHeadingProps} from './SideNavHeading.types';

registerEnglishFallback(english);

const props = defineProps<SideNavHeadingProps>();

const attrs = useAttrs();
const slots = useSlots();
const collapse = useSideNavCollapse();
const LinkComponent = useLinkComponent(computed(() => props.as));

// ===== i18n（官方 generated-english/SideNav/SideNavHeading 同名 key） =====
const pressable = usePressFeedback();
const t = useComponentTranslator();

const isCollapsed = computed(() => collapse.value.isCollapsed);

// ===== id（React useId 第一个调用的同形映射：`v-N` → `_R_N_`） =====
function reactId(raw: string): string {
  const match = /^v-(\d+)$/.exec(raw);
  return match ? `_R_${match[1]}_` : raw;
}
const rawId = useId();

const theme = computed(() => themeProps('side-nav-heading'));
const rootAttrs = computed(() => mergeProps(theme.value, attrs, {class: props.className}));
const xstyleStyle = computed<CSSProperties | undefined>(() => toStyle(props.xstyle));

const hasIcon = computed(() => {
  const icon = props.icon;
  const renderable = icon != null && typeof icon !== 'boolean' && icon !== '';
  return renderable || slots.icon != null;
});
const hasMenu = computed(() => {
  const menu = props.menu;
  const renderable = menu != null && typeof menu !== 'boolean' && menu !== '';
  return renderable || slots.menu != null;
});
const panel = useSideNavHeadingPanel({
  layerId: reactId(rawId),
  hasNativeInvoker: () => isCollapsed.value,
  isEnabled: () => hasMenu.value,
  menuContent: () => props.menu,
});

const hasHeaderEndContent = computed(() => {
  const value = props.headerEndContent;
  const renderable = value != null && typeof value !== 'boolean' && value !== '';
  return renderable || slots.headerEndContent != null;
});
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
const hasCompactHeading = computed(() => Boolean(props.superheading || props.subheading));
const showChevron = computed(() => hasMenu.value);

// ===== 类名 =====
const focusClass = 'astryx-side-nav-heading__focus-visible';
const rootClass = 'astryx-side-nav-heading__root';
const rootCollapsedClass = 'astryx-side-nav-heading__root-collapsed';
const rootCollapsedCenteredClass = 'astryx-side-nav-heading__root-collapsed-centered';
const interactiveClass = 'astryx-side-nav-heading__interactive';
const menuTriggerClass = 'astryx-side-nav-heading__menu-trigger';
const iconClass = 'astryx-side-nav-heading__icon';
const textContainerClass = 'astryx-side-nav-heading__text-container';
const superheadingClass = 'astryx-side-nav-heading__superheading';
const headingClass = 'astryx-side-nav-heading__heading';
const headingCompactClass = 'astryx-side-nav-heading__heading-compact';
const subheadingClass = 'astryx-side-nav-heading__subheading';
const headingRowClass = 'astryx-side-nav-heading__heading-row';
const headingLinkClass = 'astryx-side-nav-heading__heading-link';
const chevronClass = 'astryx-side-nav-heading__chevron';
const chevronGlyphClass = 'astryx-side-nav-heading__chevron-glyph';
const chevronFlippedClass = 'astryx-side-nav-heading__popover-chevron';
const headerEndContentClass = 'astryx-side-nav-heading__header-end-content';
const popoverContentClass = 'astryx-side-nav-heading__popover-content';
const popoverHeadingClass = 'astryx-side-nav-heading__popover-heading';
const linkBesideEndContentClass = 'astryx-side-nav-heading__link-beside-end-content';
const navItemClass = 'astryx-side-nav-item__item';

const collapsedLinkClasses = computed(() =>
  [navItemClass, rootCollapsedClass, focusClass, interactionOverlayStyles.backgroundColor].join(' '),
);
const collapsedMenuButtonClasses = computed(() =>
  [navItemClass, rootCollapsedClass, menuTriggerClass, focusClass, interactionOverlayStyles.backgroundColor].join(' '),
);
const collapsedPlainClasses = computed(() =>
  [rootClass, rootCollapsedCenteredClass].join(' '),
);
const wholeHeadingLinkClasses = computed(() =>
  [rootClass, menuTriggerClass, focusClass].join(' '),
);
const wholeHeadingTriggerClasses = computed(() =>
  [rootClass, menuTriggerClass, focusClass].join(' '),
);
const mixedRootClasses = computed(() => [rootClass, focusClass].join(' '));
const staticRootClasses = computed(() => [rootClass, focusClass].join(' '));

// ===== ref =====
type TemplateRefValue = Element | ComponentPublicInstance | null;

function asHtmElement(el: TemplateRefValue): HTMLElement | null {
  // 自定义 link 组件时模板 ref 是组件实例：经 `resolveAnchor` 解析 `$el` /
  // `defineExpose({el})`，否则锚点被丢弃、菜单落到默认位置。
  return resolveAnchor(el);
}

function setRootEl(el: TemplateRefValue): void {
  panel.setAnchorEl(asHtmElement(el));
}
function setCollapsedEl(el: TemplateRefValue): void {
  const element = asHtmElement(el);
  panel.setAnchorEl(element);
  panel.setTriggerEl(element);
}
function setCollapsedTriggerEl(el: TemplateRefValue): void {
  const element = asHtmElement(el);
  panel.setAnchorEl(element);
  panel.setTriggerEl(element);
}

// ===== 文本内容（官方 renderTextContent） =====
const openMenuLabel = computed(() =>
  t('@astryx.sideNav.heading.openMenu', {heading: props.heading}),
);

function flippedChevron(): VNode {
  return h(Icon, {
    icon: 'chevronDown',
    size: 'sm',
    color: 'secondary',
    class: chevronFlippedClass,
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

function renderTextContent(inlineChevron?: VNode, linksLines = true): VNode {
  const children: VNodeChild[] = [];
  const linked = (href?: string) => hasAnyHref.value && hasMenu.value && !!href;
  function supportingLine(text: string, href: string | undefined, lineClass: string) {
    if (!linked(href)) return h('span', {class: lineClass}, text);
    if (linksLines) return h(Link, {href, color: 'secondary', size: 'xsm'}, () => text);
    // The popover repeats the heading inside a button. Its text keeps the
    // link typography and width without placing a link inside that button.
    return h('span', {class: 'astryx-side-nav-heading__link-line-text'}, [
      h(Text, {size: 'xsm', color: 'secondary', class: 'astryx-side-nav-heading__link-line-label'}, () => text),
    ]);
  }
  if (props.superheading) {
    children.push(supportingLine(props.superheading, props.superheadingHref, superheadingClass));
  }
  const headingRowChildren: VNodeChild[] = [];
  const headingIsLink = linked(props.headingHref);
  if (headingIsLink && linksLines) {
    const tag = LinkComponent.value as Component | string;
    headingRowChildren.push(h(tag, {
      href: props.headingHref,
      class: [headingClass, headingLinkClass, focusClass],
    }, typeof tag === 'string' ? props.heading : () => props.heading));
  } else {
    headingRowChildren.push(h('span', {class: [headingClass, headingIsLink && headingLinkClass]}, props.heading));
  }
  if (inlineChevron) headingRowChildren.push(inlineChevron);
  children.push(h('span', {class: headingRowClass}, headingRowChildren));
  if (props.subheading) {
    children.push(supportingLine(props.subheading, props.subheadingHref, subheadingClass));
  }
  return h('span', {class: textContainerClass}, children);
}

const staticTextContent = computed(() => renderTextContent());
const triggerTextContent = computed(() =>
  renderTextContent(showChevron.value ? inlineChevronTrigger() : undefined),
);
const popoverTextContent = computed(() => renderTextContent(flippedChevron(), false));

// ===== ReactNode 投影（组件内私有：组件目录间禁止互相 import 私有文件） =====
function isRenderableValue(node: unknown): boolean {
  return node != null && typeof node !== 'boolean' && node !== '';
}
function toRenderable(node: unknown): VNode | string | null {
  if (!isRenderableValue(node)) return null;
  if (isVNode(node)) return node as VNode;
  if (typeof node === 'string' || typeof node === 'number') {
    return createTextVNode(String(node));
  }
  if (Array.isArray(node)) {
    return h(Fragment, null, node as VNodeChild[]);
  }
  if (typeof node === 'function') return h(node as never);
  if (typeof node === 'object' && node !== null && ('render' in node || 'setup' in node)) {
    return h(node as never);
  }
  return null;
}
/** `<RenderNode :node="icon" />`：官方 `{icon}` 的 Vue 投影。 */
const RenderNode = defineComponent({
  name: 'AstryxSideNavHeadingNode',
  inheritAttrs: false,
  setup(_nodeProps, {attrs}) {
    return () => toRenderable((attrs as {node?: unknown}).node);
  },
});

defineExpose({el: panel.anchorEl, close: () => panel.close()});
</script>

<style>
@layer astryx-base {
  /* src/SideNav/SideNavHeading.tsx :: root */
  .astryx-side-nav-heading__root {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    min-height: var(--spacing-8);
    padding-inline-start: var(--spacing-2);
    padding-inline-end: var(--spacing-2);
    padding-block: 0;
    box-sizing: border-box;
    text-decoration: none;
    color: inherit;
    cursor: default;
  }
  .astryx-side-nav-heading__root:has(.astryx-nav-icon) {
    padding-inline-start: 0;
  }

  /* src/SideNav/SideNavHeading.tsx :: rootCollapsed */
  .astryx-side-nav-heading__root-collapsed {
    justify-content: center;
    padding-inline: 0;
  }

  /* src/SideNav/SideNavHeading.tsx :: rootCollapsedCentered */
  .astryx-side-nav-heading__root-collapsed-centered {
    justify-content: center;
  }

  /* src/SideNav/SideNavHeading.tsx :: interactive */
  .astryx-side-nav-heading__interactive {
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
  .astryx-side-nav-heading__interactive:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  @media (hover: hover) {
    .astryx-side-nav-heading__interactive:hover:where(:not(:disabled, [aria-disabled='true'])) {
      background-color: var(--color-overlay-hover);
    }
  }

  /* src/SideNav/SideNavHeading.tsx :: menuTrigger */
  .astryx-side-nav-heading__menu-trigger {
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
  .astryx-side-nav-heading__menu-trigger:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* src/SideNav/SideNavHeading.tsx :: interactiveCollapsed */
  .astryx-side-nav-heading__interactive-collapsed {
    background-color: transparent;
  }
  @media (hover: hover) {
    .astryx-side-nav-heading__interactive-collapsed:hover:where(:not(:disabled, [aria-disabled='true'])) {
      background-color: transparent;
    }
  }

  /* src/SideNav/SideNavHeading.tsx :: icon */
  .astryx-side-nav-heading__icon {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* src/SideNav/SideNavHeading.tsx :: textContainer */
  .astryx-side-nav-heading__text-container {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }

  /* src/SideNav/SideNavHeading.tsx :: superheading */
  .astryx-side-nav-heading__superheading {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    text-decoration: none;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* src/SideNav/SideNavHeading.tsx :: heading */
  .astryx-side-nav-heading__heading {
    font-size: var(--text-large-size);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-large-leading);
    color: var(--color-text-primary);
    text-decoration: none;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* src/SideNav/SideNavHeading.tsx :: headingCompact */
  .astryx-side-nav-heading__heading-compact {
    font-weight: var(--font-weight-semibold);
  }

  /* src/SideNav/SideNavHeading.tsx :: subheading */
  .astryx-side-nav-heading__subheading {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    text-decoration: none;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* src/SideNav/SideNavHeading.tsx :: headingRow */
  .astryx-side-nav-heading__heading-row {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
  }

  .astryx-side-nav-heading__link-line-text {
    display: inline-flex;
    max-width: 100%;
    align-items: center;
  }
  .astryx-side-nav-heading__link-line-label {
    min-width: 0;
  }

  /* src/SideNav/SideNavHeading.tsx :: headingLink */
  .astryx-side-nav-heading__heading-link {
    text-decoration: none;
    color: inherit;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* src/SideNav/SideNavHeading.tsx :: chevron */
  .astryx-side-nav-heading__chevron {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: var(--spacing-7);
    min-height: var(--spacing-7);
    color: var(--color-icon-secondary);
    font-size: inherit;
  }
  .astryx-side-nav-heading__chevron.astryx-icon,
  .astryx-side-nav-heading__chevron.astryx-icon__wrapper {
    font-size: inherit;
  }

  /* src/SideNav/SideNavHeading.tsx :: linkBesideEndContent */
  .astryx-side-nav-heading__link-beside-end-content {
    display: flex;
    align-items: center;
    align-self: stretch;
    gap: var(--spacing-2);
    flex-grow: 1;
    min-width: 0;
    text-decoration: none;
    color: inherit;
  }

  /* src/SideNav/SideNavHeading.tsx :: headerEndContent */
  .astryx-side-nav-heading__header-end-content {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    margin-inline-start: auto;
  }

  /* src/SideNav/SideNavHeading.tsx :: popoverContent */
  .astryx-side-nav-heading__popover-content {
    padding: var(--spacing-1);
    overflow: hidden;
  }

  /* src/SideNav/SideNavHeading.tsx :: popoverHeading */
  .astryx-side-nav-heading__popover-heading {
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
  .astryx-side-nav-heading__popover-heading:has(.astryx-nav-icon) {
    padding-inline-start: 0;
  }
  .astryx-side-nav-heading__popover-heading:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* src/SideNav/SideNavHeading.tsx :: popoverChevron */
  .astryx-side-nav-heading__popover-chevron {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: var(--spacing-7);
    min-height: var(--spacing-7);
    color: var(--color-icon-secondary);
    font-size: inherit;
    transform: rotate(180deg);
  }

  /* src/SideNav/SideNavHeading.tsx :: chevronGlyph */
  .astryx-side-nav-heading__chevron-glyph {
    font-size: inherit;
  }

  /* The outer layer owns the offset. Override its below-placement clearance
     without affecting the focusable surface or TopNav's fixed 8px inset. */
  .astryx-layer__root.astryx-layer__placement-below.astryx-layer__align-start.astryx-side-nav-heading__popover {
    min-width: anchor-size(width);
    margin-top: var(--spacing-1);
  }
  .astryx-layer__root.astryx-layer__placement-below.astryx-layer__align-start.astryx-side-nav-heading__popover-overlap {
    min-width: calc(anchor-size(width) + 2 * (var(--spacing-1) + var(--spacing-1)));
    margin-top: calc(-1 * anchor-size(height) - (var(--spacing-1) + var(--spacing-1)));
    margin-inline-start: calc(-1 * (var(--spacing-1) + var(--spacing-1)));
  }
}
</style>

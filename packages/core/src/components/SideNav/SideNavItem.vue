<template>
  <div v-if="!isRail || hasRailIcon" ref="rowEl" :class="rootClass" :style="rootStyle">
    <template v-if="isRail && hasChildren">
      <!-- 折叠 rail 子菜单 trigger（官方 SideNavItem.tsx 折叠分支）：
           aria-haspopup/expanded/controls 指向 Layer id；无 popovertarget —
           官方不走原生 invoker（light-dismiss 豁免由 showPopover({source}) 承担）。 -->
      <button
        :ref="setControlEl"
        type="button"
        v-bind="{...attrs, ...theme}"
        :class="[rowClass, railClass, attrs.class]"
        :aria-label="railLabel"
        aria-haspopup="dialog"
        :aria-expanded="railOpen"
        :aria-controls="railLayerId"
        data-astryx-pressable=""
        @click="railHover.triggerProps.onClick"
        @mouseenter="railHover.triggerProps.onMouseEnter"
        @mouseleave="railHover.triggerProps.onMouseLeave">
        <RowIcon />
      </button>
      <!-- 官方 bare usePopover 结构：外层定位 Layer（popoverGap 间隙类属于它，
           官方 render 级 xstyle）+ 内层 astryx-popover 表面盒（role=dialog +
           aria-modal + aria-label + tabindex=-1，无兜底关闭按钮）。bare 路径无
           viewport-fit / match-trigger / 入场动画 / 衬垫——那些是公共 Popover 的
           呈现附加。关闭仍挂载（keeps-mounted，官方 lazyMount:false 同语义）。 -->
      <Layer
        :id="railLayerId"
        :open="railOpen"
        mode="context"
        :anchor="controlEl"
        placement="end"
        alignment="start"
        :light-dismiss="true"
        :watches-outside-pans="watchOutsidePans"
        :dismiss-on-escape="true"
        :dismiss-on-outside-press="true"
        :trap-focus="true"
        :scroll-lock="false"
        :has-entrance-animation="false"
        keeps-mounted
        class="astryx-side-nav__popover-gap"
        @update:open="handleRailLayerOpenChange"
        @presented="handleRailPresented">
        <PopoverSurfaceBox
          :ref="setRailSurfaceEl"
          :open="railOpen"
          :label="submenuLabel"
          :has-close-button="false">
          <div
            :class="styleKey('popoverSurface')"
            @mouseenter="railHover.contentProps.onMouseEnter"
            @mouseleave="railHover.contentProps.onMouseLeave"
            @click="railHide">
            <div :class="styleKey('popoverHeader')">{{ label }}</div>
            <RailChildScope>
              <slot><RenderNode :node="children" /></slot>
            </RailChildScope>
          </div>
        </PopoverSurfaceBox>
      </Layer>
    </template>

    <template v-else-if="isRail">
      <component
        :is="controlTag"
        :ref="setControlEl"
        v-bind="{...attrs, ...theme}"
        :type="isLink ? undefined : 'button'"
        :href="isLink ? href : undefined"
        :class="[rowClass, railClass, attrs.class]"
        :aria-current="isSelected ? 'page' : undefined"
        :aria-disabled="isDisabled || undefined"
        :aria-label="railLabel"
        :aria-describedby="railDescription"
        data-astryx-pressable=""
        @click="handleClick">
        <RowIcon />
      </component>
      <Tooltip
        :id="tooltipId"
        :anchor="isDisabled ? rowEl : controlEl"
        :content="label"
        focus-trigger="always"
        placement="end" />
    </template>

    <template v-else>
      <div v-if="hasRowWrapper" v-bind="theme" :class="wrapperClass" data-astryx-pressable="">
        <component :is="controlTag" :ref="setControlEl" v-bind="primaryBindings" :class="splitActionClass" @click="handleClick">
          <RowContent />
        </component>
        <button
          v-if="hasIndependentToggle"
          type="button"
          :class="expandToggleClass"
          :aria-label="toggleLabel"
          :aria-expanded="!isItemCollapsed"
          :aria-controls="childrenId"
          data-astryx-pressable=""
          @click.stop.prevent="toggleItemCollapse">
          <Chevron />
        </button>
        <span v-if="hasActions" :class="styleKey('actions')">
          <SizeProvider value="sm">
            <slot name="actions"><RenderNode :node="actions" /></slot>
          </SizeProvider>
        </span>
      </div>
      <component
        v-else
        :is="controlTag"
        :ref="setControlEl"
        v-bind="{...primaryBindings, ...theme}"
        :class="[rowClass, attrs.class]"
        data-astryx-pressable=""
        @click="handleClick">
        <RowContent />
      </component>

      <div
        v-if="hasChildren"
        :id="childrenId"
        role="group"
        :aria-labelledby="childLabelId"
        :aria-hidden="isItemCollapsed"
        :inert="isItemCollapsed || undefined"
        :class="[styleKey('childrenCollapsible'), isItemCollapsed && styleKey('childrenCollapsed')]">
        <div :class="styleKey('childrenInner')">
          <span :id="childLabelId" hidden>{{ label }}</span>
          <NestedChildScope>
            <slot><RenderNode :node="children" /></slot>
          </NestedChildScope>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {
  computed, defineComponent, h, provide, ref, useAttrs, useId, useSlots, watch,
  type CSSProperties, type VNodeChild,
} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import {focusOutlineStyles} from '../../utils/focusOutline';
import {interactionOverlayStyles} from '../../utils/interactionOverlay';
import {isRenderableValue} from '../../utils/isRenderable';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/SideNav/SideNavItem.generated';
import {useCloseMobileDrawerOnActivate} from '../AppShell/useCloseMobileDrawerOnActivate';
import {Icon, renderIconSlot} from '../Icon';
import {Layer, resolveAnchor, useLayerId} from '../Layer';
import {watchOutsidePans} from '../Layer/outsidePanClaim';
import {RenderNode} from '../Layout/contexts';
import {useLinkComponent} from '../Link';
import PopoverSurfaceBox from '../Popover/PopoverSurfaceBox.vue';
import {
  getFocusableElements,
  isDisabledWithin,
  preferTabStops,
} from '../../composables/focusableSelector';
import {
  closestAlongFlatTree,
  containsAlongFlatTree,
  deepActiveElementFor,
} from '../../composables/flatTree';
import {activeElementFor} from '../../composables/nodeType';
import {useMenuHover} from '../DropdownMenu/useMenuHover';
import {SizeProvider} from '../SizeContext';
import {Tooltip} from '../Tooltip';
import {
  SideNavCollapseContext, SideNavItemDepthContext, useSideNavCollapse,
  useSideNavFocusTargets, useSideNavItemDepth, useSideNavRenderMode,
} from './sideNavContexts';
import type {SideNavItemProps} from './SideNavItem.types';
import {sideNavStyleKey as styleKey} from './sideNavStyles';

registerEnglishFallback(english);
defineOptions({name: 'SideNavItem', inheritAttrs: false});

const props = withDefaults(defineProps<SideNavItemProps>(), {
  isSelected: false,
  isDisabled: false,
  size: 'md',
  // boolean 联合类型会让 Vue 把缺省 prop 布尔转型为 false；官方缺省是
  // `undefined`，而 `undefined !== false` —— 有子条目的行缺省即可折叠。
  collapsible: undefined,
});

const attrs = useAttrs();
const slots = useSlots();
const t = useComponentTranslator();
const id = useId();
const tooltipId = useId();
const rowEl = ref<HTMLElement | null>(null);
const controlEl = ref<HTMLElement | null>(null);

const collapse = useSideNavCollapse();
const isRail = computed(() => collapse.value.isCollapsed);
const depth = useSideNavItemDepth();
const renderMode = useSideNavRenderMode();
const closeDrawer = useCloseMobileDrawerOnActivate(
  () => renderMode.value === 'drawer' || renderMode.value === 'drawer-content',
);

const LinkComponent = useLinkComponent(computed(() => props.as));
const isLink = computed(() => !!props.href && !props.isDisabled);
const controlTag = computed(() => isLink.value ? LinkComponent.value : 'button');
const hasRailIcon = computed(() => isRenderableValue(props.icon) || !!slots.icon);
const focusTargets = useSideNavFocusTargets();
watch([rowEl, hasRailIcon, () => depth.value], ([element, hasIcon, level], _previous, onCleanup) => {
  if (element != null && focusTargets != null) {
    onCleanup(focusTargets.registerRow(element, hasIcon && level === 0));
  }
}, {flush: 'post'});
const hasChildren = computed(() => isRenderableValue(props.children) || !!slots.default);
const hasActions = computed(() => isRenderableValue(props.actions) || !!slots.actions);
const hasEndContent = computed(() => isRenderableValue(props.endContent) || !!slots.endContent);

const collapseConfig = computed(() =>
  typeof props.collapsible === 'object' ? props.collapsible : undefined,
);
const uncontrolledCollapsed = ref(collapseConfig.value?.defaultIsCollapsed ?? false);
const isItemCollapsible = computed(() => hasChildren.value && props.collapsible !== false);
const isItemCollapsed = computed(() => isItemCollapsible.value &&
  (collapseConfig.value?.isCollapsed ?? uncontrolledCollapsed.value));
const hasIndependentToggle = computed(() => isItemCollapsible.value && (!!props.href || !!props.onClick));
const hasRowWrapper = computed(() => hasIndependentToggle.value || hasActions.value);
const childrenId = `${id}-children`;
const childLabelId = `${id}-label`;
const toggleLabel = computed(() => t(
  isItemCollapsed.value ? '@astryx.sideNavItem.expand' : '@astryx.sideNavItem.collapse',
  {label: props.label},
));

const railLabel = computed(() => {
  const label = attrs['aria-label'];
  return typeof label === 'string' && label.trim() ? label : props.label;
});
const railDescription = computed(() =>
  [attrs['aria-describedby'], tooltipId].filter(Boolean).join(' '),
);

const theme = computed(() => themeProps('side-nav-item', {
  size: props.size,
  selected: props.isSelected ? 'selected' : null,
  disabled: props.isDisabled ? 'disabled' : null,
}));
const rootClass = styleKey('SideNavItem.styles.root');
const rootStyle = computed(() => toStyle(props.xstyle));
// 官方 itemStyleArgs：navItemStyles.item + interactionOverlayStyles.backgroundColor
// + navItemStyles[size] + selected/disabled —— 行外观的共享部分（wrapper 行与普通行相同）。
const itemClasses = computed(() => cx(
  theme.value.class,
  'astryx-side-nav-item__item',
  interactionOverlayStyles.backgroundColor,
  `astryx-side-nav-item__item-${props.size}`,
  props.isSelected && 'astryx-side-nav-item__selected',
  props.isDisabled && 'astryx-side-nav-item__disabled',
));
// 普通行（行元素本身是控件）：官方 focusOutlineProps.focusVisible(...itemStyleArgs, rowIndent)。
const rowClass = computed(() => cx(
  itemClasses.value,
  focusOutlineStyles.focusVisible,
  depth.value > 0 && 'astryx-side-nav__indent',
));
// 行 wrapper：toggle-only 时官方不组合焦点环（rowProps）；有 actions 时是
// focusWithinFirstChild（环画在首个子控件上）。
const wrapperClass = computed(() => cx(
  itemClasses.value,
  hasActions.value && focusOutlineStyles.focusWithinFirstChild,
));
const railClass = computed(() => [
  styleKey('itemCollapsed'),
  props.size === 'sm' && styleKey('itemCollapsedSm'),
  props.size === 'lg' && styleKey('itemCollapsedLg'),
]);
// 官方 split-action 主控件：有 actions 时焦点环由 wrapper 代画（suppressed），
// 否则自带 focusVisible；缩进走 primary（不含行基础 padding）。
const splitActionClass = computed(() => [
  styleKey('splitAction'),
  hasActions.value ? focusOutlineStyles.suppressed : focusOutlineStyles.focusVisible,
  depth.value > 0 && 'astryx-side-nav__indent',
  attrs.class,
]);
// 官方独立折叠 toggle：focusOutlineProps.focusVisible(styles.expandToggle,
// interactionOverlayStyles.backgroundColor)。
const expandToggleClass = computed(() => [
  styleKey('expandToggle'),
  interactionOverlayStyles.backgroundColor,
  focusOutlineStyles.focusVisible,
]);

// 官方 indentStyles（src/SideNav/SideNavItem.tsx）：StyleX 动态样式编译为类规则
// `padding-inline-start: var(--x-paddingInlineStart)` + 元素内联变量。普通行（行即控件）
// 的步进含行基础 padding（sm/md），wrapper 行的 primary 只有纯步进（primary）。
const rowIndentStyle = computed<CSSProperties | undefined>(() => {
  if (depth.value <= 0) return undefined;
  const depthOffset = `${depth.value} * var(--spacing-6)`;
  const base = props.size === 'sm' ? 'var(--spacing-1)' : 'var(--spacing-2)';
  return {'--x-paddingInlineStart': `calc(${base} + ${depthOffset})`} as CSSProperties;
});
const primaryIndentStyle = computed<CSSProperties | undefined>(() => {
  if (depth.value <= 0) return undefined;
  return {'--x-paddingInlineStart': `calc(${depth.value} * var(--spacing-6))`} as CSSProperties;
});
const primaryBindings = computed(() => ({
  ...attrs,
  href: isLink.value ? props.href : undefined,
  type: isLink.value ? undefined : 'button',
  style: toStyle(
    hasRowWrapper.value ? primaryIndentStyle.value : rowIndentStyle.value,
    attrs.style as CSSProperties | undefined,
  ),
  'aria-current': props.isSelected ? 'page' : undefined,
  'aria-disabled': props.isDisabled || undefined,
  'aria-expanded': isItemCollapsible.value && !hasIndependentToggle.value
    ? !isItemCollapsed.value
    : undefined,
  'aria-controls': isItemCollapsible.value && !hasIndependentToggle.value ? childrenId : undefined,
}));

const RowIcon = defineComponent({
  setup: () => () => {
    const selected = props.isSelected ? slots.selectedIcon?.() ?? props.selectedIcon : undefined;
    const icon = isRenderableValue(selected) ? selected : slots.icon?.() ?? props.icon;
    if (!isRenderableValue(icon)) return null;
    const node = renderIconSlot(icon as Parameters<typeof renderIconSlot>[0], {
      size: 'sm',
      color: props.isSelected ? 'inherit' : props.isDisabled ? 'disabled' : 'secondary',
    });
    return isRail.value ? node : h('span', {class: styleKey('icon')}, [node]);
  },
});
const Chevron = defineComponent({
  setup: () => () => h(Icon, {
    icon: 'chevronDown',
    size: 'lg',
    color: 'inherit',
    class: [
      styleKey('expandChevron'),
      !hasIndependentToggle.value && styleKey('expandChevronInRow'),
      !isItemCollapsed.value && styleKey('expandChevronExpanded'),
    ],
  }),
});
const RowContent = defineComponent({
  setup: () => () => [
    h(RowIcon),
    h('span', {class: styleKey('label')}, props.label),
    hasEndContent.value
      ? h('span', {class: styleKey('SideNavItem.styles.endContent')},
          [slots.endContent?.() ?? (props.endContent as VNodeChild)])
      : null,
    isItemCollapsible.value && !hasIndependentToggle.value ? h(Chevron) : null,
  ],
});
const NestedChildScope = defineComponent({
  setup(_, {slots}) {
    provide(SideNavItemDepthContext, computed(() => depth.value + 1));
    return () => slots.default?.();
  },
});
const RailChildScope = defineComponent({
  setup(_, {slots}) {
    provide(SideNavCollapseContext, computed(() => ({
      isCollapsed: false, isCollapsible: false, toggle: () => {},
    })));
    provide(SideNavItemDepthContext, ref(0));
    return () => slots.default?.();
  },
});

function setControlEl(target: unknown): void {
  controlEl.value = resolveAnchor(target);
}
function toggleItemCollapse(): void {
  const config = collapseConfig.value;
  const next = !isItemCollapsed.value;
  if (config?.isCollapsed === undefined) uncontrolledCollapsed.value = next;
  config?.onCollapsedChange?.(next);
}
function handleClick(event: MouseEvent): void {
  if (props.isDisabled) {
    event.preventDefault();
    return;
  }
  if (!isRail.value && isItemCollapsible.value && !hasIndependentToggle.value) {
    event.preventDefault();
    toggleItemCollapse();
    return;
  }
  props.onClick?.(event);
  closeDrawer(event);
}

// ===== 折叠 rail 子菜单（官方 bare usePopover + useMenuHover 指针半边） =====
// 官方事实来源（SideNavItem.tsx 681-754）：
// - useMenuHover({clickGuardMs: 0, ownsFocus: false})：hover 打开跳过自动聚焦，
//   点击/键盘打开由 usePopover 聚焦首个内容控件；每次点击都切换（无确认窗口）；
// - 官方不接 menuRef/flyoutRef、不设 triggerEl、不绑 contentProps.onKeyDown：
//   浮层是「链接组成的焦点陷阱 dialog」，箭头键留给浏览器/陷阱，useListFocus
//   接上反而会吞键；安全三角因此关闭，mouseleave 只走 200ms  hide 延迟。
// - isEnabled 官方为 `isCollapsed && hasChildren`（禁用项的折叠父级仍开浮层，
//   与官方一致——禁用视觉在，交互不屏蔽）。
const railLayerId = useLayerId();
const railOpen = ref(false);
const railAutoFocus = ref(true);
const railSurfaceEl = ref<HTMLDivElement | null>(null);
const submenuLabel = computed(() => t('@astryx.sideNavItem.submenuLabel', {label: props.label}));

const railHover = useMenuHover(() => ({
  show: options => {
    railAutoFocus.value = options?.skipAutoFocus !== true;
    railOpen.value = true;
  },
  hide: () => {
    railOpen.value = false;
  },
  isOpen: railOpen.value,
  isEnabled: isRail.value && hasChildren.value,
  clickGuardMs: 0,
  ownsFocus: false,
}));

function railHide(): void {
  railOpen.value = false;
}

function handleRailLayerOpenChange(next: boolean): void {
  // 层的原生关闭（light dismiss / Escape / 栈驱逐）同步回状态；层的显示由本组件驱动。
  railOpen.value = next;
}

function setRailSurfaceEl(instance: unknown): void {
  const box = instance as {el?: HTMLDivElement | null; $el?: HTMLDivElement} | null;
  railSurfaceEl.value = box?.el ?? box?.$el ?? null;
}

// 官方 usePopover 的初始聚焦（usePopover.tsx focusFirstContentControl +
// focusInitialTarget）：优先 Tab 停靠点序，跳过兜底关闭按钮与禁用控件；
// 无可聚焦控件时聚焦表面本身（role=dialog、tabindex=-1）。keeps-mounted 使
// 内容在首次打开前已挂载，presented 一次到位，无需官方的 rAF 补帧。
function attemptFocus(element: HTMLElement): boolean {
  try {
    element.focus();
  } catch {
    return false;
  }
  return activeElementFor(element) === element;
}

function focusRailContentControl(surface: HTMLElement): boolean {
  const ownLayer = closestAlongFlatTree(surface, '[data-astryx-layer-root]');
  const candidates = preferTabStops(getFocusableElements(surface).filter(element =>
    closestAlongFlatTree(element, '[data-astryx-layer-root]') === ownLayer &&
    !closestAlongFlatTree(element, '[data-astryx-popover-fallback-close]') &&
    !isDisabledWithin(element, surface),
  ));
  return candidates.some(attemptFocus);
}

function handleRailPresented(): void {
  if (!railOpen.value || !railAutoFocus.value) return;
  const surface = railSurfaceEl.value;
  if (!surface) return;
  // 焦点已在表面内（打开事件里用户/调用方主动放入）则不移动。
  const active = deepActiveElementFor(surface);
  if (active !== surface && containsAlongFlatTree(surface, active)) return;
  if (focusRailContentControl(surface)) return;
  attemptFocus(surface);
}

defineExpose({el: controlEl});
</script>

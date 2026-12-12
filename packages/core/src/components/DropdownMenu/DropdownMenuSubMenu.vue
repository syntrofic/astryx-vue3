<template>
  <MenuRow
    v-bind="attrs"
    :id="triggerId"
    ref="rowComponent"
    role="menuitem"
    :label="label"
    :description="description"
    :is-disabled="isDisabled"
    :size="menuSize"
    :aria-haspopup="hasRegions ? 'dialog' : 'menu'"
    :aria-expanded="isOpen"
    :aria-controls="isOpen ? (hasRegions ? frameId : contentId) : undefined"
    :data-testid="dataTestid"
    :class="
      cx(
        className,
        'astryx-dropdown-menu-item--sized',
        isOpen && 'astryx-dropdown-menu-item--open',
      )
    "
    :xstyle="xstyle"
    :onSelect="handleRowSelect"
    @keydown="handleRowKeyDown"
    @mouseenter="hover.triggerProps.onMouseEnter"
    @mouseleave="hover.triggerProps.onMouseLeave">
    <template v-if="icon != null" #start-content>
      <MenuIcon :icon="icon" color="secondary" />
    </template>
    <template v-if="hasNodeLabel" #label>
      <span :id="labelId" ref="labelNode"><slot name="label"><LabelContent /></slot></span>
    </template>
    <template v-if="$slots.description" #description><slot name="description" /></template>
    <template #end-content>
      <span class="astryx-dropdown-menu-item__caret">
        <Spinner v-if="hasSpinner" size="sm" aria-hidden="true" />
        <Icon
          v-else
          icon="chevronRight"
          size="sm"
          color="secondary"
          class="astryx-dropdown-menu-indicator-icon" />
      </span>
    </template>
  </MenuRow>
  <Teleport v-if="isDrillIn && isOpen && drillHost" :to="drillHost">
    <MenuSurfaceProvider :context="submenuContext" :root-open="nestedOpen" :surface="rootSurface" :descendant-tab="handleDescendantTab">
      <div
        v-if="hasRegions"
        :id="frameId"
        role="dialog"
        aria-modal="true"
        :aria-label="stringLabel"
        :aria-labelledby="viewLabelledBy"
        data-astryx-submenu-regions="view"
        :style="drillViewStyle"
        :class="drillViewClass"
        :hidden="!isTopView"
        :inert="!isTopView || undefined">
        <div
          v-if="hasHeader"
          ref="headerEl"
          class="astryx-dropdown-menu-submenu__region"
          @keydown="handleRegionKeyDown">
          <slot name="header"><HeaderContent /></slot>
        </div>
        <div
          :id="contentId"
          ref="menuEl"
          role="menu"
          tabindex="0"
          :aria-label="stringLabel"
          :aria-labelledby="viewLabelledBy"
          :data-testid="menuDataTestId"
          v-bind="{...menuPress.menuProps, ...surfaceOwnerAttrs}"
          class="astryx-dropdown-menu-submenu__menu astryx-dropdown-menu-submenu__region-menu"
          :class="regionMenuStateClass"
          @keydown="handleContentKeyDown"
          @focus="handleMenuFocus"
          @blur="handleMenuBlur">
          <MenuRow :label="backLabel" :size="menuSize" :onSelect="goBack">
            <template #start-content>
              <Icon icon="chevronLeft" size="sm" color="secondary" class="astryx-dropdown-menu-submenu__back-icon" />
            </template>
          </MenuRow>
          <slot />
        </div>
        <div
          v-if="hasFooter"
          ref="footerEl"
          class="astryx-dropdown-menu-submenu__region"
          @keydown="handleRegionKeyDown">
          <slot name="footer"><FooterContent /></slot>
        </div>
      </div>
      <div
        v-else
        :id="contentId"
        ref="menuEl"
        role="menu"
        tabindex="-1"
        :aria-label="stringLabel"
        :aria-labelledby="viewLabelledBy"
        :hidden="!isTopView"
        :inert="!isTopView || undefined"
        :data-testid="menuDataTestId"
        v-bind="menuPress.menuProps"
        :class="drillListClass"
        @keydown="handleContentKeyDown">
        <MenuRow :label="backLabel" :size="menuSize" :onSelect="goBack">
          <template #start-content>
            <Icon icon="chevronLeft" size="sm" color="secondary" class="astryx-dropdown-menu-submenu__back-icon" />
          </template>
        </MenuRow>
        <slot />
      </div>
    </MenuSurfaceProvider>
  </Teleport>
  <Teleport v-if="!isDrillIn" :to="flyoutHost ?? 'body'" :disabled="flyoutHost == null">
  <Layer
    :teleport-to="flyoutHost ? null : undefined"
    :open="isOpen"
    :class="flyoutLayerClass"
    :xstyle="flyoutLayerStyle"
    mode="context"
    :anchor="rowEl"
    placement="end"
    alignment="start"
    offset="var(--spacing-1)"
    :light-dismiss="false"
    :dismiss-on-escape="true"
    :dismiss-on-outside-press="false"
    @presented="flyoutPresented = true"
    @mouseenter="handleFrameMouseEnter"
    @mouseleave="hover.contentProps.onMouseLeave"
    @update:open="handleLayerOpenChange">
    <MenuSurfaceProvider :context="submenuContext" :root-open="nestedOpen" :surface="rootSurface" :descendant-tab="handleDescendantTab">
    <div
      v-if="hasRegions"
      :id="frameId"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="triggerId"
      data-astryx-submenu-regions="flyout"
      class="astryx-dropdown-menu astryx-dropdown-menu-submenu__frame"
      @pointerenter="pendingFocusLeave = false"
      v-bind="menuTheme">
      <div
        v-if="hasHeader"
        ref="headerEl"
        class="astryx-dropdown-menu-submenu__region"
        @keydown="handleRegionKeyDown">
        <slot name="header"><HeaderContent /></slot>
      </div>
      <div
        :id="contentId"
        ref="menuEl"
        v-bind="{...menuPress.menuProps, ...surfaceOwnerAttrs}"
        role="menu"
        :tabindex="0"
        :aria-labelledby="triggerId"
        :data-testid="menuDataTestId"
        class="astryx-dropdown-menu-submenu__menu astryx-dropdown-menu-submenu__region-menu astryx-dropdown-menu__flyout-menu"
        :class="regionMenuStateClass"
        @keydown="handleContentKeyDown"
        @focus="handleMenuFocus"
        @blur="handleMenuBlur">
        <slot />
      </div>
      <div
        v-if="hasFooter"
        ref="footerEl"
        class="astryx-dropdown-menu-submenu__region"
        @keydown="handleRegionKeyDown">
        <slot name="footer"><FooterContent /></slot>
      </div>
    </div>
    <div
      v-else
      :id="contentId"
      ref="menuEl"
      role="menu"
      :tabindex="hasOverflow ? 0 : -1"
      :aria-labelledby="triggerId"
      :data-testid="menuDataTestId"
      class="astryx-dropdown-menu astryx-dropdown-menu__flyout astryx-dropdown-menu-submenu__menu"
      :class="{'astryx-dropdown-menu__scrollable': hasOverflow}"
      v-bind="{...menuTheme, ...menuPress.menuProps}"
      @keydown="handleContentKeyDown">
      <slot />
    </div>
    </MenuSurfaceProvider>
  </Layer>
  </Teleport>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/DropdownMenuSubMenu.tsx（1480 行）

/**
 * @file DropdownMenuSubMenu.vue
 * @input icon / label / description / isDisabled / hasSpinner / menuWidth /
 *   onOpenChange / presentation / delay / hideDelay / header / footer / 插槽
 * @output 一个菜单行（role="menuitem" + aria-haspopup/expanded/controls），
 *   展开自己的子级 flyout（role="menu"）
 * @position DropdownMenu 子组件；复用 Layer 的定位与关闭栈。
 *
 * 键盘（对齐官方）：
 * - ArrowRight（RTL 为 ArrowLeft）、Enter、Space：打开并聚焦第一个可激活行
 *   （stopPropagation，避免父级菜单同时处理 Enter）；
 * - 打开后 ArrowLeft（RTL 为 ArrowRight）：关闭本层并把焦点还给 trigger 行；
 * - flyout 内 Escape：只关闭本层（APG：Escape 收拢当前层）；
 * - Tab：逐层关闭并离开（不 preventDefault）；
 * - 行内 Enter/Space：合成 click 激活（复用父级的 activateMenuItem 语义）；
 * - hover：delay 后打开、hideDelay 后关闭。
 *
 * 已登记偏差（docs/parity/DropdownMenuSubMenu.md）：
 * - flyout 用 Layer（portal 到最近安全宿主）而不是官方内联 `popover="manual"`；
 *   键盘/ARIA/关闭行为一致，DOM 宿主位置不同（SSR 都只输出惰性 `<template>`）；
 */

import {cutTextDirection, cutTextProps, isolatedText} from '../../utils/textDirection';
import {getDataTestId} from '../../utils/getDataTestId';
import {
  computed,
  h,
  inject,
  nextTick,
  ref,
  useAttrs,
  useSlots,
  useId,
  watch,
  type CSSProperties,
} from 'vue';
import {Icon} from '../Icon';
import {Layer, LAYER_VIEWPORT_INSET, useLayerDepth, useLayerId} from '../Layer';
import {useLayerDismissalStack} from '../Layer/useLayerDismissal';
import {useBusyAnnouncement} from '../../composables/useBusyAnnouncement';
import {useDevWarning} from '../../composables/useDevWarning';
import {Spinner} from '../Spinner';
import {cx, focusOutlineStyles, isRenderable, themeProps} from '../../utils';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import type {FunctionalComponent} from 'vue';
import english from '../../i18n/generated-english/DropdownMenu/DropdownMenu.generated';
import {activateMenuItem, MENU_ITEM_ROLES, MENU_ITEM_SELECTOR} from './menuItemRoles';
import {moveRegionsTab} from './menuRegionStops';
import {DropdownMenuDescendantTabKey, DropdownMenuSurfaceKey, useDropdownMenuContext, useDropdownMenuRootOpen} from './menuContext';
import MenuSurfaceProvider from './MenuSurfaceProvider';
import {useMenuKeyboard} from './useMenuKeyboard';
import {useMenuHover} from './useMenuHover';
import {useMenuOverflow} from './useMenuOverflow';
import {resolveMenuWidth} from './menuWidth';
import {isMenuPressActivation, MENU_PRESS_SURFACE_ATTR, useMenuPress} from '../../composables/useMenuPress';
import {visibleText} from '../../composables/useCutTextOnKeyboardFocus';
import {closestAlongFlatTree, containsAlongFlatTree, deepActiveElementFor} from '../../composables/flatTree';
import {isDocument, isHTMLElement, isShadowRoot} from '../../composables/nodeType';
import {getInteractionModality} from '../../utils/interactionModality';
import {isImeKeyEvent} from '../../composables/platform';
import type {DropdownMenuSubMenuProps} from './DropdownMenuSubMenu.types';
import type {DropdownMenuContextValue} from './menuContext';
import MenuRow from './MenuRow.vue';
import MenuIcon from './MenuIcon';
import type {MenuRowSelectOptions} from './MenuRow.types';

registerEnglishFallback({...english, '@astryx.dropdownMenu.backTo': 'Back to {parent}'});
defineOptions({name: 'AstryxDropdownMenuSubMenu', inheritAttrs: false});

const props = withDefaults(defineProps<DropdownMenuSubMenuProps>(), {
  description: undefined,
  header: undefined,
  footer: undefined,
  isDisabled: false,
  hasSpinner: false,
  presentation: 'adaptive',
  delay: 150,
  hideDelay: 200,
});

const emit = defineEmits<{
  (e: 'openChange', isOpen: boolean): void;
}>();
const attrs = useAttrs();

const resolvedMenuWidth = computed(() => props.menuWidth ? resolveMenuWidth(props.menuWidth) : null);
/**
 * 官方 flyoutStyles.popoverCustomWidth/popoverCustomIntrinsicWidth：
 * 宽度值只作为私有 CSS 变量内联，尺寸声明由消费类读取（ADR-4）。
 */
const flyoutLayerClass = computed(() =>
  cx(
    'astryx-dropdown-menu-submenu__viewport',
    resolvedMenuWidth.value == null && 'astryx-dropdown-menu-submenu__viewport--default-width',
    resolvedMenuWidth.value?.property === 'minWidth' && 'astryx-dropdown-menu__custom-width',
    resolvedMenuWidth.value?.property === 'inlineSize' && 'astryx-dropdown-menu__custom-intrinsic-width',
  ),
);
const flyoutLayerStyle = computed<CSSProperties | undefined>(() => {
  const width = resolvedMenuWidth.value;
  if (width == null) return undefined;
  const variable = width.property === 'inlineSize'
    ? '--astryx-dropdown-menu-custom-intrinsic-width'
    : '--astryx-dropdown-menu-custom-width';
  return {[variable]: String(width.value)} as CSSProperties;
});

const parentCtx = useDropdownMenuContext();
const parentDescendantTab = inject(DropdownMenuDescendantTabKey, null);
const slots = useSlots();
const t = useComponentTranslator();
const rootOpen = useDropdownMenuRootOpen();
const rootSurface = inject(DropdownMenuSurfaceKey, null);
const menuSize = computed(() => parentCtx?.menuSize ?? 'md');
const dataTestid = computed(() => getDataTestId(props));
const generatedTriggerId = useLayerId();
const triggerId = computed(() => props.id ?? generatedTriggerId);
const contentId = useLayerId();
const frameId = useId();
const labelId = useId();
const labelNode = ref<HTMLElement | null>(null);
const nodeLabelText = ref<string>();
const stringLabel = computed(() => slots.label == null && typeof props.label === 'string' ? props.label : undefined);
const hasNodeLabel = computed(() => slots.label != null || (stringLabel.value == null && isRenderable(props.label)));
const viewLabelledBy = computed(() => stringLabel.value != null ? undefined : hasNodeLabel.value ? labelId : triggerId.value);
const LabelContent: FunctionalComponent = () => props.label;

const rowComponent = ref<InstanceType<typeof MenuRow> | null>(null);
/** trigger 行的根元素（Layer 的锚点）。 */
const rowEl = computed<HTMLElement | null>(() => {
  return rowComponent.value?.el ?? null;
});
defineExpose({el: rowEl});
useBusyAnnouncement(() => props.hasSpinner && rootOpen(), () => t('@astryx.spinner.loading'), rowEl);
const menuEl = ref<HTMLElement | null>(null);
const headerEl = ref<HTMLElement | null>(null);
const footerEl = ref<HTMLElement | null>(null);
const flyoutOpen = ref(false);
const flyoutPresented = ref(false);
const focusRequested = ref<'first' | 'container' | null>(null);
const pendingFocusLeave = ref(false);
const isMenuKeyboardFocused = ref(false);
const activeDrillIn = computed(() => {
  const drillIn = parentCtx?.drillIn;
  return drillIn && (
    props.presentation === 'drill-in' ||
    (props.presentation === 'adaptive' && drillIn.isCompactTouch)
  ) ? drillIn : null;
});
const isDrillIn = computed(() => activeDrillIn.value !== null);
const isOpen = computed(() =>
  isDrillIn.value ? activeDrillIn.value?.viewStack.includes(contentId) === true : flyoutOpen.value,
);
const isTopView = computed(() => activeDrillIn.value?.viewStack.at(-1) === contentId);
const backLabel = computed(() => {
  const parent = parentCtx?.menuLabel;
  if (parent == null) return t('@astryx.dropdownMenu.back');
  const slot = '\u0000';
  const template = t('@astryx.dropdownMenu.backTo', {parent: slot});
  if (!template.includes(slot)) return template;
  const [before = '', after = ''] = template.split(slot);
  const {dir, class: align} = cutTextProps(before + parent + after);
  return h('span', {dir, class: cx('astryx-dropdown-menu-submenu__back-label', align)}, [
    before, isolatedText(parent, undefined, cutTextDirection(parent)), after,
  ]);
});
const hasHeader = computed(() => isRenderable(props.header) || slots.header != null);
const hasFooter = computed(() => isRenderable(props.footer) || slots.footer != null);
const wantsRegions = computed(() => hasHeader.value || hasFooter.value);
const hasRegions = computed(() => wantsRegions.value && rootSurface != null);
useDevWarning('DropdownMenuSubMenu', 'Header and footer require a DropdownMenu surface host.',
  () => wantsRegions.value && rootSurface == null);
watch(isOpen, open => emit('openChange', open), {flush: 'sync'});

const nestedOpen = () => rootOpen() && isOpen.value;
const flyoutHost = computed(() => hasRegions.value ? rootSurface?.getElement() ?? null : null);
const drillHost = computed(() => flyoutHost.value ?? activeDrillIn.value?.host ?? null);
/** 官方 dynamicRegionStyles.viewMaxHeight：钻入视图同样走类 + 内联变量。 */
const drillViewMaxHeightExpression = computed<string | null>(() =>
  hasRegions.value && rootSurface?.menuMaxHeight
    ? `min(${rootSurface.menuMaxHeight}, ${LAYER_VIEWPORT_INSET.maxBlockSize})`
    : null,
);
const drillViewClass = computed(() =>
  cx(
    'astryx-dropdown-menu-submenu__drill-view',
    drillViewMaxHeightExpression.value != null && 'astryx-dropdown-menu-submenu__view-max-height',
    !isTopView.value && 'astryx-dropdown-menu-submenu__hidden',
  ),
);
const drillViewStyle = computed<CSSProperties | undefined>(() =>
  drillViewMaxHeightExpression.value == null
    ? undefined
    : ({'--astryx-dropdown-menu-menu-max-height': String(drillViewMaxHeightExpression.value)} as CSSProperties),
);
/** 官方 drillInStyles.list + drillInStyles.hidden（无 header/footer 的钻入列表）。 */
const drillListClass = computed(() =>
  cx(
    'astryx-dropdown-menu-submenu__drill-list',
    !isTopView.value && 'astryx-dropdown-menu-submenu__hidden',
  ),
);
/**
 * 官方 regionStyles.menu 后的状态组合：溢出时 scrollable + pan-y（本仓库的
 * dropdown-menu__scrollable 同时携带两者），容纳时 touchPinchZoom；键盘落到
 * 菜单容器自身时补 focusVisible。
 */
const regionMenuStateClass = computed(() =>
  cx(
    hasOverflow.value
      ? 'astryx-dropdown-menu__scrollable'
      : 'astryx-dropdown-menu-submenu__touch-fit',
    isMenuKeyboardFocused.value && focusOutlineStyles.focusVisible,
  ),
);
const surfaceOwnerAttrs = computed(() =>
  hasRegions.value && rootSurface ? {[MENU_PRESS_SURFACE_ATTR]: rootSurface.ownerId} : {},
);
const menuTheme = computed(() => themeProps('dropdown-menu', {presentation: 'popover'}));

/**
 * 子层重新提供菜单上下文：选中任意叶子行必须关闭整条栈（官方同）。
 * 本层先关掉 flyout（不抢回焦点），再向上调用父级的 closeMenu。
 */
const submenuContext: DropdownMenuContextValue = {
  drillIn: parentCtx?.drillIn,
  get menuSize() {
    return menuSize.value;
  },
  closeMenu: () => {
    closeFlyout({focusTrigger: false});
    parentCtx?.closeMenu();
  },
  get menuLabel() {
    return stringLabel.value ?? nodeLabelText.value;
  },
};

const keyboard = useMenuKeyboard({
  container: menuEl,
  reachesDisabledItems: true,
  hasPaging: true,
  onEscape: () => {
    // 只关闭本层并把焦点还给 trigger 行（父菜单保持打开）。
    closeFlyout({focusTrigger: true});
  },
});

function focusRow(): void {
  rowEl.value?.focus?.({preventScroll: true});
}

/** 官方 handleMenuFocus/handleMenuBlur：区域型菜单本身是一个 Tab stop。 */
function handleMenuFocus(event: FocusEvent): void {
  if (hasRegions.value && event.target === event.currentTarget) {
    isMenuKeyboardFocused.value =
      getInteractionModality(event.currentTarget as HTMLElement) === 'keyboard';
  }
}

function handleMenuBlur(event: FocusEvent): void {
  if (hasRegions.value && event.target === event.currentTarget) {
    isMenuKeyboardFocused.value = false;
  }
}

watch(isOpen, open => {
  if (!open) {
    focusRequested.value = null;
    flyoutPresented.value = false;
    pendingFocusLeave.value = false;
    isMenuKeyboardFocused.value = false;
  }
}, {flush: 'sync'});

const canFocusMenu = computed(() => isOpen.value && (isDrillIn.value ? isTopView.value : flyoutPresented.value));
watch([menuEl, canFocusMenu, focusRequested], ([menu, canFocus, requested], _, onCleanup) => {
  if (!menu || !canFocus || !requested) return;
  let cancelled = false;
  const focus = () => {
    if (cancelled || !canFocusMenu.value || !focusRequested.value || menuEl.value !== menu) return;
    focusRequested.value = null;
    if (requested === 'container') {
      menu.focus({preventScroll: true});
      return;
    }
    if (isDrillIn.value) {
      const rows = keyboard.getRows();
      const first = rows.find((row, index) => index > 0 && row.getAttribute('aria-disabled') !== 'true') ?? rows[0];
      (first ?? menu).focus({preventScroll: true});
      return;
    }
    if (!keyboard.focusFirst()) menu.focus({preventScroll: true});
  };
  // 官方在 open() 里同步落焦（flyout 常驻、showPopover 同步）。Vue 必须等层
  // 渲染并 present，但整条链都是 microtask：渲染 flush → Layer post watcher
  // showPopover → presented → 本 watcher。微任务检查点在当前输入事件 task 之后、
  // 下一个 task 之前完全排空，因此只要不再额外延迟到下一帧，焦点一定先于任何
  // 后续键入落下。此前用 requestAnimationFrame 多等一帧：CDP 可信键入（如
  // 验收探针的 ArrowLeft）若在该帧渲染步骤之前到达，会先于焦点分派——命中
  // trigger 行而非 flyout，close 键就此丢失（webkit 实测间歇复现）。
  void nextTick(() => {
    if (!cancelled) focus();
  });
  onCleanup(() => {
    cancelled = true;
  });
}, {flush: 'post'});

function openFlyout(options: {focusFirst: boolean}): void {
  if (props.isDisabled || !rootOpen()) return;
  const drillIn = activeDrillIn.value;
  if (drillIn) {
    nodeLabelText.value = labelNode.value ? visibleText(labelNode.value) || undefined : undefined;
    focusRequested.value = options.focusFirst ? 'first' : 'container';
    drillIn.push(contentId);
  } else {
    flyoutOpen.value = true;
    if (options.focusFirst) focusRequested.value = 'first';
  }
}

function closeFlyout(options: {focusTrigger: boolean}): void {
  if (!isOpen.value) return;
  if (isDrillIn.value) {
    if (isTopView.value) activeDrillIn.value?.pop();
    if (options.focusTrigger) void nextTick(focusRow);
  } else {
    flyoutOpen.value = false;
    if (options.focusTrigger) focusRow();
  }
}

function goBack(): void {
  closeFlyout({focusTrigger: true});
}

useLayerDismissalStack({
  isActive: isTopView,
  depth: useLayerDepth() + 1,
  getContainer: () => menuEl.value,
  onDismiss: goBack,
});

function handleRowSelect(event: MouseEvent, _options: MenuRowSelectOptions): void {
  void _options;
  if (props.isDisabled) return;
  if (isDrillIn.value) {
    openFlyout({focusFirst: event.detail === 0 && !isMenuPressActivation()});
  } else if (isOpen.value) {
    if (hover.confirmHoverOpen()) focusRequested.value = 'first';
    else closeFlyout({focusTrigger: true});
  } else {
    openFlyout({focusFirst: true});
  }
  if (!event.defaultPrevented) props.onClick?.(event);
}

function isRightToLeft(element: HTMLElement | null): boolean {
  return element?.ownerDocument.defaultView?.getComputedStyle(element).direction === 'rtl';
}

/** 官方 handleTriggerKeyDown：打开键（RTL 感知）。 */
function handleRowKeyDown(event: KeyboardEvent): void {
  const openKey = isRightToLeft(rowEl.value) ? 'ArrowLeft' : 'ArrowRight';
  if (!props.isDisabled && (event.key === openKey || event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    // trigger 行是父菜单的直接子元素（不是内嵌 role="menu"），父级的 key 处理
    // 会再次处理这个事件（例如 Enter 同时点当前行）——在这里终结。
    event.stopPropagation();
    openFlyout({focusFirst: true});
  }
  if (!event.defaultPrevented) props.onKeyDown?.(event);
}

function handleTab(event: KeyboardEvent, fromFlyout: boolean): void {
  if (hasRegions.value) {
    moveRegionsTab(event, menuEl.value, headerEl.value, footerEl.value, fromFlyout);
    return;
  }
  closeFlyout({focusTrigger: false});
  if (parentDescendantTab) {
    event.stopPropagation();
    parentDescendantTab(event);
  }
}

function handleDescendantTab(event: KeyboardEvent): void {
  handleTab(event, true);
}

/** Handle the keys that belong to this menu level. */
function handleContentKeyDown(event: KeyboardEvent): void {
  if (event.defaultPrevented) return;
  if (event.key === 'Tab') {
    if (!event.ctrlKey && !event.metaKey && !event.altKey) handleTab(event, !keyboard.ownsEvent(event));
    return;
  }
  if (!keyboard.ownsEvent(event)) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    closeFlyout({focusTrigger: true});
    return;
  }
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    if (event.repeat) return;
    const focused = deepActiveElementFor(menuEl.value);
    if (isHTMLElement(focused) && MENU_ITEM_ROLES.has(focused.getAttribute('role') ?? '')) {
      activateMenuItem(focused, event);
    }
    return;
  }
  const closeKey = isRightToLeft(menuEl.value) ? 'ArrowRight' : 'ArrowLeft';
  if (event.key === closeKey) {
    event.preventDefault();
    closeFlyout({focusTrigger: true});
    return;
  }
  keyboard.onKeyDown(event);
}

function currentFrame(): HTMLElement | null {
  return menuEl.value?.closest<HTMLElement>('[data-astryx-submenu-regions]') ?? null;
}
function handleFrameMouseEnter(): void {
  pendingFocusLeave.value = false;
  hover.contentProps.onMouseEnter();
}

function hasFrameFocus(frame: HTMLElement): boolean {
  const checked = new Set<Element>();
  let focused = deepActiveElementFor(frame);
  while (focused) {
    if (containsAlongFlatTree(frame, focused)) return true;
    const child = closestAlongFlatTree(focused, '.astryx-dropdown-menu-submenu__menu[role="menu"], [data-astryx-submenu-regions="flyout"]');
    if (!child || checked.has(child)) return false;
    checked.add(child);
    const triggerId = child.getAttribute('aria-labelledby');
    const root = child.getRootNode();
    focused = triggerId && (isDocument(root) || isShadowRoot(root)) ? root.getElementById(triggerId) : null;
  }
  return false;
}

watch(pendingFocusLeave, (pending, _previous, cleanup) => {
  const frame = currentFrame();
  const doc = frame?.ownerDocument;
  const view = doc?.defaultView;
  if (!pending || !frame || !doc || !view) return;
  let timer: number | undefined;
  const checkAfterFocusMove = () => {
    if (timer !== undefined) return;
    timer = view.setTimeout(() => {
      timer = undefined;
      if (rowEl.value?.isConnected && !hasFrameFocus(frame)) closeFlyout({focusTrigger: false});
    }, 0);
  };
  doc.addEventListener('focusout', checkAfterFocusMove, true);
  cleanup(() => {
    doc.removeEventListener('focusout', checkAfterFocusMove, true);
    if (timer !== undefined) view.clearTimeout(timer);
  });
}, {flush: 'sync'});

function handleRegionKeyDown(event: KeyboardEvent): void {
  if (!hasRegions.value || event.defaultPrevented) return;
  if (event.key === 'Tab') {
    moveRegionsTab(event, menuEl.value, headerEl.value, footerEl.value);
    return;
  }
  if (event.key === 'Escape' && !isImeKeyEvent(event)) {
    event.preventDefault();
    event.stopPropagation();
    goBack();
  }
}

const hoverSurface = computed(() => hasRegions.value ? currentFrame() : menuEl.value);
const hover = useMenuHover(() => ({
  show: () => openFlyout({focusFirst: false}),
  hide: () => {
    const frame = currentFrame();
    if (hasRegions.value && frame && hasFrameFocus(frame)) pendingFocusLeave.value = true;
    else closeFlyout({focusTrigger: false});
  },
  isOpen: isOpen.value,
  isEnabled: !props.isDisabled && rootOpen() && !isDrillIn.value,
  showDelay: props.delay,
  hideDelay: props.hideDelay,
  flyoutRef: hoverSurface,
  ownsFocus: false,
}));
// 官方：无 header/footer 的钻入列表随根菜单滚动，不作自己的溢出测量；
// 只有 flyout 或带区域的钻入视图（行在 header/footer 之间滚动）才测量。
const hasOverflow = useMenuOverflow(
  menuEl,
  () => props.label,
  () => isOpen.value && (!isDrillIn.value || hasRegions.value),
);
const HeaderContent: FunctionalComponent = () => props.header;
const FooterContent: FunctionalComponent = () => props.footer;
const menuPress = useMenuPress(() => ({
  menuRef: menuEl,
  itemSelector: MENU_ITEM_SELECTOR,
  isEnabled: isOpen.value && (!isDrillIn.value || isTopView.value),
  onDismiss: submenuContext.closeMenu,
}));
watch(rootOpen, open => {
  if (!open) closeFlyout({focusTrigger: false});
}, {flush: 'sync'});

/** Layer 自身关闭（Escape / 外部按下 / 命令式）同步回状态。 */
function handleLayerOpenChange(next: boolean): void {
  if (!isDrillIn.value) flyoutOpen.value = next;
}
</script>

<style>
@layer astryx-base {
  .astryx-dropdown-menu-submenu__back-label {
    display: block;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* 官方 drillInStyles.list：无 header/footer 的钻入列表不占用自己的表面、
     阴影或高度上限；它住进父菜单的盒子里并随父菜单滚动。 */
  .astryx-dropdown-menu-submenu__drill-list {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0-5);
    outline: none;
    -webkit-touch-callout: none;
    user-select: none;
  }

  /* 官方 regionStyles.frame 的钻入视图分支：只提供列框、块轴上限和菜单
     圆角变量；背景/阴影仍归根菜单表面（flyoutSurface 不组合到这里）。 */
  .astryx-dropdown-menu-submenu__drill-view {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    max-height: min(300px, min(calc(100vh - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-block-start, 0px) - var(--astryx-layer-inset-block-end, 0px)), var(--_layer-keyboard-max-block-size, 100vh)));
    max-height: min(300px, min(calc(100dvb - calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))), var(--_layer-keyboard-max-block-size, 100dvb)));
    --_dropdown-menu-radius: var(--radius-container);
    --_dropdown-menu-padding: var(--spacing-1);
    border-radius: var(--_dropdown-menu-radius);
  }

  /* 官方 drillInStyles.hidden / regionStyles.hidden 的组合顺序：display:none
     最后应用，必须压过列表/框架自己的 display:flex（docs/02 §15）。 */
  .astryx-dropdown-menu-submenu__drill-list.astryx-dropdown-menu-submenu__hidden,
  .astryx-dropdown-menu-submenu__drill-view.astryx-dropdown-menu-submenu__hidden {
    display: none;
  }

  /* 官方 regionStyles.menu：header/footer 之间的菜单保持可收缩的一列，
     自己承担 padding；溢出类另行让它成为滚动容器。 */
  .astryx-dropdown-menu-submenu__region-menu {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0-5);
    flex-grow: 1;
    flex-shrink: 1;
    min-height: 0;
    padding: var(--spacing-1);
    outline: none;
    -webkit-touch-callout: none;
    user-select: none;
  }

  /* 官方 flyoutStyles.touchPinchZoom（未溢出时）；溢出时的 pan-y pinch-zoom
     与 overscroll-behavior 由 astryx-dropdown-menu__scrollable 携带。 */
  .astryx-dropdown-menu-submenu__touch-fit {
    touch-action: pinch-zoom;
  }

  /* 官方 Back 行 chevronLeft 的 rtlStyles.mirror。 */
  .astryx-dropdown-menu-submenu__back-icon:is([dir='rtl'] *) {
    transform: scaleX(-1);
  }
}
</style>

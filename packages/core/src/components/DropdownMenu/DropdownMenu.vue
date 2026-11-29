<template>
  <!-- 复合模式 / renderTrigger：调用方自己渲染 trigger -->
  <RenderTrigger
    v-if="renderTrigger != null"
    :render="renderTrigger"
    :trigger-props="triggerProps" />
  <slot v-else-if="$slots.trigger != null" name="trigger" v-bind="triggerProps" />

  <!-- 默认：设计系统 Button 作为 trigger -->
  <Button
    v-else
    v-bind="buttonProps"
    :ref="setTriggerEl"
    :end-content="triggerEndContent"
    :class="triggerClass"
    :data-testid="dataTestid"
    :aria-haspopup="usesSheet || hasRegions ? 'dialog' : 'menu'"
    :aria-expanded="isOpen"
    :aria-controls="usesSheet ? undefined : hasRegions ? layerId : menuId"
    :onClickCapture="handleTriggerClickCapture"
    @click="handleTriggerClick"
    @keydown="handleTriggerKeyDown"
    @pointerdown="handleTriggerPointerDown"
    @contextmenu="handleTriggerContextMenu"
    @focus="handleTriggerFocus">
    <template v-if="hasButtonChildren" #default><ButtonChildren /></template>
    <template v-if="hasChevron && triggerEndContent == null" #end-content>
      <Icon icon="chevronDown" size="sm" color="inherit" />
    </template>
  </Button>

  <template v-if="usesSheet">
    <MenuBottomSheet
      v-if="!isHydrating"
      v-bind="sheetAttrs"
      :id="menuId"
      :open="isOpen"
      :label="sheetLabel"
      :items="items"
      :final-focus-ref="finalFocusRef"
      :focus-first="openModality === 'keyboard'"
      :style="sheetStyle"
      @open-change="setOpen">
      <template v-if="hasHeaderRegion" #header>
        <div class="astryx-dropdown-menu__sheet-region"><slot name="header"><HeaderContent /></slot></div>
      </template>
      <template v-if="hasFooterRegion" #footer>
        <div class="astryx-dropdown-menu__sheet-region"><slot name="footer"><FooterContent /></slot></div>
      </template>
    </MenuBottomSheet>
  </template>

  <Layer
    v-else
    :id="layerId"
    :open="isOpen"
    mode="context"
    :anchor="triggerEl"
    :restore-focus-to="restoreFocusTo"
    :class="popoverViewportClass"
    keeps-mount-after-show
    :placement="placement"
    :alignment="alignment"
    offset="var(--spacing-1)"
    :light-dismiss="true"
    :dismiss-on-escape="true"
    :dismiss-on-outside-press="true"
    :has-entrance-animation="false"
    :xstyle="popoverViewportStyle"
    @presented="holdMenuEntrance"
    @update:open="handleLayerOpenChange">
    <PopoverSurfaceBox
      :open="isOpen"
      :role="hasRegions ? 'dialog' : 'none'"
      :label="hasRegions ? menuLabel : undefined"
      :has-close-button="false"
      :xstyle="surfaceEntranceStyle">
      <MenuSurfaceProvider :context="menuContext" :root-open="rootOpen" :surface="surfaceContext" :descendant-tab="handleDescendantTab">
      <div v-if="hasRegions" :class="regionsFrameClass" :style="regionsFrameStyle">
        <div
          v-if="hasHeaderRegion"
          ref="headerEl"
          class="astryx-dropdown-menu__region astryx-dropdown-menu__regions-step-aside"
          @keydown="handleRegionKeyDown">
          <slot name="header"><HeaderContent /></slot>
        </div>
        <div
          v-bind="{...menuAttrs, ...menuPress.menuProps}"
          :id="menuId"
          ref="menuEl"
          role="menu"
          :tabindex="hasOverflow || hasRegions ? 0 : -1"
          :aria-label="resolvedAriaLabel"
          :aria-labelledby="resolvedAriaLabelledBy"
          :class="menuClass"
          :style="menuStyle"
          @keydown="handleMenuKeyDown"
          @focus="handleMenuFocus">
          <MenuDrillTree :stack="drillIn" :set-host="setDrillHost"><component :is="menuContent" /></MenuDrillTree>
        </div>
        <div
          v-if="hasFooterRegion"
          ref="footerEl"
          class="astryx-dropdown-menu__region astryx-dropdown-menu__regions-step-aside"
          @keydown="handleRegionKeyDown">
          <slot name="footer"><FooterContent /></slot>
        </div>
        <div ref="surfaceHostEl" data-astryx-submenu-host class="astryx-dropdown-menu__surface-host" />
      </div>
      <template v-else>
        <div
          v-bind="{...menuAttrs, ...menuPress.menuProps}"
          :id="menuId"
          ref="menuEl"
          role="menu"
          :tabindex="hasOverflow ? 0 : -1"
          :aria-label="resolvedAriaLabel"
          :aria-labelledby="resolvedAriaLabelledBy"
          :class="menuClass"
          :style="menuStyle"
          @keydown="handleMenuKeyDown"
          @focus="handleMenuFocus">
          <MenuDrillTree :stack="drillIn" :set-host="setDrillHost"><component :is="menuContent" /></MenuDrillTree>
        </div>
        <div ref="surfaceHostEl" data-astryx-submenu-host class="astryx-dropdown-menu__surface-host" />
      </template>
      </MenuSurfaceProvider>
    </PopoverSurfaceBox>
  </Layer>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/DropdownMenu.tsx（1978 行）

/**
 * @file DropdownMenu.vue
 * @input button / renderTrigger / isMenuOpen / onOpenChange / menuWidth /
 *   menuMaxHeight / onClick / hasChevron / placement / alignment / header /
 *   footer / items / presentation / xstyle，以及 `#trigger` / `#header` /
 *   `#footer` / 默认（菜单行）插槽
 * @output 下拉菜单：trigger（设计系统 Button 或调用方控件）+ 复用 Layer 的
 *   定位/关闭栈/焦点管理的菜单表面（role="menu"），两种使用模式（数据 / 复合）
 *   共用同一键盘与焦点路径
 * @position 菜单族核心组件。
 *
 * 键盘/ARIA（对齐官方）：trigger 上 `aria-haspopup`（有 header/footer 时为
 * dialog）、`aria-expanded`、`aria-controls`；Enter/Space/ArrowDown/ArrowUp 打开，
 * ArrowUp 打开时高亮最后一行；菜单内方向键（wrap）、Home/End、typeahead 前缀、
 * Enter/Space 激活、Escape（Layer 关闭栈）、Tab 关闭或按 header/menu/footer 循环；
 * 指针打开聚焦菜单容器本身（不预选行），键盘打开聚焦第一行。
 *
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {holdEntranceInput} from '../Layer/holdEntranceInput';
import {LAYER_VIEWPORT_INSET} from '../Layer/layerPositioning';
import {claimPress, currentGesture, isPressInFlight} from '../Layer/gestureCounter';
import {
  computed,
  nextTick,
  onBeforeUnmount,
  provide,
  ref,
  shallowRef,
  useAttrs,
  useId,
  useSlots,
  watch,
  type CSSProperties,
  type FunctionalComponent,
} from 'vue';
import {useAdaptivePresentation} from '../../composables/useAdaptivePresentation';
import {containsAlongFlatTree, deepActiveElementFor} from '../../composables/flatTree';
import {useIsHydrating} from '../../composables/useIsHydrating';
import {PressGroupContext} from '../../composables/pressGroupContext';
import {useFocusReturnVisibility} from '../../composables/useFocusReturnVisibility';
import {useElementRef} from '../../composables/useMergedRefs';
import {Button} from '../Button';
import {MenuBottomSheet, preloadMenuBottomSheetActionList} from './lazyMenuBottomSheet';
import MenuSurfaceProvider from './MenuSurfaceProvider';
import MenuDrillTree from './MenuDrillTree.vue';
import {useMenuDrillIn} from './useMenuDrillIn';
import {Icon} from '../Icon';
import {Layer, resolveAnchor, useLayerId} from '../Layer';
import {layerAnimations} from '../Layer/layerAnimations.stylex';
import PopoverSurfaceBox from '../Popover/PopoverSurfaceBox.vue';
import {cx, focusOutlineStyles, themeProps, toStyle} from '../../utils';
import {focusForLastInput, returnFocusForLastInput} from '../../utils/focusReturn';
import {getInteractionModality, useInteractionModalityTracking} from '../../utils/interactionModality';
import {MENU_ITEM_ROLES, MENU_ITEM_SELECTOR} from './menuItemRoles';
import {moveRegionsTab} from './menuRegionStops';
import {
  registerEnglishFallback,
  useComponentTranslator,
} from '../../i18n';
import english from '../../i18n/generated-english/DropdownMenu/DropdownMenu.generated';
import type {DropdownMenuContextValue, DropdownMenuSurfaceValue} from './menuContext';
import {useMenuKeyboard} from './useMenuKeyboard';
import {useMenuOverflow} from './useMenuOverflow';
import {resolveMenuWidth} from './menuWidth';
import {MENU_PRESS_LONG_PRESS_MS, useMenuPress} from '../../composables/useMenuPress';
import {renderDropdownItems} from './renderDropdownItems';
import RenderTrigger from './RenderTrigger';
import type {
  DropdownMenuProps,
  DropdownMenuTriggerProps,
} from './DropdownMenu.types';

registerEnglishFallback(english);

defineOptions({name: 'AstryxDropdownMenu', inheritAttrs: false});
provide(PressGroupContext, null);

// 官方 `DropdownMenuProps = DataProps | CompoundProps`（items 与默认插槽
// 互斥的联合）；Vue 运行时按扁平 props 读取。
const props = withDefaults(defineProps<DropdownMenuProps>(), {
  isMenuOpen: undefined,
  hasChevron: true,
  placement: 'below',
  alignment: 'start',
  presentation: undefined,
  header: undefined,
  footer: undefined,
});

const emit = defineEmits<{
  (e: 'update:menuOpen', isOpen: boolean): void;
  (e: 'openChange', isOpen: boolean): void;
}>();

const slots = useSlots();
const attrs = useAttrs();
const presentation = useAdaptivePresentation(() => props.items === undefined ? 'popover' : (props.presentation ?? 'popover'));
const usesSheet = computed(() => presentation.value === 'bottom-sheet');
const isHydrating = useIsHydrating();
watch([usesSheet, isHydrating], ([sheet, hydrating]) => {
  if (sheet && !hydrating) preloadMenuBottomSheetActionList();
}, {flush: 'post'});
const HeaderContent: FunctionalComponent = () => props.header;
const FooterContent: FunctionalComponent = () => props.footer;
const ButtonChildren: FunctionalComponent = () => button.value?.children;

const t = useComponentTranslator();

const menuId = useLayerId();
const triggerId = useLayerId();
const layerId = useId();

// ---- trigger ---------------------------------------------------------------
const triggerEl = shallowRef<HTMLElement | null>(null);
const modality = useInteractionModalityTracking();
const {isFocusRingSuppressed, onFocusReturnTargetFocus, prepareFocusReturn, resetFocusReturn} = useFocusReturnVisibility(modality);
watch(triggerEl, element => { modality.ref(element); }, {flush: 'sync'});
const finalFocusRef = {get current() { return triggerEl.value; }};
const menuEl = ref<HTMLElement | null>(null);
const surfaceHostEl = shallowRef<HTMLElement | null>(null);
const headerEl = ref<HTMLElement | null>(null);
const footerEl = ref<HTMLElement | null>(null);
const isMenuKeyboardFocused = ref(false);

function restoreFocusTo(element: HTMLElement): void {
  if (element === triggerEl.value) prepareFocusReturn();
  returnFocusForLastInput(element);
}

/**
 * 解析 trigger 元素（G28）。`<Button :ref>` 给到的是**组件实例**而不是 DOM
 * 元素；旧实现用 `instanceof HTMLElement` 判定把实例丢掉 → `triggerEl=null` →
 * Layer 无锚点、trigger 上没有 `anchor-name`，菜单落到视口右下角。
 * `resolveAnchor` 经 `$el` / `defineExpose({el})` 解析到真实元素。
 */
function setTriggerEl(instance: unknown): void {
  triggerEl.value = resolveAnchor(instance);
}

const button = computed(() => props.button);
const hasTriggerSlot = computed(() => slots.trigger != null);
const isIconOnly = computed(() => button.value?.isIconOnly === true);
/** 官方 `buttonFromProps ?? {label: t('@astryx.dropdownMenu.label')}` = "Menu"。 */
const buttonLabel = computed(
  () => button.value?.label ?? t('@astryx.dropdownMenu.label'),
);

/**
 * 透传给 Button 的 props（去掉本组件接管字段）。官方
 * `tooltip={isOpen ? undefined : button.tooltip}`：关闭透传、打开清空，
 * tooltip 由 Button 的 Tooltip/Layer 子系统渲染。
 * `ref` 必须摘出：Vue 会把 v-bind 对象里的 `ref` 键当作模板 ref，
 * 与 `:ref="setTriggerEl"` 冲突；调用方 ref 改由下方 useElementRef 合并。
 */
const buttonProps = computed(() => {
  const {endContent: _endContent, children: _children, ref: _consumerRef, ...rest} = button.value ?? {};
  return {
    ...rest,
    label: buttonLabel.value,
    tooltip: isOpen.value ? undefined : button.value?.tooltip,
  };
});

/**
 * 官方 `useMergedRefs(buttonRef, modality.ref, button.ref)`（bottom-sheet
 * 路径）与 `buttonTriggerRef`（popover 路径）：调用方在 `button` 配置对象里
 * 传的 `ref` 随菜单自己的 trigger ref 一起接收渲染出的 `<button>` 元素。
 */
useElementRef(
  () => triggerEl.value as HTMLButtonElement | null,
  () => button.value?.ref,
);

const hasChevron = computed(() => props.hasChevron && !isIconOnly.value);
const triggerEndContent = computed(() =>
  isRenderableContent(button.value?.endContent) ? button.value?.endContent : undefined,
);
const hasButtonChildren = computed(() => isRenderableContent(button.value?.children));

const dataTestid = computed(() => getDataTestId(props));

// ---- 打开状态 --------------------------------------------------------------
const isControlled = computed(() => props.isMenuOpen !== undefined);
const internalOpen = ref(false);
const isOpen = computed<boolean>(() =>
  isControlled.value ? props.isMenuOpen === true : internalOpen.value,
);
const rootOpen = () => isOpen.value;
const {drillIn, setHost: setDrillHost} = useMenuDrillIn(() => rootOpen() && !usesSheet.value, () => triggerEl.value);

function setOpen(next: boolean): void {
  if (next === isOpen.value) return;
  if (next) resetFocusReturn();
  else if (usesSheet.value) prepareFocusReturn();
  // 受控时显示状态由 `isMenuOpen` prop 决定（官方 `isOpen = isControlled ?
  // controlledIsOpen : internalIsOpen`）：本组件只上报意图，不自行翻转，
  // 否则「受控打开 + 点击 trigger」会本地关掉菜单而 prop 仍为 true（与官方
  // 不一致，L5 交互态 controlled-open 暴露）。
  if (!isControlled.value) {
    internalOpen.value = next;
  }
  emit('update:menuOpen', next);
  emit('openChange', next);
}

function closeMenu(): void {
  setOpen(false);
}

/** The Layer owns focus repair for Escape and native light dismiss. */
function handleLayerOpenChange(next: boolean): void {
  setOpen(next);
}

// ---- 打开模态 / 焦点 -------------------------------------------------------
type InputModality = 'keyboard' | 'pointer';
let openModality: InputModality = 'keyboard';
let focusLastOnOpen = false;
/** 下一次打开后是否把焦点移入菜单（指针按下打开也要）。 */
let shouldFocusOnOpen = false;
let openingPress: {gesture: number; pointerType: string} | undefined;
let releaseInvoker: (() => void) | undefined;
let cancelOpenFocus: (() => void) | undefined;

const keyboard = useMenuKeyboard({
  container: menuEl,
  reachesDisabledItems: true,
  hasPaging: true,
  onEscape: closeMenu,
});

/** 官方 `isRenderable`：null / boolean / 空串不算内容（Vue 侧同样只渲染有内容的区域）。 */
function isRenderableContent(value: unknown): boolean {
  return value != null && typeof value !== 'boolean' && value !== '';
}
const hasHeaderRegion = computed(
  () => slots.header != null || isRenderableContent(props.header),
);
const hasFooterRegion = computed(
  () => slots.footer != null || isRenderableContent(props.footer),
);
const hasRegions = computed(
  () => hasHeaderRegion.value || hasFooterRegion.value,
);

function focusAfterOpen(): void {
  const menu = menuEl.value;
  if (!menu) return;
  cancelOpenFocus?.();
  const focus = () => {
    cancelOpenFocus = undefined;
    if (!isOpen.value || menuEl.value !== menu) return;
    const isPointerOpen = openModality === 'pointer';
    const active = deepActiveElementFor(menu);
    const isRowLit =
      isPointerOpen &&
      active != null &&
      active !== menu &&
      containsAlongFlatTree(menu, active);
    const focusEdge = focusLastOnOpen ? keyboard.focusLast : keyboard.focusFirst;
    if (!isRowLit && (isPointerOpen || !focusEdge())) {
      focusForLastInput(menu, {preventScroll: true}, openModality);
    }
    focusLastOnOpen = false;
    openModality = 'keyboard';
  };
  const view = menu.ownerDocument.defaultView;
  if (typeof view?.requestAnimationFrame === 'function') {
    const frame = view.requestAnimationFrame(focus);
    cancelOpenFocus = () => view.cancelAnimationFrame(frame);
  } else {
    void nextTick(focus);
  }
}

/** 打开菜单（官方 openAndFocus）。 */
function openMenu(modality: InputModality, options?: {focusLast?: boolean}): void {
  focusLastOnOpen = options?.focusLast === true;
  openModality = modality;
  shouldFocusOnOpen = true;
  setOpen(true);
}

function toggleMenu(modality: InputModality): void {
  if (isOpen.value) setOpen(false);
  else openMenu(modality);
}

let releaseMenuEntrance: (() => void) | null = null;

function holdMenuEntrance(layer: HTMLElement) {
  releaseMenuEntrance?.();
  releaseMenuEntrance = props.presentation !== 'popover'
    ? holdEntranceInput(layer, {entrance: menuEl.value ?? layer})
    : null;
  if (shouldFocusOnOpen) {
    shouldFocusOnOpen = false;
    focusAfterOpen();
  }
  const press = openingPress;
  openingPress = undefined;
  if (!press || press.gesture !== currentGesture() || !isPressInFlight()) return;
  const trigger = triggerEl.value;
  holdTriggerInvoker(trigger);
  if (press.pointerType === 'mouse') claimPress(layer, {releaseTarget: trigger});
}

watch(isOpen, open => {
  if (!open) {
    cancelOpenFocus?.();
    cancelOpenFocus = undefined;
    releaseMenuEntrance?.();
    releaseMenuEntrance = null;
    shouldFocusOnOpen = false;
    openingPress = undefined;
    releaseInvoker?.();
    menuPress.cancel();
    isMenuKeyboardFocused.value = false;
    if (usesSheet.value) prepareFocusReturn();
    openModality = 'keyboard';
    return;
  }
  resetFocusReturn();
  shouldFocusOnOpen = !usesSheet.value;
});

// ---- trigger 交互 ----------------------------------------------------------
function isTriggerDisabled(target: EventTarget | null): boolean {
  const control = resolveAnchor(target) ?? triggerEl.value;
  const usesDefaultButton = props.renderTrigger == null && !hasTriggerSlot.value;
  return (usesDefaultButton && button.value?.isDisabled === true) ||
    control?.matches(':disabled, [aria-disabled="true"]') === true;
}

/** Keep the opening control the native invoker through that press only. */
function holdTriggerInvoker(trigger: HTMLElement | null): void {
  releaseInvoker?.();
  if (!trigger) return;
  const doc = trigger.ownerDocument;
  const original = trigger.getAttribute('popovertarget');
  let timer: ReturnType<typeof setTimeout> | undefined;
  trigger.setAttribute('popovertarget', layerId);
  const end = () => {
    timer = setTimeout(() => releaseInvoker?.(), 0);
  };
  doc.addEventListener('pointerup', end, true);
  doc.addEventListener('pointercancel', end, true);
  releaseInvoker = () => {
    clearTimeout(timer);
    doc.removeEventListener('pointerup', end, true);
    doc.removeEventListener('pointercancel', end, true);
    if (trigger.getAttribute('popovertarget') === layerId) {
      if (original != null) trigger.setAttribute('popovertarget', original);
      else trigger.removeAttribute('popovertarget');
    }
    releaseInvoker = undefined;
  };
}

onBeforeUnmount(() => {
  cancelOpenFocus?.();
  releaseMenuEntrance?.();
  releaseInvoker?.();
});

/**
 * 模板里用 `:onClickCapture` 而不是 `@click.capture`：两者客户端编译产物相同
 * （`onClickCapture` 键），但 SSR 编译会把 `@click.capture` 与 `@click` 归并进
 * 同一个 `onClick` 数组（capture 在 SSR 无意义），触发 Button 的 Function prop
 * 校验噪音；显式 prop 绑定在两条编译路径下键名都保持不变。
 */
function handleTriggerClickCapture(event: MouseEvent): void {
  if (triggerEl.value?.getAttribute('popovertarget') === layerId && releaseInvoker) {
    event.preventDefault();
    releaseInvoker();
  }
}

function handleTriggerClick(event: MouseEvent): void {
  if (isTriggerDisabled(event.currentTarget)) return;
  if (!usesSheet.value && menuPress.isTriggerClickFromPress()) return;
  props.onClick?.();
  toggleMenu(event.detail === 0 ? 'keyboard' : 'pointer');
}

function handleTriggerPointerDown(event: PointerEvent): void {
  if (!usesSheet.value && !isTriggerDisabled(event.currentTarget)) {
    menuPress.triggerProps.onPointerDown(event);
  }
}

function handleTriggerContextMenu(event: MouseEvent): void {
  if (!usesSheet.value) menuPress.triggerProps.onContextMenu(event);
}

function handleOpeningPress(pointerType: string): boolean {
  if (isOpen.value) {
    if (pointerType === 'mouse') {
      // The controller may decline the close request. Keep the trigger a
      // native invoker for this press so light dismiss cannot close it first.
      if (isControlled.value) holdTriggerInvoker(triggerEl.value);
      props.onClick?.();
      closeMenu();
    }
    return false;
  }
  const trigger = triggerEl.value;
  if (trigger) focusForLastInput(trigger, {preventScroll: true}, 'pointer');
  openingPress = {gesture: currentGesture(), pointerType};
  props.onClick?.();
  openMenu('pointer');
  return true;
}

function handleTriggerFocus(): void {
  onFocusReturnTargetFocus();
}

function handleTriggerKeyDown(event: KeyboardEvent): void {
  if (isTriggerDisabled(event.currentTarget)) return;
  if (usesSheet.value) {
    if (event.key === 'ArrowDown' && !isOpen.value) {
      event.preventDefault();
      if (!event.repeat) openMenu('keyboard');
    }
    return;
  }
  if (!isOpen.value) {
    if (
      event.key === 'ArrowDown' ||
      event.key === 'ArrowUp' ||
      event.key === 'Enter' ||
      event.key === ' '
    ) {
      event.preventDefault();
      if (event.repeat) return;
      openMenu('keyboard', {focusLast: event.key === 'ArrowUp'});
    }
    return;
  }
  // 打开且焦点仍在 trigger 上（挂载即打开 / 指针打开后 Shift+Tab）：ArrowDown
  // 走入菜单，与键盘打开落点一致。
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    if (!keyboard.focusFirst()) {
      menuEl.value?.focus?.({preventScroll: true});
    }
  }
}

// ---- 菜单键处理（含 dialog 区域 Tab 循环） --------------------------------
function moveDialogTab(event: KeyboardEvent, isFromFlyout = false): void {
  moveRegionsTab(event, menuEl.value, headerEl.value, footerEl.value, isFromFlyout);
}

function handleMenuTab(event: KeyboardEvent, fromFlyout: boolean): void {
  if (hasRegions.value) {
    moveDialogTab(event, fromFlyout);
    return;
  }
  const trigger = triggerEl.value;
  if (trigger) restoreFocusTo(trigger);
  closeMenu();
}

function handleDescendantTab(event: KeyboardEvent): void {
  handleMenuTab(event, true);
}

function handleMenuKeyDown(event: KeyboardEvent): void {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === 'Tab') {
    handleMenuTab(event, !keyboard.ownsEvent(event));
    return;
  }
  keyboard.onKeyDown(event);
}

function handleRegionKeyDown(event: KeyboardEvent): void {
  if (event.key === 'Tab' && hasRegions.value) {
    moveDialogTab(event);
  }
}

function handleMenuFocus(event: FocusEvent): void {
  if (event.target === menuEl.value) {
    isMenuKeyboardFocused.value = getInteractionModality(menuEl.value) === 'keyboard';
  }
}

// ---- 溢出测量（决定 tabindex 与 touch-action） -----------------------------
const hasOverflow = useMenuOverflow(menuEl, () => props.items ?? slots.default ?? props.children, () => isOpen.value && !usesSheet.value);
const menuPress = useMenuPress(() => ({
  menuRef: menuEl,
  triggerRef: triggerEl,
  itemSelector: MENU_ITEM_SELECTOR,
  isEnabled: !usesSheet.value,
  onTriggerPress: handleOpeningPress,
  onDismiss: closeMenu,
  longPressDelayMs: props.presentation === 'popover' ? MENU_PRESS_LONG_PRESS_MS : undefined,
}));

// ---- 派生 class / style / aria --------------------------------------------
const menuClass = computed(() =>
  cx(
    // themeProps 已输出稳定契约类 `astryx-dropdown-menu`，不再手拼（契约：禁止重复）。
    themeProps('dropdown-menu', {presentation: 'popover'}).class,
    maxHeightExpression.value != null && 'astryx-dropdown-menu__max-height',
    hasOverflow.value && 'astryx-dropdown-menu__scrollable',
    hasRegions.value && 'astryx-dropdown-menu__in-frame',
    hasRegions.value && isMenuKeyboardFocused.value && focusOutlineStyles.focusVisible,
    props.className,
    (attrs.class as string | undefined) ?? undefined,
  ),
);

const menuThemeAttrs = computed(() => {
  const {class: _class, ...data} = themeProps('dropdown-menu', {presentation: 'popover'});
  return data;
});

/**
 * 官方 resolveMenuWidth：CSS 固有尺寸关键字（auto / min-content / …）不能作为
 * `min()` 参数，改落在 `inline-size`；长度值落在 `min-width`（可被视口封顶）。
 */
const resolvedMenuWidth = computed(() => props.menuWidth ? resolveMenuWidth(props.menuWidth) : null);

const maxHeightExpression = computed<string | null>(() =>
  props.menuMaxHeight == null
    ? null
    : `min(${props.menuMaxHeight}px, ${LAYER_VIEWPORT_INSET.maxBlockSize})`,
);

/**
 * 官方 usePopover 的 hook 级 xstyle：入场动画落在内层 .astryx-popover 表面，
 * 外层定位 Layer 永不播放（anchored layer 每帧随定位重排）。
 */
const surfaceEntranceStyle = computed(() => layerAnimations[props.placement] as CSSProperties);

/** 官方 dynamicStyles.menuMaxHeight：变量值写在菜单/regions frame，消费类读取。 */
const menuMaxHeightStyle = computed<CSSProperties | undefined>(() =>
  maxHeightExpression.value == null
    ? undefined
    : ({'--astryx-dropdown-menu-max-height': String(maxHeightExpression.value)} as CSSProperties),
);

/**
 * 官方 dynamicStyles.popoverViewportMaxBlockSize 与 popoverCustomWidth/
 * popoverCustomIntrinsicWidth：外层 Layer 只带私有 CSS 变量，尺寸声明留在类规则。
 */
const popoverViewportStyle = computed<CSSProperties | undefined>(() => {
  const style: Record<string, string> = {};
  if (maxHeightExpression.value != null) {
    style['--astryx-dropdown-menu-viewport-max-block-size'] = String(maxHeightExpression.value);
  }
  const width = resolvedMenuWidth.value;
  if (width != null) {
    const variable = width.property === 'inlineSize'
      ? '--astryx-dropdown-menu-custom-intrinsic-width'
      : '--astryx-dropdown-menu-custom-width';
    style[variable] = String(width.value);
  }
  return Object.keys(style).length > 0 ? (style as CSSProperties) : undefined;
});

const popoverViewportClass = computed(() =>
  cx(
    'astryx-dropdown-menu__popover-viewport',
    maxHeightExpression.value != null && 'astryx-dropdown-menu__viewport-max-block-size',
    resolvedMenuWidth.value == null && 'astryx-dropdown-menu__match-trigger',
    resolvedMenuWidth.value?.property === 'minWidth' && 'astryx-dropdown-menu__custom-width',
    resolvedMenuWidth.value?.property === 'inlineSize' && 'astryx-dropdown-menu__custom-intrinsic-width',
  ),
);

const regionsFrameClass = computed(() =>
  cx(
    'astryx-dropdown-menu__regions-frame',
    maxHeightExpression.value != null && 'astryx-dropdown-menu__max-height',
  ),
);
const regionsFrameStyle = computed(() => menuMaxHeightStyle.value);

const menuStyle = computed(() =>
  toStyle(
    menuMaxHeightStyle.value,
    props.xstyle,
    (attrs.style as CSSProperties | undefined) ?? undefined,
  ),
);

const restAttrs = computed(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown>;
  return rest;
});

/**
 * 菜单元素属性：官方先展开调用方 rest，再展开 themeProps（主题 data-* 由组件
 * 拥有，不被同名的调用方属性覆盖）。
 */
const menuAttrs = computed(() => ({...restAttrs.value, ...menuThemeAttrs.value}));

const resolvedAriaLabel = computed<string | undefined>(() => {
  if (hasTriggerSlot.value || props.renderTrigger != null) {
    return (attrs['aria-label'] as string | undefined) ?? buttonLabel.value;
  }
  return (attrs['aria-label'] as string | undefined) ?? button.value?.label;
});

const resolvedAriaLabelledBy = computed<string | undefined>(() => {
  if ((hasTriggerSlot.value || props.renderTrigger != null) && attrs['aria-label'] == null) {
    return triggerId;
  }
  return attrs['aria-labelledby'] as string | undefined;
});

const menuLabel = computed(() =>
  typeof button.value?.label === 'string'
    ? button.value.label
    : t('@astryx.dropdownMenu.label'),
);

const sheetLabel = computed(() => {
  if (props.renderTrigger != null || hasTriggerSlot.value) {
    const labelled = attrs['aria-label'];
    if (typeof labelled === 'string' && labelled.trim()) return labelled;
    const control = triggerEl.value;
    const name = control?.getAttribute('aria-label') ?? control?.textContent;
    if (name?.trim()) return name.trim();
  }
  return menuLabel.value;
});
const sheetAttrs = computed(() => {
  const {class: baseClass, ...data} = themeProps('dropdown-menu', {presentation: 'bottom-sheet'});
  return {
    ...restAttrs.value,
    ...data,
    class: [baseClass, 'astryx-dropdown-menu--bottom-sheet', props.className, attrs.class],
  };
});
const sheetStyle = computed(() => toStyle(props.xstyle, attrs.style as CSSProperties | undefined));

const triggerClass = computed(() =>
  cx(
    'astryx-dropdown-menu__trigger',
    'astryx-dropdown-menu__trigger-pressable',
    isOpen.value && 'astryx-dropdown-menu__trigger-open',
    isFocusRingSuppressed.value && focusOutlineStyles.suppressed,
  ),
);

// ---- trigger props（renderTrigger / 作用域插槽） ---------------------------
/**
 * 作用域插槽 / renderTrigger 的 ref 回调：React 侧 ref 会被 forwardRef 转发到
 * DOM 元素，Vue 侧作用在组件上拿到的是实例，因此同样经 `resolveAnchor` 解析
 * （G28 同类问题：自定义 trigger 用 `<Button :ref="ref">` 时锚点不能丢）。
 */
function triggerRefFn(el: unknown): void {
  triggerEl.value = resolveAnchor(el);
}

const triggerProps = computed<DropdownMenuTriggerProps>(() => ({
  ref: triggerRefFn,
  id: triggerId,
  onClick: handleTriggerClick,
  onClickCapture: handleTriggerClickCapture,
  onPointerDown: handleTriggerPointerDown,
  onContextMenu: (event: MouseEvent) => handleTriggerContextMenu(event),
  onKeyDown: handleTriggerKeyDown,
  onFocus: () => handleTriggerFocus(),
  'aria-haspopup': usesSheet.value || hasRegions.value ? 'dialog' : 'menu',
  'aria-expanded': isOpen.value,
  'aria-controls': !usesSheet.value && hasRegions.value ? layerId : menuId,
}));

// ---- 菜单内容 --------------------------------------------------------------
const menuContent = computed(() => {
  if (props.items !== undefined) {
    return {render: () => renderDropdownItems(props.items ?? [])};
  }
  return {render: () => slots.default?.() ?? props.children ?? []};
});

/** 菜单尺寸来自 trigger 按钮尺寸（官方同）。 */
const menuSize = computed(() => button.value?.size ?? 'md');

const surfaceContext: DropdownMenuSurfaceValue = {
  getElement: () => surfaceHostEl.value,
  ownerId: menuId,
  get menuMaxHeight() { return props.menuMaxHeight == null ? undefined : `${props.menuMaxHeight}px`; },
};

const menuContext: DropdownMenuContextValue = {
  drillIn,
  get menuSize() {
    return menuSize.value;
  },
  closeMenu,
  get menuLabel() {
    return menuLabel.value;
  },
};

defineExpose({
  isOpen,
  show: () => openMenu('keyboard'),
  hide: closeMenu,
  close: closeMenu,
  triggerEl: computed(() => triggerEl.value),
  menuEl: computed(() => menuEl.value),
  id: menuId,
});
</script>

<style>
@layer astryx-base {
  /* ---- trigger（官方 triggerOpen / triggerPressable xstyle） ---------------- */
  .astryx-dropdown-menu__trigger-pressable {
    -webkit-touch-callout: none;
    user-select: none;
  }

  .astryx-button.astryx-dropdown-menu__trigger.astryx-focus-outline--suppressed:focus-visible {
    outline: none;
  }
  /* 官方 `styles.triggerOpen` 排在 Button 自身样式之后（同属性后者胜出）：菜单
     打开期间触发器的按压叠层必须**压过** Button 的 `:hover` / `:active` 叠层。
     Vue 侧单类规则（0,1,0）会被 Button 的 `.astryx-button:hover`(0,2,0) 反压 →
     打开态触发器偏亮（L5 交互态 open/active 的 12/255 软差异）。用带 data-variant
     的复合选择器（0,3,0）显式表达覆盖方向，不依赖样式表拼接顺序（docs/02 §15）。 */
  .astryx-button.astryx-dropdown-menu__trigger-open[data-variant] {
    background-image: linear-gradient(var(--color-overlay-pressed), var(--color-overlay-pressed));
  }

  /* ---- 菜单表面（官方 styles.dropdown） ------------------------------------ */
  .astryx-dropdown-menu {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0-5);
    outline: none;
    -webkit-touch-callout: none;
    user-select: none;
    max-width: calc(calc(100vw - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-inline-start, 0px) - var(--astryx-layer-inset-inline-end, 0px)));
    max-width: calc(calc(100vi - calc(max(var(--spacing-4), env(safe-area-inset-left, 0px)) + var(--astryx-layer-inset-inline-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-right, 0px)) + var(--astryx-layer-inset-inline-end, 0px))));
    max-height: min(300px, min(calc(100vh - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-block-start, 0px) - var(--astryx-layer-inset-block-end, 0px)), var(--_layer-keyboard-max-block-size, 100vh)));
    max-height: min(300px, min(calc(100dvb - calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))), var(--_layer-keyboard-max-block-size, 100dvb)));
    --_dropdown-menu-radius: var(--radius-container);
    --_dropdown-menu-radius-top-left: initial;
    --_dropdown-menu-radius-top-right: initial;
    --_dropdown-menu-radius-bottom-right: initial;
    --_dropdown-menu-radius-bottom-left: initial;
    --_dropdown-menu-radius-start-start: initial;
    --_dropdown-menu-radius-start-end: initial;
    --_dropdown-menu-radius-end-start: initial;
    --_dropdown-menu-radius-end-end: initial;
    --_dropdown-menu-padding: var(--spacing-1);
    padding: var(--spacing-1);
    border-radius: var(--_dropdown-menu-radius);
    opacity: 1;
    transition-property: opacity;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }
  /* 官方 census 把菜单表面漆记在 dropdown-menu 上；MoreMenu 共享同一菜单
     元素但 oracle 不记这层漆。scope 只排除 more-menu：内层 PopoverSurfaceBox
     仍是真正的视觉表面，因此这只是声明所有权对齐，不改变绘制。 */
  .astryx-dropdown-menu:not(.astryx-more-menu) {
    background-color: var(--color-background-popover);
    box-shadow: var(--shadow-low);
  }
  /* 强制色模式下 box-shadow 会被移除，用边框作为表面唯一边界（官方同）。 */
  @media (forced-colors: active) {
    .astryx-dropdown-menu {
      border-width: 1px;
      border-style: solid;
      border-color: CanvasText;
    }
  }
  .astryx-dropdown-menu__scrollable {
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: contain;
  }
  /* 菜单可容纳行数时 touch-action 只允许捏合缩放，溢出时才允许纵向平移。 */
  .astryx-dropdown-menu {
    touch-action: pinch-zoom;
  }
  .astryx-dropdown-menu__scrollable {
    touch-action: pan-y pinch-zoom;
  }

  /* ---- header / footer 区域框（官方 regionsFrame / region / menuInFrame） -- */
  .astryx-dropdown-menu__regions-frame {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    max-height: min(300px, min(calc(100vh - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-block-start, 0px) - var(--astryx-layer-inset-block-end, 0px)), var(--_layer-keyboard-max-block-size, 100vh)));
    max-height: min(300px, min(calc(100dvb - calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))), var(--_layer-keyboard-max-block-size, 100dvb)));
  }
  .astryx-dropdown-menu__in-frame {
    flex-grow: 1;
    flex-shrink: 1;
    min-height: 0;
    background-color: transparent;
    box-shadow: none;
  }
  .astryx-dropdown-menu__region {
    flex-shrink: 0;
    padding: var(--spacing-1);
  }
  .astryx-dropdown-menu__surface-host {
    display: contents;
  }
  .astryx-dropdown-menu__surface-frame {
    display: contents;
  }
  /* 子菜单的钻入视图展示时，菜单与 header/footer 让位（官方 STEPS_ASIDE）。 */
  .astryx-dropdown-menu:has(
      ~ [data-astryx-submenu-host] > [data-astryx-submenu-regions='view']:not([hidden])
    ) {
    display: none;
  }
  .astryx-dropdown-menu__regions-step-aside:has(
      ~ [data-astryx-submenu-host] > [data-astryx-submenu-regions='view']:not([hidden])
    ) {
    display: none;
  }

  /* ---- 锚定层盒子（官方 popoverViewport / popoverMatchTrigger） ------------- */
  .astryx-layer__root.astryx-dropdown-menu__popover-viewport {
    box-sizing: border-box;
    max-height: min(300px, min(calc(100vh - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-block-start, 0px) - var(--astryx-layer-inset-block-end, 0px)), var(--_layer-keyboard-max-block-size, 100vh)));
    max-height: min(300px, min(calc(100dvb - calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))), var(--_layer-keyboard-max-block-size, 100dvb)));
  }
  .astryx-dropdown-menu__match-trigger {
    min-width: anchor-size(width);
    min-width: min(anchor-size(width), calc(100vw - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-inline-start, 0px) - var(--astryx-layer-inset-inline-end, 0px)));
    min-width: min(anchor-size(width), calc(100vi - calc(max(var(--spacing-4), env(safe-area-inset-left, 0px)) + var(--astryx-layer-inset-inline-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-right, 0px)) + var(--astryx-layer-inset-inline-end, 0px))));
  }
  .astryx-dropdown-menu__custom-width {
    min-width: var(--astryx-dropdown-menu-custom-width);
  }
  .astryx-dropdown-menu__custom-intrinsic-width {
    width: var(--astryx-dropdown-menu-custom-intrinsic-width);
  }
  .astryx-dropdown-menu__max-height {
    max-height: var(--astryx-dropdown-menu-max-height);
  }
  .astryx-layer__root.astryx-dropdown-menu__viewport-max-block-size {
    max-height: var(--astryx-dropdown-menu-viewport-max-block-size);
  }

  /* ---- bottom-sheet 呈现（官方 MenuBottomSheet） -------------------------- */
  .astryx-dropdown-menu.astryx-dropdown-menu--bottom-sheet {
    display: block;
    max-width: none;
    max-height: none;
    background-color: transparent;
    box-shadow: none;
    border-width: 0;
    border-style: none;
    border-radius: 0;
    touch-action: auto;
    width: 100%;
    box-sizing: border-box;
    padding-top: 0;
    padding-bottom: 0;
    padding-inline: var(--spacing-1);
    --container-padding-inline-start: var(--spacing-1);
    --container-padding-inline-end: var(--spacing-1);
    --container-padding-block-start: 0px;
    --container-padding-block-end: 0px;
  }
  .astryx-dropdown-menu__sheet-header {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: var(--spacing-1);
    margin-bottom: var(--spacing-2);
  }
  .astryx-dropdown-menu__sheet-root-heading {
    margin-inline-start: var(--spacing-3);
  }
  .astryx-dropdown-menu__sheet-view-heading {
    outline: none;
  }
  .astryx-dropdown-menu__sheet-heading-alone {
    margin-bottom: var(--spacing-2);
  }
  .astryx-dropdown-menu__sheet-region {
    padding-inline: var(--spacing-3);
    padding-block: var(--spacing-2);
  }
  .astryx-dropdown-menu__sheet-list {
    -webkit-touch-callout: none;
    user-select: none;
  }
  .astryx-dropdown-menu__sheet-structural-item {
    list-style-type: none;
  }
  .astryx-dropdown-menu__sheet-section {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-1);
  }
  .astryx-dropdown-menu__sheet-section-heading {
    padding-inline: var(--spacing-3);
  }
  .astryx-dropdown-menu__sheet-divider {
    margin-block: var(--spacing-1);
  }
  .astryx-dropdown-menu__sheet-destructive-action {
    --_item-label-color: var(--color-text-error);
    --_item-description-color: var(--color-text-error);
    color: var(--color-text-error);
  }

  /* ---- 行内布局（官方 Item.root 的菜单行投影） ----------------------------- */
  .astryx-dropdown-menu-item {
    box-sizing: border-box;
    width: 100%;
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
  }
  .astryx-dropdown-menu-item__content {
    display: flex;
    flex-direction: column;
    flex-grow: 1;
    flex-shrink: 1;
    min-height: 0;
  }
  .astryx-dropdown-menu-item__label,
  .astryx-dropdown-menu-item__description {
    display: block;
    overflow-x: hidden;
    font-family: var(--font-family-body);
  }
  .astryx-dropdown-menu-item__description {
    color: var(--_item-description-color, var(--color-text-secondary));
  }
  .astryx-dropdown-menu-item__start-content,
  .astryx-dropdown-menu-item__end-content {
    display: flex;
    align-items: center;
    flex-shrink: 0;
  }
  .astryx-dropdown-menu-item__caret {
    display: flex;
    align-items: center;
  }
  /* 官方 rtlStyles.mirror：子菜单触发行的 caret（DropdownMenuSubMenu.tsx 的
     chevronRight Icon xstyle） */
  .astryx-dropdown-menu-indicator-icon:is([dir='rtl'] *) {
    transform: scaleX(-1);
  }
  .astryx-dropdown-menu-item__marker {
    pointer-events: none;
    order: 0;
    margin-inline-start: 0;
  }
  @media (pointer: coarse) {
    .astryx-dropdown-menu-item__marker {
      order: 1;
      margin-inline-start: auto;
    }
  }
  .astryx-dropdown-menu-item--open {
    background-color: var(--color-overlay-hover);
  }

  /* ---- 子菜单 flyout 表面（官方 flyoutStyles.* / regionStyles.*） ----------- */
  .astryx-dropdown-menu-submenu__viewport--default-width {
    min-width: 160px;
    min-width: min(160px, calc(100vw - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-inline-start, 0px) - var(--astryx-layer-inset-inline-end, 0px)));
    min-width: min(160px, calc(100vi - calc(max(var(--spacing-4), env(safe-area-inset-left, 0px)) + var(--astryx-layer-inset-inline-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-right, 0px)) + var(--astryx-layer-inset-inline-end, 0px))));
  }
  .astryx-layer__root.astryx-dropdown-menu-submenu__viewport {
    max-height: min(300px, min(calc(100vh - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-block-start, 0px) - var(--astryx-layer-inset-block-end, 0px)), var(--_layer-keyboard-max-block-size, 100vh)));
    max-height: min(300px, min(calc(100dvb - calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))), var(--_layer-keyboard-max-block-size, 100dvb)));
  }
  .astryx-dropdown-menu__flyout {
    max-width: calc(calc(100vw - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-inline-start, 0px) - var(--astryx-layer-inset-inline-end, 0px)));
    max-width: calc(calc(100vi - calc(max(var(--spacing-4), env(safe-area-inset-left, 0px)) + var(--astryx-layer-inset-inline-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-right, 0px)) + var(--astryx-layer-inset-inline-end, 0px))));
    background-color: var(--color-background-popover);
    box-shadow: var(--shadow-low);
    opacity: 1;
    transition-property: opacity;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    /* 官方 `layerAnimations.end` 落在 flyout 菜单元素自身（flyout 没有独立
       popover 表面层）：inline-end 侧入场，RTL/减动效经 layerAnimationPreferences
       的私有变量改写 keyframe/时长。 */
    animation-duration: var(--_astryx-layer-reduced-duration, var(--duration-fast-max));
    animation-timing-function: var(--ease-standard);
    animation-fill-mode: backwards;
    transform-origin: var(--_astryx-layer-enter-origin, 50% 50%);
    animation-name: var(--_astryx-layer-reduced-animation, var(--_astryx-layer-animation-end, astryx-layer-enter-end));
  }
  .astryx-dropdown-menu-submenu__frame {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    max-height: min(300px, min(calc(100vh - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-block-start, 0px) - var(--astryx-layer-inset-block-end, 0px)), var(--_layer-keyboard-max-block-size, 100vh)));
    max-height: min(300px, min(calc(100dvb - calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))), var(--_layer-keyboard-max-block-size, 100dvb)));
    max-width: calc(calc(100vw - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-inline-start, 0px) - var(--astryx-layer-inset-inline-end, 0px)));
    max-width: calc(calc(100vi - calc(max(var(--spacing-4), env(safe-area-inset-left, 0px)) + var(--astryx-layer-inset-inline-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-right, 0px)) + var(--astryx-layer-inset-inline-end, 0px))));
    --_dropdown-menu-radius: var(--radius-container);
    border-radius: var(--_dropdown-menu-radius);
    background-color: var(--color-background-popover);
    box-shadow: var(--shadow-low);
    opacity: 1;
    transition-property: opacity;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }
  /* 上游 frame 只携带 themeProps 的稳定类，不组合 styles.dropdown：Vue 的
     稳定类带有根菜单基础样式，因此在区域 flyout 框架上撤销其中的根列表
     间距/ padding / 触摸与选择限制。菜单自身的 regionStyles.menu 负责这些
     行为；header/footer 中的输入控件不应继承根菜单的 press surface 限制。 */
  .astryx-dropdown-menu.astryx-dropdown-menu-submenu__frame {
    gap: 0;
    padding: 0;
    touch-action: auto;
    -webkit-touch-callout: default;
    user-select: auto;
  }
  @media (forced-colors: active) {
    .astryx-dropdown-menu.astryx-dropdown-menu-submenu__frame {
      border-width: 0;
    }
  }
  .astryx-dropdown-menu-submenu__region {
    flex-shrink: 0;
    padding: var(--spacing-1);
  }
  /* 官方 dynamicRegionStyles.viewMaxHeight 组合在 regionStyles.frame 之后；
     复合选择器显式压过钻入框架的基础 300px 块轴上限，不依赖 SFC 样式拼接顺序。 */
  .astryx-dropdown-menu-submenu__drill-view.astryx-dropdown-menu-submenu__view-max-height {
    max-height: var(--astryx-dropdown-menu-menu-max-height);
  }
}
</style>

<template>
  <component
    :is="triggerAs"
    :ref="setTriggerEl"
    class="astryx-context-menu__trigger"
    :style="triggerStyle"
    :data-testid="dataTestid"
    @contextmenu="handleTriggerContextMenu"
    @touchstart="handleTouchStart"
    @touchmove="handleTouchMove"
    @touchend="handleTouchEnd"
    @touchcancel="handleTouchCancel"
    v-bind="triggerAttrs">
    <slot><TriggerContent /></slot>
    <span
      ref="cursorAnchorEl"
      aria-hidden="true"
      class="astryx-context-menu__cursor-anchor"
      :style="cursorAnchorStyle" />
  </component>

  <template v-if="usesSheet">
    <component
      :is="items === undefined ? MenuBottomSheetWithoutActionList : MenuBottomSheet"
      v-if="!isHydrating"
      v-bind="menuTheme"
      :open="isOpen"
      :label="resolvedLabel"
      :items="items"
      :class="sheetClass"
      :style="[surfaceStyle, style]"
      data-autofocus
      :tabindex="0"
      @open-change="handleLayerOpenChange">
      <MenuSurfaceProvider :context="menuContext" :root-open="rootOpen" :descendant-tab="closeMenu">
        <div
          :id="menuId"
          ref="menuEl"
          role="menu"
          data-autofocus
          :tabindex="0"
          :aria-label="resolvedLabel"
          :class="sheetClass"
          :style="[surfaceStyle, style]"
          v-bind="menuTheme"
          @keydown="handleMenuKeyDown"
          @contextmenu="handleMenuContextMenu">
          <component :is="resolvedContent" />
        </div>
      </MenuSurfaceProvider>
    </component>
  </template>

  <Layer
    v-else
    :open="isOpen"
    mode="context"
    :anchor="cursorAnchorEl"
    placement="below"
    alignment="start"
    :offset="4"
    keeps-mount-after-show
    :dismiss-on-escape="true"
    :dismiss-on-outside-press="false"
    :class="popoverWidthClass"
    :xstyle="popoverWidthStyle"
    @presented="focusFirstAfterOpen"
    @update:open="handleLayerOpenChange">
    <MenuSurfaceProvider :context="menuContext" :root-open="rootOpen" :descendant-tab="closeMenu">
    <div
      :id="menuId"
      ref="menuEl"
      role="menu"
      :tabindex="-1"
      :aria-label="resolvedLabel"
      :class="menuClass"
      :style="[surfaceStyle, style]"
      v-bind="{...menuTheme, ...menuPress.menuProps}"
      @keydown="handleMenuKeyDown"
      @contextmenu="handleMenuContextMenu">
      <MenuDrillTree :stack="drillIn" :set-host="setDrillHost"><component :is="resolvedContent" /></MenuDrillTree>
    </div>
    </MenuSurfaceProvider>
  </Layer>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/ContextMenu/ContextMenu.tsx（1000 行）

/**
 * @file ContextMenu.vue
 * @input items（数据模式）/ 默认插槽（trigger 区域）/ `#menu-content` 插槽（复合
 *   菜单内容）/ triggerAs / menuWidth / size / label / isDisabled / onOpenChange /
 *   presentation / xstyle / className / triggerXstyle
 * @output 右键（或触摸长按）在光标位置打开的菜单：trigger 包裹元素 + 1px 光标锚点
 *   + 复用 Layer 定位/关闭栈的 `role="menu"` 表面
 * @position 菜单族组件；行/子组件与 DropdownMenu 共用（官方 index 别名 re-export）。
 *
 * 键盘（官方同）：方向键/Home/End/typeahead、Enter/Space 合成 click 激活、
 * Escape 关闭（Layer 关闭栈）、Tab 关闭；打开时焦点落到第一行。
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {
  computed,
  nextTick,
  onBeforeUnmount,
  watch,
  ref,
  useAttrs,
  useSlots,
  type CSSProperties,
} from 'vue';
import {Layer, resolveAnchor, useLayerId} from '../Layer';
import {currentGesture, listenForGestures} from '../Layer/gestureCounter';
import {noteOutsideDismissal} from '../Layer/outsidePress';
import {useLongPress} from '../../composables/useLongPress';
import {useMenuPress} from '../../composables/useMenuPress';
import {useAdaptivePresentation} from '../../composables/useAdaptivePresentation';
import {useIsHydrating} from '../../composables/useIsHydrating';
import {containsAlongFlatTree, deepActiveElementFor} from '../../composables/flatTree';
import {isHTMLElement, isNode} from '../../composables/nodeType';
import {MenuBottomSheet, MenuBottomSheetWithoutActionList, preloadMenuBottomSheetActionList} from '../DropdownMenu/lazyMenuBottomSheet';
import MenuSurfaceProvider from '../DropdownMenu/MenuSurfaceProvider';
import MenuDrillTree from '../DropdownMenu/MenuDrillTree.vue';
import {useMenuDrillIn} from '../DropdownMenu/useMenuDrillIn';
import {cx, themeProps, toStyle} from '../../utils';
import {
  MENU_ITEM_SELECTOR,
  useMenuKeyboard,
  useMenuOverflow,
  type DropdownMenuContextValue,
} from '../DropdownMenu';
import {
  registerEnglishFallback,
  useComponentTranslator,
} from '../../i18n';
import english from '../../i18n/generated-english/ContextMenu/ContextMenu.generated';
import {renderContextItems} from './renderContextItems';
import type {ContextMenuProps} from './ContextMenu.types';

registerEnglishFallback(english);

defineOptions({name: 'AstryxContextMenu', inheritAttrs: false});

// 官方 `ContextMenuProps = DataProps | CompoundProps`（items 与 menuContent
// 互斥的联合）；Vue 运行时按扁平 props 读取，items/menuContent 都按可选处理。
const props = withDefaults(defineProps<ContextMenuProps>(), {
  triggerAs: 'div',
  size: 'md',
  isDisabled: false,
  presentation: 'popover',
});

const t = useComponentTranslator();

/** 官方 `labelFromProps ?? t('@astryx.contextMenu.label')` = "Context menu"。 */
const resolvedLabel = computed(() => props.label ?? t('@astryx.contextMenu.label'));

const emit = defineEmits<{
  (e: 'openChange', isOpen: boolean): void;
}>();

const attrs = useAttrs();
const slots = useSlots();
const TriggerContent = () => props.children;
const presentation = useAdaptivePresentation(() => props.presentation);
const usesSheet = computed(() => presentation.value === 'bottom-sheet');
const isHydrating = useIsHydrating();
watch([usesSheet, isHydrating, () => props.items !== undefined], ([sheet, hydrating, hasItems]) => {
  if (sheet && !hydrating && hasItems) preloadMenuBottomSheetActionList();
}, {flush: 'post'});
const menuId = useLayerId();

const triggerEl = ref<HTMLElement | null>(null);
const cursorAnchorEl = ref<HTMLElement | null>(null);
const menuEl = ref<HTMLElement | null>(null);
const isOpen = ref(false);
const rootOpen = () => isOpen.value;
const {drillIn, setHost: setDrillHost} = useMenuDrillIn(() => rootOpen() && !usesSheet.value, () => triggerEl.value);
const anchorPosition = ref({left: 0, top: 0});
/** 打开前聚焦的元素：关闭时还给它（官方同）。 */
let previouslyFocused: HTMLElement | null = null;
let cancelOpenFocus: (() => void) | undefined;
let openingGesture: number | null = null;

const dataTestid = computed(() => getDataTestId(props));
const menuTheme = computed(() => themeProps('context-menu'));

function setTriggerEl(instance: unknown): void {
  triggerEl.value = resolveAnchor(instance);
  listenForGestures(triggerEl.value?.ownerDocument);
}

const triggerAttrs = computed(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown>;
  return rest;
});

/**
 * 官方 styles.trigger 走 StyleX 类（不是内联样式），因此基础规则放在
 * `.astryx-context-menu__trigger` 的 CSS 里；这里只合并调用方 triggerXstyle。
 */
const triggerStyle = computed(() => toStyle(props.triggerXstyle));

const cursorAnchorStyle = computed<CSSProperties>(() => ({
  left: `${anchorPosition.value.left}px`,
  top: `${anchorPosition.value.top}px`,
}));

const resolvedContent = computed(() => {
  if (props.items !== undefined) {
    return {render: () => renderContextItems(props.items ?? [])};
  }
  return {render: () => slots['menu-content']?.() ?? props.menuContent ?? []};
});

const keyboard = useMenuKeyboard({
  container: menuEl,
  reachesDisabledItems: true,
  hasPaging: true,
  focusFollowsLastInput: true,
  onEscape: closeMenu,
  onTab: closeMenu,
});

function closeMenu(): void {
  if (!isOpen.value) return;
  cancelOpenFocus?.();
  cancelOpenFocus = undefined;
  isOpen.value = false;
  openingGesture = null;
  menuPress.cancel();
  emit('openChange', false);
  const focusTarget = previouslyFocused;
  previouslyFocused = null;
  if (!usesSheet.value && focusTarget != null && focusTarget.isConnected) {
    focusTarget.focus();
  }
}

function handleLayerOpenChange(next: boolean): void {
  if (next === isOpen.value) return;
  if (next) {
    isOpen.value = true;
    emit('openChange', true);
  } else {
    closeMenu();
  }
}

function focusFirstAfterOpen(): void {
  const menu = menuEl.value;
  if (!menu) return;
  cancelOpenFocus?.();
  const focus = () => {
    cancelOpenFocus = undefined;
    if (!isOpen.value || menuEl.value !== menu) return;
    if (!keyboard.focusFirst()) menu.focus({preventScroll: true});
  };
  const view = menu.ownerDocument.defaultView;
  if (typeof view?.requestAnimationFrame === 'function') {
    const frame = view.requestAnimationFrame(focus);
    cancelOpenFocus = () => view.cancelAnimationFrame(frame);
  } else {
    void nextTick(focus);
  }
}

onBeforeUnmount(() => cancelOpenFocus?.());

/** Keep the one-pixel anchor on the inside edge of its containing block. */
function keepAnchorInside(offset: number, size: number): number {
  return offset > size - 1 && offset <= size ? Math.max(size - 1, 0) : offset;
}

function openAtLocalPoint(localX: number, localY: number, base: DOMRect | null): void {
  anchorPosition.value = {
    left: base ? keepAnchorInside(localX, base.width) : localX,
    top: base ? keepAnchorInside(localY, base.height) : localY,
  };
  if (isOpen.value) {
    if (!usesSheet.value) focusFirstAfterOpen();
    return;
  }
  const active = deepActiveElementFor(triggerEl.value);
  previouslyFocused = isHTMLElement(active) ? active : triggerEl.value;
  isOpen.value = true;
  emit('openChange', true);
}

function getAnchorBaseRect(): DOMRect | null {
  const base = cursorAnchorEl.value?.offsetParent;
  return (isHTMLElement(base) ? base : triggerEl.value)?.getBoundingClientRect() ?? null;
}

function handleTriggerContextMenu(event: MouseEvent): void {
  if (props.isDisabled) return;
  event.preventDefault();
  const pointerType = (event as Partial<PointerEvent>).pointerType;
  const gesture = currentGesture();
  if (isOpen.value && gesture === openingGesture) return;
  openingGesture = pointerType === 'touch' ? gesture : null;
  const rect = getAnchorBaseRect();
  const isKeyboardInvoked = event.clientX === 0 && event.clientY === 0 && event.detail === 0;
  let localX = 0;
  let localY = rect?.height ?? 0;
  if (rect != null && isKeyboardInvoked) {
    const trigger = triggerEl.value?.getBoundingClientRect();
    localX = trigger ? trigger.left - rect.left : 0;
    localY = trigger ? trigger.bottom - rect.top : rect.height;
  } else if (rect != null) {
    localX = event.clientX - rect.left;
    localY = event.clientY - rect.top;
  }
  openAtLocalPoint(localX, localY, rect);
}

const {
  onTouchStart: handleTouchStart,
  onTouchMove: handleTouchMove,
  onTouchEnd: handleTouchEnd,
  onTouchCancel: handleTouchCancel,
} = useLongPress(() => ({
  disabled: props.isDisabled,
  onLongPress(point) {
    const gesture = currentGesture();
    if (isOpen.value && openingGesture === gesture) return;
    const rect = getAnchorBaseRect();
    openingGesture = gesture;
    openAtLocalPoint(point.x - (rect?.left ?? 0), point.y - (rect?.top ?? 0), rect);
  },
}));

// A context popover is manual so a right-button release cannot light-dismiss it.
watch([isOpen, usesSheet, menuEl], ([open, sheet, menu], _previous, onCleanup) => {
  if (!open || sheet || !menu) return;
  const doc = menu.ownerDocument;
  const root = menu.getRootNode();
  const tree = root !== doc ? root : null;
  const judged = new WeakSet<Event>();
  const outside = (event: Event) => {
    if (judged.has(event)) return;
    judged.add(event);
    const target = event.composedPath()[0] ?? event.target;
    if (currentGesture() === openingGesture || (isNode(target) && containsAlongFlatTree(menu, target))) return;
    noteOutsideDismissal(doc);
    closeMenu();
  };
  doc.addEventListener('mousedown', outside);
  tree?.addEventListener('mousedown', outside);
  onCleanup(() => {
    doc.removeEventListener('mousedown', outside);
    tree?.removeEventListener('mousedown', outside);
  });
}, {flush: 'post'});

// ---- 菜单 ----------------------------------------------------------------
function handleMenuKeyDown(event: KeyboardEvent): void {
  if (event.defaultPrevented) return;
  if (event.key === 'Tab' && !keyboard.ownsEvent(event)) {
    closeMenu();
    return;
  }
  keyboard.onKeyDown(event);
}

function handleMenuContextMenu(event: MouseEvent): void {
  // 菜单内再次右键不打开浏览器菜单（官方同）。
  event.preventDefault();
}

const hasOverflow = useMenuOverflow(menuEl, resolvedContent, () => isOpen.value && !usesSheet.value);
const menuPress = useMenuPress(() => ({
  menuRef: menuEl,
  itemSelector: MENU_ITEM_SELECTOR,
  isEnabled: isOpen.value && !usesSheet.value,
  onDismiss: closeMenu,
}));

const menuClass = computed(() =>
  cx(
    'astryx-context-menu',
    hasOverflow.value && 'astryx-context-menu__scrolls',
    themeProps('context-menu').class,
    props.className,
    (attrs.class as string | undefined) ?? undefined,
  ),
);

/**
 * 官方 `styles.popover` / `styles.popoverCustomWidth` 编译为类 + 内联私有变量：
 * 宽度只写 CSS 变量，`min-width` 由消费类读取（ADR-4）。
 */
const popoverWidthClass = computed(() =>
  props.menuWidth
    ? 'astryx-context-menu__custom-width'
    : 'astryx-context-menu__popover',
);
const popoverWidthStyle = computed<CSSProperties | undefined>(() => {
  if (!props.menuWidth) return undefined;
  const width = typeof props.menuWidth === 'number' ? `${props.menuWidth}px` : props.menuWidth;
  return {'--astryx-context-menu-custom-width': String(width)} as CSSProperties;
});

const sheetClass = computed(() => [
  'astryx-context-menu--sheet',
  'astryx-context-menu__sheet-inset',
  props.className,
  attrs.class,
]);
const surfaceStyle = computed(() => toStyle(props.xstyle));

const menuContext: DropdownMenuContextValue = {
  drillIn,
  get menuSize() {
    return props.size;
  },
  closeMenu,
  get menuLabel() {
    return resolvedLabel.value;
  },
};

defineExpose({
  el: triggerEl,
  isOpen,
  show: () => openAtLocalPoint(0, 0, getAnchorBaseRect()),
  hide: closeMenu,
  close: closeMenu,
});
</script>

<style>
@layer astryx-base {
  /* ---- trigger 包裹元素 + 光标锚点（官方 styles.trigger / cursorAnchor） ---- */
  .astryx-context-menu__trigger {
    position: relative;
    -webkit-touch-callout: none;
    -webkit-user-select: none;
    user-select: none;
  }
  .astryx-context-menu__cursor-anchor {
    position: absolute;
    width: 1px;
    height: 1px;
    pointer-events: none;
  }

  /* ---- 菜单表面（官方 ContextMenu.styles.menu） --------------------------- */
  .astryx-context-menu {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0-5);
    max-height: min(300px, min(calc(100vh - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-block-start, 0px) - var(--astryx-layer-inset-block-end, 0px)), var(--_layer-keyboard-max-block-size, 100vh)));
    max-height: min(300px, min(calc(100dvb - calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px)) - calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))), var(--_layer-keyboard-max-block-size, 100dvb)));
    overflow-y: auto;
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
    background-color: var(--color-background-popover);
    box-shadow: var(--shadow-low);
    opacity: 1;
    transition-property: opacity;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    user-select: none;
    -webkit-touch-callout: none;
    /* 可容纳时只允许捏合缩放；溢出时允许纵向平移（官方 fits / scrolls）。 */
    touch-action: pinch-zoom;
  }
  .astryx-context-menu__scrolls {
    touch-action: pan-y pinch-zoom;
    overscroll-behavior: contain;
  }
  @media (forced-colors: active) {
    .astryx-context-menu {
      border-width: 1px;
      border-style: solid;
      border-color: CanvasText;
    }
  }
  .astryx-context-menu__popover {
    min-width: 160px;
  }
  .astryx-context-menu__custom-width {
    min-width: var(--astryx-context-menu-custom-width);
  }

  /* ---- bottom-sheet 呈现（官方 sheet* 样式） ------------------------------ */
  .astryx-context-menu.astryx-context-menu--sheet {
    max-width: none;
    max-height: none;
    box-shadow: none;
    touch-action: auto;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0-5);
    width: 100%;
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
    background-color: var(--color-background-surface);
    outline: none;
    user-select: none;
  }
  .astryx-context-menu--sheet.astryx-context-menu__sheet-inset {
    padding-top: var(--spacing-1);
    padding-bottom: var(--spacing-1);
    padding-inline: calc(var(--spacing-1) + var(--spacing-1));
    --container-padding-block-start: var(--spacing-1);
    --container-padding-block-end: var(--spacing-1);
    --container-padding-inline-start: calc(var(--spacing-1) + var(--spacing-1));
    --container-padding-inline-end: calc(var(--spacing-1) + var(--spacing-1));
  }
  .astryx-context-menu__sheet-header {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: var(--spacing-1);
    margin-bottom: var(--spacing-2);
  }
  .astryx-context-menu__sheet-root-heading {
    margin-inline-start: var(--spacing-3);
  }
  .astryx-context-menu__sheet-view-heading {
    outline: none;
  }
}
</style>

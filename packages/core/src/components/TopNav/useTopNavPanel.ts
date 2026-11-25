// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, inject, nextTick, onBeforeUnmount, ref, shallowRef, watch, type ComponentPublicInstance, type InjectionKey} from 'vue';
import {observeContent} from '../../composables/sharedMutationObserver';
import {useMenuPress} from '../../composables/useMenuPress';
import {useMenuHover} from '../DropdownMenu/useMenuHover';
import {useMenuOverflow} from '../DropdownMenu/useMenuOverflow';
import {MENU_ITEM_SELECTOR, MENU_ROW_SELECTOR} from '../DropdownMenu/menuItemRoles';
import {useListFocus} from '../../composables/useListFocus';
import {subscribeInput} from '../../utils/inputStream';
import {trackInteractionModalityIn} from '../../utils/interactionModality';
import {resolveAnchor} from '../Layer';
import type {LayerDismissReason} from '../Layer/Layer.types';
import {playTopNavPanelEntrance, prepareTopNavPanel, stopTopNavPanelMotion} from './topNavPanelMotion';

export const TopNavPanelHandoff: InjectionKey<(dismiss: () => void) => () => void> =
  Symbol('TopNavPanelHandoff');

export interface UseTopNavPanelOptions {
  layerId: string;
  showDelay?: number | (() => number);
  hideDelay?: number | (() => number);
  onOpenChange?: (isOpen: boolean) => void;
  itemSelector?: string;
  hasNestedMenu?: boolean;
  usePress?: boolean;
  menuContent?: () => unknown;
  animate?: boolean;
  hasNativeInvoker?: () => boolean;
  isEnabled?: () => boolean;
}

export function useTopNavPanel(options: UseTopNavPanelOptions) {
  const handoff = inject(TopNavPanelHandoff, null);
  const isOpen = ref(false);
  const anchorEl = shallowRef<HTMLElement | null>(null);
  const triggerEl = shallowRef<HTMLElement | null>(null);
  const panelEl = shallowRef<HTMLElement | null>(null);
  let panelLayerEl: HTMLElement | null = null;
  let releaseHandoff: (() => void) | undefined;

  watch(anchorEl, (anchor, _previous, cleanup) => {
    if (!anchor) return;
    const doc = anchor.ownerDocument;
    cleanup(trackInteractionModalityIn(doc));
    // The page's press feedback already feeds its window. A secondary window
    // needs its own shared pointer stream for menu selection.
    const view = doc.defaultView;
    if (view && (typeof window === 'undefined' || view !== window)) {
      for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'] as const) {
        cleanup(subscribeInput(view, type, () => undefined));
      }
    }
  }, {flush: 'post'});

  const itemSelector = options.itemSelector ?? MENU_ROW_SELECTOR;
  const isEnabled = () => options.isEnabled?.() !== false;
  const nativeInvoker = () => options.hasNativeInvoker?.() === true ? options.layerId : undefined;
  const hover = useMenuHover(() => ({
    show: () => open(),
    hide: () => close(false),
    isOpen: isOpen.value,
    isEnabled: isEnabled(),
    showDelay: typeof options.showDelay === 'function' ? options.showDelay() : options.showDelay,
    hideDelay: typeof options.hideDelay === 'function' ? options.hideDelay() : options.hideDelay,
    itemSelector,
    popoverId: nativeInvoker(),
    flyoutRef: panelEl,
  }));
  const press = options.usePress ? useMenuPress({
    menuRef: hover.menuRef,
    itemSelector: MENU_ITEM_SELECTOR,
    onDismiss: hover.close,
  }) : null;

  const listFocus = options.usePress ? useListFocus({
    itemSelector,
    boundarySelector: '[role="menu"]',
    hasRovingTabIndex: true,
  }) : null;
  const overflow = press ? useMenuOverflow(hover.menuRef, options.menuContent, isOpen) : null;
  const menuTouchStyle = computed(() => overflow?.value
    ? {touchAction: 'pan-y pinch-zoom', overscrollBehavior: 'contain'}
    : {touchAction: 'pinch-zoom'});

  function setMenuEl(el: Element | ComponentPublicInstance | null): void {
    const menu = resolveAnchor(el);
    if (hover.menuRef.value === menu) return;
    hover.menuRef.value = menu;
    if (!listFocus) return;
    listFocus.listRef.value = menu;
  }

  if (listFocus) {
    watch(hover.menuRef, (menu, _previous, onCleanup) => {
      if (!menu) return;
      function repairTabStop(): void {
        if (hover.menuRef.value !== menu) return;
        const items = listFocus!.getItems();
        const enabled = items.filter(item => item.getAttribute('aria-disabled') !== 'true');
        const stop = enabled.find(item => item.contains(menu!.ownerDocument.activeElement))
          ?? enabled.find(item => item.tabIndex === 0)
          ?? enabled[0];
        for (const item of items) item.tabIndex = item === stop ? 0 : -1;
      }
      repairTabStop();
      onCleanup(observeContent(menu, repairTabStop));
    }, {flush: 'post'});
  }

  function open(focus = false): void {
    if (!isEnabled()) return;
    if (!isOpen.value) {
      if (options.animate !== false) releaseHandoff = handoff?.(dismissForHandoff);
      isOpen.value = true;
    }
    if (focus) void nextTick(hover.focusMenu);
  }

  function dismissForHandoff(): void {
    close(false);
  }

  function close(returnFocus = true): void {
    hover.cancel();
    if (!isOpen.value) return;
    isOpen.value = false;
    releaseHandoff?.();
    releaseHandoff = undefined;
    if (returnFocus) triggerEl.value?.focus({preventScroll: true});
  }

  function handleTriggerKeyDown(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.target !== event.currentTarget || !isEnabled()) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      open(true);
    }
  }

  function handleLayerOpenChange(value: boolean): void {
    if (value) open();
    else close(false);
  }

  // 面板入场动画（P1-M3：共享 motion 层）：post flush 保证面板元素已挂进
  // Layer 根元素（模板 ref 回调时父链可能尚未就绪），prepare 再把 CSS 播放
  // 关掉并写入入场起点。
  watch(
    panelEl,
    panel => {
      stopTopNavPanelMotion(panelLayerEl);
      panelLayerEl = options.animate === false ? null : prepareTopNavPanel(panel);
      if (panel == null || panelLayerEl == null) {
        return;
      }
      const layer = panelLayerEl;
      // Layer 在 post-flush 之后才 showPopover，下一拍再播放入场；期间面板已在
      // 入场起点，首帧不会闪。
      void nextTick(() => {
        if (panelEl.value === panel) {
          playTopNavPanelEntrance(layer);
        }
      });
    },
    {flush: 'post'},
  );


  watch(isOpen, value => {
    if (!value) press?.cancel();
    options.onOpenChange?.(value);
  });
  watch(isEnabled, enabled => { if (!enabled) close(false); });
  onBeforeUnmount(() => {
    releaseHandoff?.();
    stopTopNavPanelMotion(panelLayerEl);
  });

  return {
    isOpen,
    anchorEl,
    triggerEl,
    panelEl,
    menuEl: hover.menuRef,
    layerId: options.layerId,
    invoker: nativeInvoker,
    setAnchorEl(el: Element | ComponentPublicInstance | null): void {
      anchorEl.value = resolveAnchor(el);
    },
    setTriggerEl(el: Element | ComponentPublicInstance | null): void {
      triggerEl.value = resolveAnchor(el);
      hover.setTriggerEl(triggerEl.value);
    },
    setPanelEl(el: Element | ComponentPublicInstance | null): void {
      panelEl.value = resolveAnchor(el);
      if (!options.hasNestedMenu) setMenuEl(panelEl.value);
    },
    setMenuEl,
    open,
    close,
    focusFirst: hover.focusMenu,
    handleTriggerClick(event: MouseEvent): void {
      if (!event.defaultPrevented) hover.triggerProps.onClick(event);
    },
    handleTriggerKeyDown,
    handleTriggerEnter: hover.triggerProps.onMouseEnter,
    handleTriggerLeave: hover.triggerProps.onMouseLeave,
    handlePanelEnter: hover.contentProps.onMouseEnter,
    handlePanelLeave: hover.contentProps.onMouseLeave,
    handlePanelKeyDown: hover.contentProps.onKeyDown,
    handleMenuFocus: listFocus?.handleFocus,
    menuTouchStyle,
    menuPressProps: press && options.hasNestedMenu ? {
      ...press.menuProps,
      onPointerDown(event: PointerEvent): void {
        const target = event.target instanceof Element ? event.target.closest(MENU_ITEM_SELECTOR) : null;
        if (target?.closest('[role="menu"]') === hover.menuRef.value) {
          press.menuProps.onPointerDown(event);
        }
      },
    } : press?.menuProps,
    handleLayerOpenChange,
    handleLayerDismiss(reason: LayerDismissReason): void {
      const panel = panelEl.value;
      if (reason === 'escape' && panel?.contains(panel.ownerDocument.activeElement)) {
        triggerEl.value?.focus({preventScroll: true});
      }
    },
  };
}

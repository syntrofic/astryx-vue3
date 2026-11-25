<script setup lang="ts">
import {computed, inject, mergeProps, provide, useAttrs} from 'vue';
import {MENU_PRESS_MARKER, useMenuPress} from '../../composables/useMenuPress';
import {themeProps, toStyle} from '../../utils';
import {useMenuOverflow} from '../DropdownMenu/useMenuOverflow';
import {useInternalListFocus} from '../../composables/useListFocus';
import {useTypeahead} from '../Selector/hooks';
import RenderNode from '../TopNav/renderNode';
import {
  NavHeadingDismissContext,
  NavHeadingMenuContext,
  NavHeadingMenuHostContext,
  useNavHeadingCloseContext,
} from './NavMenuContext';
import type {NavHeadingMenuProps} from './NavHeadingMenu.types';

defineOptions({name: 'NavHeadingMenu', inheritAttrs: false});
const props = withDefaults(defineProps<NavHeadingMenuProps>(), {size: 'md'});
const attrs = useAttrs();
function rootAttrs() {
  const {onKeydown: _key, onKeydownCapture: _capture, onPointerdown: _pointer, ...rest} = attrs;
  return rest;
}

function callListener(listener: unknown, event: Event): void {
  if (Array.isArray(listener)) {
    for (const entry of listener) callListener(entry, event);
  } else if (typeof listener === 'function') {
    listener(event);
  }
}

const host = inject(NavHeadingMenuHostContext, false);
const close = useNavHeadingCloseContext()?.closeMenu;
const dismiss = inject(NavHeadingDismissContext, null)?.dismiss;
const rows = '[role="menuitem"]';
const enabledRows = `${rows}:not([aria-disabled="true"])`;
const {listRef: root, getItems, handleKeyDown, focusItem} = useInternalListFocus<HTMLDivElement>({
  itemSelector: rows,
  reachesDisabledItems: true,
  orientation: 'vertical',
  onEscape: close,
});
const typeahead = useTypeahead({
  getItemLabels: () => getItems().map(item => item.textContent),
  getCurrentIndex: () => getItems().findIndex(item => item.contains(item.ownerDocument.activeElement)),
  onMatch: focusItem,
});
const press = useMenuPress({menuRef: root, itemSelector: enabledRows, onDismiss: close ?? dismiss});
const overflow = useMenuOverflow(root, () => props.children, true);
const pressMarker = {[MENU_PRESS_MARKER]: ''};
const theme = computed(() => themeProps('nav-heading-menu', {size: props.size}));
const inlineStyle = computed(() => toStyle(props.xstyle, props.style, props.minWidth == null ? undefined : {
  minWidth: typeof props.minWidth === 'number' ? `${props.minWidth}px` : props.minWidth,
}));

provide(NavHeadingMenuContext, {
  get size() { return props.size; },
  closeMenu: () => close?.(),
});

const preventedInCapture = new WeakSet<KeyboardEvent>();
function handleCapture(event: KeyboardEvent): void {
  props.onKeyDownCapture?.(event);
  callListener(attrs.onKeydownCapture, event);
  if (event.defaultPrevented) preventedInCapture.add(event);
}

function handleMenuKeyDown(event: KeyboardEvent): void {
  const wasPreventedByDescendant = event.defaultPrevented && !preventedInCapture.has(event);
  props.onKeyDown?.(event);
  callListener(attrs.onKeydown, event);
  if (event.defaultPrevented && !wasPreventedByDescendant) return;
  const focused = root.value?.ownerDocument.activeElement;
  if ((event.key === 'Enter' || event.key === ' ') &&
    focused instanceof HTMLElement && focused.matches(rows) && root.value?.contains(focused)) {
    event.preventDefault();
    focused.click();
    return;
  }
  if (typeahead.onKeyDown(event)) event.preventDefault();
  else handleKeyDown(event);
}

function handlePointerDown(event: PointerEvent): void {
  props.onPointerDown?.(event);
  callListener(attrs.onPointerdown, event);
  if (!event.defaultPrevented && event.target instanceof Element && event.target.closest(enabledRows)) {
    press.menuProps.onPointerDown(event);
  }
}

defineExpose({el: root});
</script>

<template>
  <div
    ref="root"
    v-bind="mergeProps(rootAttrs(), theme, pressMarker)"
    :class="[`astryx-nav-heading-menu--${size}`, className, overflow && 'astryx-nav-heading-menu--scrolls']"
    :style="inlineStyle"
    :role="host ? 'none' : 'menu'"
    @keydown.capture="handleCapture"
    @keydown="handleMenuKeyDown"
    @pointerdown="handlePointerDown">
    <slot><RenderNode :node="children" /></slot>
  </div>
</template>

<style>
@layer astryx-base {
  .astryx-nav-heading-menu {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0-5);
    touch-action: pinch-zoom;
  }
  .astryx-nav-heading-menu--sm { min-width: 160px; }
  .astryx-nav-heading-menu--md { min-width: 200px; }
  .astryx-nav-heading-menu--lg { min-width: 240px; }

  .astryx-nav-heading-menu--scrolls {
    touch-action: pan-y pinch-zoom;
    overscroll-behavior: contain;
  }
}
</style>

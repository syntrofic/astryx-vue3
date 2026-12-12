<template>
  <button
    ref="rootEl"
    v-bind="rootAttrs"
    :class="[rootClass, props.className, $attrs.class]"
    type="button"
    aria-haspopup="menu"
    :aria-expanded="isOpen ? 'true' : 'false'"
    :aria-controls="menuId"
    data-tab-menu=""
    :tabindex="hasSelectedOption ? 0 : -1"
    @click="handleToggle">
    <span aria-hidden="true" :class="hoverClass" />
    <span class="astryx-tab-menu__label">
      <span class="astryx-tab-menu__label-text">{{ triggerLabel }}</span>
      <span aria-hidden="true" class="astryx-tab-menu__label-sizer">{{ triggerLabel }}</span>
    </span>
    <span aria-hidden="true" class="astryx-tab-menu__chevron">
      <Icon icon="chevronDown" size="sm" color="inherit" :xstyle="chevronStyle" />
    </span>
    <span
      v-if="hasSelectedOption"
      class="astryx-tab-indicator"
      data-selected="selected" />
  </button>
  <MenuPopup />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/TabList/TabMenu.tsx（487 行）

/**
 * @file TabMenu.vue
 * @input props: label / options / xstyle
 * @output 触发器和单选菜单浮层，选中 option 时触发器渲染 indicator。
 * @position Tab 家族的溢出菜单触发器；必须位于 TabList 内。
 *
 * 行为逐条对齐官方（关闭态）：
 * - trigger label：选中的 option label，否则 `label`；
 * - 有选中 option 时 tabindex=0（拥有 Tab stop），否则 -1；
 * - indicator 用 themeProps('tab-indicator')（类 astryx-tab-indicator + data-selected）。
 *
 */

import {computed, h, nextTick, onScopeDispose, shallowRef, useAttrs, useId, watch} from 'vue';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import {useListFocus} from '../../composables/useListFocus';
import {Icon, renderIconSlot} from '../Icon';
import {useMenuPress} from '../../composables/useMenuPress';
import {MENU_ITEM_SELECTOR, useMenuOverflow} from '../DropdownMenu';
import {usePopoverInternal} from '../Popover';
import {tabEdgeStop} from '../Layout/edgeCompensation.internal.stylex';
import {useTabListContext} from './TabListContext';
import type {TabMenuProps} from './TabMenu.types';

defineOptions({name: 'AstryxTabMenu', inheritAttrs: false});

const props = withDefaults(defineProps<TabMenuProps>(), {
  options: () => [],
  xstyle: undefined,
});

const attrs = useAttrs();
const ctx = useTabListContext();
const menuId = useId();


const selectedOption = computed(() =>
  props.options.find(option => option.value === ctx.value),
);
const hasSelectedOption = computed(() => selectedOption.value != null);
const triggerLabel = computed(() => selectedOption.value?.label ?? props.label);

const rootEl = shallowRef<HTMLButtonElement | null>(null);
let exitedByTab = false;
const popover = usePopoverInternal({
  ownsOutsidePan: true,
  hasLightDismiss: true,
  hasCloseButton: false,
  hasAutoFocus: false,
  role: 'none',
  onShow: focusMenu,
  onHide: () => {
    if (!exitedByTab) rootEl.value?.focus();
    exitedByTab = false;
  },
});
const isOpen = computed(() => popover.isOpen);
watch(rootEl, popover.triggerRef, {flush: 'sync'});
const {listRef: menuEl, handleFocus, handleKeyDown, focusFirst} = useListFocus<HTMLDivElement>({
  hasRovingTabIndex: true,
  itemSelector: MENU_ITEM_SELECTOR,
  boundarySelector: '[role="menu"], [popover]',
  onEscape: popover.hide,
});
const hasOverflow = useMenuOverflow(menuEl, () => props.options.length, isOpen);
const menuPress = useMenuPress({
  menuRef: menuEl,
  itemSelector: MENU_ITEM_SELECTOR,
  onDismiss: popover.hide,
});

let cancelFocus: (() => void) | undefined;
function cancelMenuFocus(): void {
  cancelFocus?.();
  cancelFocus = undefined;
}

watch(isOpen, open => {
  if (!open) {
    menuPress.cancel();
    cancelMenuFocus();
  }
});
onScopeDispose(cancelMenuFocus);

function focusMenu(): void {
  cancelMenuFocus();
  const view = rootEl.value?.ownerDocument.defaultView;
  const focus = () => {
    cancelFocus = undefined;
    if (isOpen.value) focusFirst();
  };
  if (typeof view?.requestAnimationFrame === 'function') {
    const frame = view.requestAnimationFrame(focus);
    cancelFocus = () => view.cancelAnimationFrame(frame);
  } else {
    void nextTick(focus);
  }
}

function handleToggle(event: MouseEvent): void {
  popover.toggle();
  if (!event.defaultPrevented) (attrs.onClick as ((event: MouseEvent) => void) | undefined)?.(event);
}

function handleMenuKeyDown(event: KeyboardEvent): void {
  if (!event.defaultPrevented && event.key === 'Tab') {
    exitedByTab = true;
    popover.hide();
    rootEl.value?.focus();
    return;
  }
  handleKeyDown(event);
}

function selectOption(value: string): void {
  ctx.onChange(value);
  popover.hide();
}

const callerAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    onClick: _onClick,
    ...rest
  } = attrs as Record<string, unknown> & {class?: unknown; style?: unknown};
  return rest;
});

const themedData = computed(() => themeProps('tab-menu'));

const rootAttrs = computed(() => {
  const out: Record<string, unknown> = {};
  Object.assign(out, callerAttrs.value);
  const style = rootStyle.value;
  if (style != null) out['style'] = style;
  return out;
});

const rootClass = computed(() =>
  cx(
    themedData.value.class,
    tabEdgeStop.stop,
    hasSelectedOption.value && 'astryx-tab-menu--selected',
    `astryx-tab-menu--size-${ctx.size}`,
  ),
);

const hoverClass = computed(() =>
  cx('astryx-tab-menu__hover', `astryx-tab-menu__hover--size-${ctx.size}`),
);
const chevronStyle = computed(() => ({transitionProperty: 'transform'}) as Record<string, string>);
const rootStyle = computed(() => toStyle(props.xstyle, attrs.style as XStyle));

function MenuPopup() {
  return popover.render(() => h('div', {
    ...themeProps('tab-menu-dropdown'),
    ...menuPress.menuProps,
    id: menuId,
    ref: (value: unknown) => { menuEl.value = value as HTMLDivElement | null; },
    role: 'menu',
    'aria-label': props.label,
    class: [
      themeProps('tab-menu-dropdown').class,
      hasOverflow.value ? 'astryx-tab-menu__scrollable' : null,
    ],
    onKeydown: handleMenuKeyDown,
    onFocusin: handleFocus,
  }, [
    h('span', {role: 'presentation', class: 'astryx-tab-menu__heading'}, props.label),
    ...props.options.map(option => {
      const selected = ctx.value === option.value;
      return h('div', {
        key: option.value,
        ...themeProps('tab-menu-item'),
        role: 'menuitemradio',
        tabindex: -1,
        'aria-checked': selected,
        class: [themeProps('tab-menu-item').class, selected && 'astryx-tab-menu__item-selected'],
        onClick: () => selectOption(option.value),
        onKeydown: (event: KeyboardEvent) => {
          if (!event.defaultPrevented && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            selectOption(option.value);
          }
        },
      }, [
        h('span', {class: 'astryx-tab-menu-item__content'}, [
          option.icon ? renderIconSlot(option.icon, {size: 'sm', color: 'secondary'}) : null,
          option.label,
        ]),
        selected ? h(Icon, {icon: 'check', size: 'sm', color: 'accent'}) : null,
      ]);
    }),
  ]), {placement: 'below', alignment: 'start'});
}

defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* ---- trigger ---- */
  .astryx-tab-menu {
    position: relative;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--spacing-1);
    isolation: isolate;
    --_tab-inset-inline-start: var(--spacing-3);
    --_tab-inset-inline-end: var(--spacing-3);
    padding-inline: var(--_tab-inset-inline-start) var(--_tab-inset-inline-end);
    outline-offset: 0;
    background-color: transparent;
    border-width: 0;
    border-style: none;
    border-radius: var(--radius-element);
    font-family: inherit;
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    font-weight: var(--font-weight-normal);
    color: var(--color-text-secondary);
    cursor: pointer;
    text-decoration: none;
    transition-property: color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }

  .astryx-tab-menu:where(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  .astryx-tab-menu--selected {
    color: var(--color-text-primary);
    font-weight: var(--font-weight-semibold);
  }

  /* ---- hoverBg ---- */
  .astryx-tab-menu.astryx-tab-list__edge-stop:focus-visible {
    outline-offset: calc(0px - var(--focus-outline-width) - 2px);
  }
  .astryx-tab-menu__hover {
    z-index: -1;
    position: absolute;
    inset: 0;
    margin: auto;
    width: 100%;
    border-radius: var(--radius-element);
    pointer-events: none;
    background-color: transparent;
    transition-property: background-color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }

  @media (hover: hover) {
    .astryx-tab-menu:hover .astryx-tab-menu__hover {
      background-color: var(--color-overlay-hover);
    }
  }

  .astryx-tab-menu__hover--size-sm {
    min-height: var(--size-element-sm);
  }

  .astryx-tab-menu__hover--size-md {
    min-height: var(--size-element-md);
  }

  .astryx-tab-menu__hover--size-lg {
    min-height: var(--size-element-lg);
  }

  /* ---- label ---- */
  .astryx-tab-menu__label {
    position: relative;
    display: inline-grid;
    align-items: center;
    align-self: stretch;
  }

  .astryx-tab-menu__label-text {
    grid-row-start: 1;
    grid-column-start: 1;
  }

  .astryx-tab-menu__label-sizer {
    grid-row-start: 1;
    grid-column-start: 1;
    visibility: hidden;
    pointer-events: none;
    font-weight: var(--font-weight-semibold);
  }

  /* ---- indicator（复用 astryx-tab-indicator 稳定类 + TabMenu 的 icon-primary 颜色） ---- */
  .astryx-tab-menu .astryx-tab-indicator[data-selected='selected'] {
    background-color: var(--color-icon-primary);
    opacity: 1;
  }

  /* ---- chevron ---- */
  .astryx-tab-menu__chevron {
    width: var(--spacing-4);
    height: var(--spacing-4);
    flex-shrink: 0;
  }

  .astryx-tab-menu__chevron > * {
    transition-property: transform;
    transition-duration: calc(var(--duration-fast) * (1 - var(--_astryx-reduced-motion, 0)));
    transition-timing-function: var(--ease-standard);
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-tab-menu__chevron > * { transition-duration: 0s; }
  }

  .astryx-tab-menu[aria-expanded='true'] .astryx-tab-menu__chevron > * {
    transform: rotate(180deg);
  }

  /* ---- 菜单表面与选项 ---- */
  .astryx-tab-menu-dropdown {
    user-select: none;
    touch-action: pinch-zoom;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0-5);
    padding-block: var(--spacing-1);
    padding-inline: var(--spacing-1);
  }

  .astryx-tab-menu-dropdown.astryx-tab-menu__scrollable {
    touch-action: pan-y pinch-zoom;
    overscroll-behavior: contain;
    overflow-y: auto;
  }

  .astryx-tab-menu-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-2);
    padding-block: var(--spacing-2);
    padding-inline: var(--spacing-3);
    border-radius: var(--radius-element);
    font-family: inherit;
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    font-weight: var(--font-weight-normal);
    color: var(--color-text-primary);
    cursor: pointer;
    transition-property: background-color;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    background-color: transparent;
  }

  .astryx-tab-menu-item:where(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  @media (hover: hover) {
    .astryx-tab-menu-item:hover:where(:not(:disabled, [aria-disabled='true'])) {
      background-color: var(--color-overlay-hover);
    }
  }

  .astryx-tab-menu__item-selected.astryx-tab-menu-item {
    font-weight: var(--font-weight-medium);
  }

  .astryx-tab-menu-item__content {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
  }

  .astryx-tab-menu-item__checkmark {
    flex-shrink: 0;
    width: 16px;
    height: 16px;
    color: var(--color-icon-primary);
  }

  .astryx-tab-menu__heading {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-secondary);
    padding-block: var(--spacing-1);
    padding-inline: var(--spacing-3);
  }

  /* ---- sizeStyles ---- */
  .astryx-tab-menu--size-sm {
    min-height: var(--size-element-sm);
  }

  .astryx-tab-menu--size-md {
    min-height: var(--size-element-md);
  }

  .astryx-tab-menu--size-lg {
    min-height: var(--size-element-lg);
  }
}
</style>

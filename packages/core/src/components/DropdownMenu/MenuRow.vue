<template>
  <Item
    ref="itemRef"
    v-bind="forwardedAttrs()"
    :as="linkRootAs"
    :role="role"
    :tabindex="-1"
    :draggable="isLink ? false : undefined"
    :aria-checked="ariaCheckedValue"
    :data-size="size"
    :data-variant="isDestructive ? 'destructive' : undefined"
    :href="href"
    :target="target"
    :rel="rel"
    :is-disabled="isDisabled"
    :class="rootClass"
    :xstyle="xstyle"
    :label="label"
    :description="description"
    :end-content="endContent"
    :on-click="handleClick"
    @auxclick="onAuxClick"
    @mousedown="onMouseDown"
    @pointermove="onPointerMove">
    <template v-if="$slots.marker" #marker>
      <slot name="marker" />
    </template>
    <template v-if="$slots['start-content']" #startContent>
      <slot name="start-content" />
    </template>
    <template v-if="$slots.label" #label>
      <slot name="label" />
    </template>
    <template v-if="$slots.description" #description>
      <slot name="description" />
    </template>
    <template v-if="$slots['end-content']" #endContent>
      <slot name="end-content" />
    </template>
  </Item>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Item/Item.tsx（菜单行组合子集）

/**
 * @file MenuRow.vue
 * @input label / description / endContent / href / target / rel / isDisabled /
 *   role / size / variant / ariaChecked / xstyle + 具名插槽（marker /
 *   start-content / label / description / end-content）
 * @output 菜单行 DOM（**内部组件，不导出**）：直接组合 Item —— 与官方
 *   DropdownMenuItem / CheckboxItem / RadioItem / SubMenu 的
 *   `<Item role="menuitem*">` 同构：
 *   root（div 或 link 组件 = a）+ [marker 裸子元素] + [startContent]
 *   + content（label + description）+ [endContent]；role / tabindex=-1 /
 *   aria-checked / aria-disabled / data-* 契约由 Item 与调用方 attrs 共同输出。
 * @position DropdownMenu 家族内部；MenuItem / CheckboxItem / RadioItem / SubMenu 共用。
 *
 * 本文件只保留「菜单行」独有的三件事（官方在四个菜单组件里各自写的部分）：
 * - 主题契约：`astryx-dropdown-menu-item` + `data-size` / `data-variant`
 *   （对应官方 `themeProps('dropdown-menu-item', {size, variant})`）；
 * - 链接行的浏览器导航判定：修饰键点击 / 中键点击交给浏览器，行仍通知父级关闭；
 * - 鼠标 hover 把焦点移到行上（`focusMenuItemOnHover`），以及禁用行不夺焦点。
 * 行结构、density/align 默认值、按压反馈（`data-astryx-pressable`）、
 * 链接根（`as` = link 组件 + href）、禁用行的 aria-disabled 全部交给 Item。
 */

import {computed, useAttrs, useTemplateRef} from 'vue';
import {composeEventHandlers, cx} from '../../utils';
import {focusForLastInput} from '../../utils/focusReturn';
import {Item} from '../Item';
import {useLinkComponent} from '../Link';
import {isModifiedClick} from './menuItemRoles';
import type {MenuRowProps} from './MenuRow.types';

defineOptions({name: 'AstryxMenuRow', inheritAttrs: false});

const props = withDefaults(defineProps<MenuRowProps>(), {
  role: 'menuitem',
  size: 'md',
  variant: 'default',
  isDisabled: false,
  ariaChecked: null,
  label: undefined,
  description: undefined,
  endContent: undefined,
  xstyle: undefined,
});

const attrs = useAttrs();
const linkComponent = useLinkComponent();
const itemRef = useTemplateRef<InstanceType<typeof Item>>('itemRef');
defineExpose({el: computed(() => itemRef.value?.el ?? null)});

/**
 * 转交给 Item 的调用方 attrs（id / aria-* / data-* / style / 事件监听…）。
 * class 由下面单独合并（Item 从 attrs 里取 class 与 style；这里只去掉 class，
 * 避免与 rootClass 重复；style 保持原样交给 Item 合并 xstyle）。
 */
function forwardedAttrs() {
  const {class: _class, onAuxclick: _auxclick, onAuxClick: _auxClick,
    onMousedown: _mousedown, onMouseDown: _mouseDown,
    onPointermove: _pointermove, onPointerMove: _pointerMove, ...rest} = attrs;
  return rest;
}

function callerHandlers<E extends Event>(...keys: string[]): ((event: E) => void)[] {
  return keys.flatMap(key => {
    const value = attrs[key];
    return (Array.isArray(value) ? value : [value]).filter(
      (handler): handler is (event: E) => void => typeof handler === 'function',
    );
  });
}

function onAuxClick(event: MouseEvent): void {
  composeEventHandlers(handleAuxClick, ...callerHandlers<MouseEvent>('onAuxclick', 'onAuxClick'))(event);
}

function onMouseDown(event: MouseEvent): void {
  composeEventHandlers(...callerHandlers<MouseEvent>('onMousedown', 'onMouseDown'), handleMouseDown)(event);
}

function onPointerMove(event: PointerEvent): void {
  composeEventHandlers(handlePointerMove, ...callerHandlers<PointerEvent>('onPointermove', 'onPointerMove'))(event);
}

/**
 * 行根类：主题契约类 `astryx-dropdown-menu-item`（Item 自己输出 `astryx-item`）。
 * 空状态修饰类只用于内部样式，parity 归一化忽略。
 */
const rootClass = computed(() =>
  cx(
    attrs.class as string | undefined,
    'astryx-dropdown-menu-item',
    isDestructive.value && 'astryx-dropdown-menu-item--destructive',
    props.isDisabled && 'astryx-dropdown-menu-item--disabled',
  ),
);

/** 有地址时根元素是应用的 link 组件（官方 `as={href != null ? LinkComponent : undefined}`）。 */
const linkRootAs = computed(() =>
  props.href != null ? linkComponent.value : undefined,
);
const isLink = computed(() => props.href != null);
const isDestructive = computed(() => props.variant === 'destructive');

/**
 * aria-checked：可选中行输出字符串 true/false；普通 menuitem 不输出该属性
 * （默认 null；显式默认值抵消 Vue 对 Boolean prop 的缺省 false 转换）。
 */
const ariaCheckedValue = computed<string | undefined>(() =>
  props.ariaChecked == null ? undefined : String(props.ariaChecked),
);

/**
 * 行的点击：禁用行吞掉默认行为（不导航、不触发调用方回调，官方同）；
 * 链接行上的修饰键点击交给浏览器（新标签页等），菜单仍随行关闭。
 */
function handleClick(event: MouseEvent): void {
  if (props.isDisabled) {
    event.preventDefault();
    return;
  }
  if (isLink.value && isModifiedClick(event)) {
    // 浏览器自己处理这次导航；行仍然「行动了」，菜单随之关闭。
    props.onSelect?.(event, {isBrowserNavigation: true});
    return;
  }
  props.onSelect?.(event, {isBrowserNavigation: false});
}

/** 中键点击只发 `auxclick`：菜单仍需关闭（官方同）。 */
function handleAuxClick(event: MouseEvent): void {
  if (props.isDisabled) {
    event.preventDefault();
    return;
  }
  if (!isLink.value || event.button !== 1) return;
  props.onSelect?.(event, {isBrowserNavigation: true});
}

/** 禁用行不夺焦点（官方 keepDisabledRowUnfocused）。 */
function handleMouseDown(event: MouseEvent): void {
  if (props.isDisabled) event.preventDefault();
}

/**
 * 鼠标移动到行上时把焦点移到该行：hover 与键盘导航共用一个焦点高亮，
 * 而不是另画 `:hover` 背景导致两行同时高亮（官方 focusMenuItemOnHover）。
 */
function handlePointerMove(event: PointerEvent): void {
  if (props.isDisabled || event.pointerType !== 'mouse') return;
  const el = event.currentTarget as HTMLElement | null;
  if (el == null || el === el.ownerDocument.activeElement) return;
  focusForLastInput(el, {preventScroll: true});
}
</script>

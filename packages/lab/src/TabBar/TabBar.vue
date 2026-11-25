<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed, h, ref, shallowRef, useAttrs, useId, useSlots} from 'vue';
import {Icon} from '@syntrofic/core/Icon';
import {useTranslator} from '@syntrofic/core/i18n';
import {useListFocus} from '@syntrofic/core/composables';
import {themeProps} from '@syntrofic/core/utils';
import {badgedName, hasBadge, isDisabledItem, maxTabs, overflowItems, readItems, type TabBarItemProps} from './items';
import {scrollPanelToTop} from './panelScroll';
import {itemWidthCss, naturalWidth} from './tabBarModel';
import {tabBar} from './uikitTabBar';
import {useTabBarLens} from './useTabBarLens';
import type {TabBarProps} from './TabBar.types';

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<TabBarProps>(), {moreValue: 'more'});
const t = useTranslator();
const slots = useSlots();
const attrs = useAttrs();
const id = useId();
const root = ref<HTMLDivElement | null>(null);
const {listRef, handleKeyDown, handleFocus} = useListFocus<HTMLDivElement>({
  itemSelector: '[role="tab"]', orientation: 'horizontal', hasRovingTabIndex: true,
});
let rendered: {items: TabBarItemProps[]; moreSelected: boolean; selected: number} = {
  items: [], moreSelected: false, selected: -1,
};

function read() {
  const all = readItems(slots.default?.());
  const overflow = overflowItems(all);
  const moreSelected = overflow.length > 0 &&
    (props.value === props.moreValue || overflow.some(item => item.value === props.value));
  const items: TabBarItemProps[] = overflow.length ? [...all.slice(0, maxTabs - 1), {
    value: props.moreValue, label: t('@astryx.tabBar.more'), icon: h(Icon, {icon: 'moreHorizontal', size: 'lg'}),
  }] : all;
  return {items, moreSelected, selected: moreSelected ? maxTabs - 1 : items.findIndex(item => item.value === props.value)};
}

function choose(item: TabBarItemProps | undefined, moreSelected: boolean) {
  if (!item || isDisabledItem(item)) return;
  if (item.value === props.value || (item.value === props.moreValue && moreSelected)) {
    if (item.value === props.value && root.value) scrollPanelToTop(root.value.ownerDocument, item.panelId);
    props.onReselect?.(item.value);
  } else props.onChange(item.value);
}

const px = (number: number) => `${number}px`;
const inset = px(tabBar.itemInset);
const pitch = (count: number) => count > 1
  ? `((100cqw - ${px(2 * tabBar.itemInset)} - ${itemWidthCss(count)}) / ${count - 1})` : '0px';
const center = (index: number, count: number) => count > 1
  ? `${inset} + ${itemWidthCss(count)} / 2 + ${pitch(count)} * ${index}` : '50cqw';

function column(index: number, count: number) {
  if (count <= 1) return {insetInlineStart: 0, width: '100cqw', '--box-start': `calc(50cqw - ${itemWidthCss(count)} / 2)`};
  const half = `${pitch(count)} / 2`;
  const edge = `calc(${inset} + ${itemWidthCss(count)} / 2 + ${half})`;
  if (index === 0) return {insetInlineStart: 0, width: edge, '--box-start': inset};
  return {insetInlineStart: `calc(${center(index, count)} - ${half})`,
    width: index === count - 1 ? edge : `calc(${pitch(count)})`,
    '--box-start': `calc(${half} - ${itemWidthCss(count)} / 2)`};
}

const keys = (items: TabBarItemProps[]) => JSON.stringify(items.map(item => [item.value, isDisabledItem(item)]));
const lensState = shallowRef({keys: '', count: 0, selected: -1});
let previousKeys = '';
let previousSelection = -1;
const lens = useTabBarLens(listRef, lensState,
  value => choose(rendered.items.find(item => item.value === value), rendered.moreSelected),
  index => isDisabledItem(rendered.items[index]),
);

function face(item: TabBarItemProps, selected: boolean) {
  return [
    h('span', {class: 'astryx-tab-bar__icon', 'aria-hidden': true}, [selected ? item.selectedIcon ?? item.icon : item.icon]),
    h('span', {class: ['astryx-tab-bar__label', selected && 'astryx-tab-bar__label--selected']}, item.label),
  ];
}

const View = () => {
  rendered = read();
  const {items, selected, moreSelected} = rendered;
  const count = items.length;
  const width = `calc(${itemWidthCss(count)})`;
  const restingX = count > 1 ? `calc(${pitch(count)} * ${Math.max(selected, 0)})` : '0px';
  const identity = keys(items);
  if (previousKeys !== identity || previousSelection !== selected) {
    previousKeys = identity;
    previousSelection = selected;
    lensState.value = {keys: identity, count, selected};
  }
  const moving = lens.shown.value;
  const {'aria-label': attrLabel, 'aria-labelledby': attrLabelledBy, ...outerAttrs} = attrs;
  const label = props['aria-label'] ?? attrLabel;
  const labelledBy = props['aria-labelledby'] ?? attrLabelledBy;
  return h('div', {ref: root, ...themeProps('tab-bar'), ...outerAttrs, class: ['astryx-tab-bar', props.className, attrs.class],
    style: [props.xstyle, props.style, attrs.style]}, [
    h('div', {ref: listRef, role: 'tablist', class: 'astryx-tab-bar__capsule', 'aria-orientation': 'horizontal',
      'aria-label': labelledBy == null ? label ?? props.label ?? t('@astryx.tabList.label') : undefined,
      'aria-labelledby': labelledBy, onKeydown: handleKeyDown, onFocusin: handleFocus,
      style: {height: px(tabBar.barHeight), maxWidth: px(naturalWidth(count)), '--item-width': width}}, [
      ...items.map((item, index) => h('button', {
        key: item.value, id: `${id}-tab-${index}`, role: 'tab', type: 'button',
        ...themeProps('tab-bar-item', {selected: index === selected ? 'selected' : null}),
        class: ['astryx-tab-bar-item', 'astryx-tab-bar__item'],
        'aria-selected': index === selected, 'aria-disabled': isDisabledItem(item) || undefined,
        'aria-controls': item.panelId, 'aria-label': badgedName(item, t), 'data-tab-bar-value': item.value,
        tabindex: index === Math.max(selected, 0) ? 0 : -1, style: column(index, count),
        onClick: () => choose(item, moreSelected),
      }, [h('span', {
        class: ['astryx-tab-bar__box', index === selected && !moving && 'astryx-tab-bar__box--selected'],
      }, face(item, index === selected && !moving && !isDisabledItem(item)))])),
      selected >= 0 ? h('div', {class: ['astryx-tab-bar__lens', moving && 'astryx-tab-bar__lens--lifted'],
        'aria-hidden': true, 'data-tab-bar-lens': '', style: {
          '--lens-x': restingX,
          insetInlineStart: count > 1 ? inset : `calc(50cqw - ${itemWidthCss(count)} / 2)`,
        }}, [h('div', {ref: lens.body, class: 'astryx-tab-bar__lens-body', 'data-tab-bar-lens-body': ''}, [
          h('div', {ref: lens.clip, class: 'astryx-tab-bar__lens-clip', 'data-tab-bar-lens-clip': ''}, moving ? [
            h('div', {ref: lens.copy, class: 'astryx-tab-bar__copy', 'data-tab-bar-copy': ''}, [h('div', {class: 'astryx-tab-bar__copy-grid'},
              items.map((item, index) => h('span', {ref: lens.copyItem(item.value), key: item.value, 'data-tab-bar-copy-item': item.value,
                class: ['astryx-tab-bar__copy-item', isDisabledItem(item) && 'astryx-tab-bar__copy-item--disabled'],
                style: {insetInlineStart: `calc(${center(index, count)} - ${itemWidthCss(count)} / 2)`},
              }, face(item, !isDisabledItem(item)))),
            )]),
          ] : []),
        ])]) : null,
      h('div', {class: 'astryx-tab-bar__badges', 'aria-hidden': true}, items.map((item, index) =>
        hasBadge(item.badge) ? h('span', {key: item.value, class: 'astryx-tab-bar__badge', 'data-tab-bar-badge': item.value,
          style: {insetInlineStart: `calc(${center(index, count)} + ${px(tabBar.badge.offsetX)})`,
            top: px(tabBar.itemInset + tabBar.badge.offsetY), height: px(tabBar.badge.height),
            minWidth: px(tabBar.badge.height), paddingInline: px(tabBar.badge.paddingInline),
            fontSize: px(tabBar.badge.fontSize), lineHeight: px(tabBar.badge.height)},
        }, item.badge) : null)),
    ]),
  ]);
};
defineExpose({el: computed(() => root.value)});
</script>
<template><View /></template>

<style>
@layer astryx-base {
  .astryx-tab-bar {
    position: fixed;
    inset-inline: 0;
    bottom: 0;
    padding: 0 21px 21px;
    isolation: isolate;
    display: flex;
    justify-content: center;
    box-sizing: border-box;
    pointer-events: none;
  }
  .astryx-tab-bar__capsule {
    position: relative;
    flex-grow: 1;
    min-width: 0;
    container-type: inline-size;
    pointer-events: auto;
    border-radius: var(--radius-full);
    background: color-mix(in srgb, var(--color-background-popover) 78%, transparent);
    backdrop-filter: blur(16px) saturate(180%);
    box-shadow: var(--shadow-med);
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    --tab-direction: 1;
  }
  .astryx-tab-bar__capsule:dir(rtl) { --tab-direction: -1; }
  .astryx-tab-bar__item {
    position: absolute;
    inset-block: 0;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--color-text-primary);
    font: inherit;
    cursor: pointer;
    outline: none;
  }
  .astryx-tab-bar__item[aria-disabled='true'] { cursor: default; color: var(--color-text-disabled); }
  .astryx-tab-bar__box,
  .astryx-tab-bar__copy-item,
  .astryx-tab-bar__lens {
    position: absolute;
    top: 4px;
    width: var(--item-width);
    height: 54px;
  }
  .astryx-tab-bar__box {
    display: block;
    inset-inline-start: var(--box-start);
    border-radius: var(--radius-full);
  }
  .astryx-tab-bar__item:focus-visible .astryx-tab-bar__box {
    outline: var(--focus-outline-width) var(--focus-outline-style) var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }
  .astryx-tab-bar__box::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: var(--color-overlay-pressed);
    opacity: 0;
    pointer-events: none;
    transition: opacity var(--duration-exit) var(--ease-exit);
  }
  .astryx-tab-bar__item[data-tab-bar-pressed] .astryx-tab-bar__box::before { opacity: 1; transition-duration: 0s; }
  .astryx-tab-bar__box--selected, .astryx-tab-bar__copy-item { color: var(--color-accent); }
  .astryx-tab-bar__item[aria-disabled='true'] .astryx-tab-bar__box,
  .astryx-tab-bar__copy-item--disabled { color: var(--color-text-disabled); }
  .astryx-tab-bar__icon {
    position: absolute;
    inset-inline-start: calc(50% - 14px);
    top: 6px;
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .astryx-tab-bar__label {
    position: absolute;
    inset-inline: 0;
    top: 35px;
    line-height: 12px;
    font-size: 10px;
    font-family: var(--font-family-body);
    font-weight: var(--font-weight-medium);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: center;
  }
  .astryx-tab-bar__label--selected { font-weight: var(--font-weight-semibold); }
  .astryx-tab-bar__lens {
    z-index: -1;
    pointer-events: none;
    translate: calc(var(--tab-direction) * var(--lens-x)) 0;
    transition: translate var(--duration-medium) var(--ease-standard);
  }
  .astryx-tab-bar__lens--lifted { z-index: 1; transition: none; }
  .astryx-tab-bar__lens-body,
  .astryx-tab-bar__lens-clip { position: absolute; inset: 0; border-radius: var(--radius-full); }

  .astryx-tab-bar__lens-clip {
    overflow: hidden;
    background: color-mix(in srgb, var(--color-text-primary) 9%, var(--color-background-popover));
  }
  .astryx-tab-bar__lens-body::before,
  .astryx-tab-bar__lens-clip::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    opacity: 0;
    will-change: var(--astryx-motion-will-change-before, auto);
  }
  .astryx-tab-bar__lens-body::before { box-shadow: var(--shadow-med); }
  .astryx-tab-bar__lens-clip::before {
    background: var(--color-background-popover);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-text-primary) 10%, transparent);
  }
  .astryx-tab-bar__copy {
    position: absolute;
    inset: 0;
  }
  .astryx-tab-bar__copy-grid {
    position: absolute;
    inset-inline-start: -4px;
    top: -4px;
    width: 100cqw;
    height: 62px;
    translate: calc(-1 * var(--tab-direction) * var(--lens-x)) 0;
  }
  .astryx-tab-bar__badges { position: absolute; inset: 0; pointer-events: none; z-index: 2; }
  .astryx-tab-bar__badge {
    position: absolute;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    border-radius: var(--radius-full);
    white-space: nowrap;
    font-family: var(--font-family-body);
    font-weight: var(--font-weight-medium);
    font-variant-numeric: tabular-nums;
    background: var(--color-error);
    color: var(--color-on-error);
  }
  @media (pointer: coarse), (prefers-reduced-motion: reduce) {
    .astryx-tab-bar__lens { transition-duration: 0s; }
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-tab-bar__item:not([data-tab-bar-pressed]) .astryx-tab-bar__box::before {
      transition-duration: min(var(--duration-exit), 200ms);
    }
  }
}
</style>

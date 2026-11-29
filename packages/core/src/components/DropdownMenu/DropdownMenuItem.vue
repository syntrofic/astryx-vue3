<template>
  <MenuRow
    ref="rowRef"
    :data-testid="props['data-testid'] ?? props.dataTestid ?? $attrs['data-testid']"
    :class="['astryx-dropdown-menu-item--sized', className]"
    role="menuitem"
    :label="label"
    :description="description"
    :end-content="endContent"
    :href="href"
    :target="target"
    :rel="rel"
    :is-disabled="isDisabled"
    :size="menuSize"
    :variant="variant"
    :xstyle="xstyle"
    :onSelect="handleSelect">
    <template v-if="icon != null" #start-content>
      <MenuIcon :icon="icon" :color="isDestructive ? 'error' : 'secondary'" />
    </template>
    <template v-if="$slots.label" #label><slot name="label" /></template>
    <template v-if="$slots.description" #description><slot name="description" /></template>
    <template v-if="$slots['end-content']" #end-content><slot name="end-content" /></template>
  </MenuRow>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/DropdownMenuItem.tsx（335 行）

/**
 * @file DropdownMenuItem.vue
 * @input icon / label / description / onClick / href / target / rel / isDisabled /
 *   endContent / hasCloseOnSelect / variant / xstyle / 插槽
 * @output 交互式菜单行（role="menuitem"）：图标 + 标签 + 描述 + 行尾内容；
 *   有 href 时根元素是真正的 `<a role="menuitem">`
 * @position DropdownMenu 子组件；键盘导航由父级菜单统一处理。
 *
 * 行为对齐（官方注释逐条）：
 * - 禁用行吞掉 click 的默认行为且不触发调用方回调，也不夺焦点；
 * - 链接行的修饰键点击 / 中键点击交给浏览器（新标签页），行仍会关闭菜单；
 * - 鼠标 hover 把焦点移到行上（单一焦点高亮）；按下反馈由 MenuRow 的
 *   `usePressFeedback` 写入 `data-astryx-press` 运行时属性。
 */

import {computed, useTemplateRef} from 'vue';
import {useDropdownMenuContext} from './menuContext';
import type {DropdownMenuItemProps} from './DropdownMenuItem.types';
import type {MenuRowSelectOptions} from './MenuRow.types';
import MenuRow from './MenuRow.vue';
import MenuIcon from './MenuIcon';

defineOptions({name: 'AstryxDropdownMenuItem'});

const props = withDefaults(defineProps<DropdownMenuItemProps>(), {
  isDisabled: false,
  hasCloseOnSelect: true,
  variant: 'default',
  description: undefined,
  endContent: undefined,
});

const ctx = useDropdownMenuContext();
const menuSize = computed(() => ctx?.menuSize ?? 'md');
const isDestructive = computed(() => props.variant === 'destructive');

function handleSelect(event: MouseEvent, options: MenuRowSelectOptions): void {
  if (props.isDisabled) return;
  // 链接行的修饰键点击是浏览器的（它用自己的方式打开地址），行自己的回调不参与；
  // 菜单仍然关闭：行确实行动了（官方同）。
  if (!options.isBrowserNavigation) {
    props.onClick?.(event);
  }
  if (props.hasCloseOnSelect) {
    ctx?.closeMenu();
  }
}
const rowRef = useTemplateRef<InstanceType<typeof MenuRow>>('rowRef');
defineExpose({el: computed<HTMLElement | null>(() => rowRef.value?.el ?? null)});
</script>

<style>
@layer astryx-base {
  /* 官方 menuItemStyles.root / itemSizeStyles.* / disabled / destructive ---
     官方把 menu 样式放在 Item 的 `xstyle` 里、最后应用（StyleX 同属性后者胜出）；
     Vue 侧 Item.vue 的 density 规则 `.astryx-item[data-density='balanced']`(0,2,0)
     写在后面，会反压 `.astryx-dropdown-menu-item`(0,1,0)。这里用复合选择器
     （.astryx-item.astryx-dropdown-menu-item[data-density] = 0,3,0）显式表达
     「菜单样式覆盖 Item 基座」的方向，不依赖样式表拼接顺序。 */
  .astryx-item.astryx-dropdown-menu-item {
    box-sizing: border-box;
    width: 100%;
    padding-block: var(--spacing-2);
    padding-inline: var(--spacing-2);
    font-family: var(--font-family-body);
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    color: var(--color-text-primary);
    background-color: transparent;
    border-width: 0;
    border-style: none;
    cursor: pointer;
    text-align: start;
    outline-offset: calc(-1 * var(--focus-outline-width));
    /* 官方 menuRowCornerStyles.root：菜单圆角减去菜单内边距，行首尾贴合圆角。 */
    border-start-start-radius: max(0px, calc(var(--_dropdown-menu-radius-start-start, var(--_dropdown-menu-radius-top-left, var(--_dropdown-menu-radius, var(--spacing-2)))) - var(--_dropdown-menu-padding, var(--spacing-1))));
    border-start-end-radius: max(0px, calc(var(--_dropdown-menu-radius-start-end, var(--_dropdown-menu-radius-top-right, var(--_dropdown-menu-radius, var(--spacing-2)))) - var(--_dropdown-menu-padding, var(--spacing-1))));
    border-end-start-radius: max(0px, calc(var(--_dropdown-menu-radius-end-start, var(--_dropdown-menu-radius-bottom-left, var(--_dropdown-menu-radius, var(--spacing-2)))) - var(--_dropdown-menu-padding, var(--spacing-1))));
    border-end-end-radius: max(0px, calc(var(--_dropdown-menu-radius-end-end, var(--_dropdown-menu-radius-bottom-right, var(--_dropdown-menu-radius, var(--spacing-2)))) - var(--_dropdown-menu-padding, var(--spacing-1))));
  }
  /* 官方 menuRowCornerStyles.root 的 `:dir(rtl)` 条件值：逻辑角落到相反的
     物理角变量。官方 StyleX 把 `':dir(rtl)'` 键编译为同一元素上的
     `.x:dir(rtl)` 伪类选择器，不是祖先 `[dir=rtl]` 后代选择器。 */
  .astryx-dropdown-menu-item:dir(rtl) {
    border-start-start-radius: max(0px, calc(var(--_dropdown-menu-radius-start-start, var(--_dropdown-menu-radius-top-right, var(--_dropdown-menu-radius, var(--spacing-2)))) - var(--_dropdown-menu-padding, var(--spacing-1))));
    border-start-end-radius: max(0px, calc(var(--_dropdown-menu-radius-start-end, var(--_dropdown-menu-radius-top-left, var(--_dropdown-menu-radius, var(--spacing-2)))) - var(--_dropdown-menu-padding, var(--spacing-1))));
    border-end-start-radius: max(0px, calc(var(--_dropdown-menu-radius-end-start, var(--_dropdown-menu-radius-bottom-right, var(--_dropdown-menu-radius, var(--spacing-2)))) - var(--_dropdown-menu-padding, var(--spacing-1))));
    border-end-end-radius: max(0px, calc(var(--_dropdown-menu-radius-end-end, var(--_dropdown-menu-radius-bottom-left, var(--_dropdown-menu-radius, var(--spacing-2)))) - var(--_dropdown-menu-padding, var(--spacing-1))));
  }
  .astryx-dropdown-menu-item:focus {
    background-color: var(--_menu-row-focus-paint, var(--color-overlay-hover));
  }
  /* 官方 `focusOutlineStyles.focusVisible`（四个菜单行组件都把它放在 Item 的
     xstyle 第一项）：行自身获得键盘焦点时画标准焦点环。`:focus` 的半透明叠层
     不构成焦点指示（forced colors 下会被页面色替换），键盘打开时官方落在第一行
     且带环；Vue 版原先只有 `:focus` 叠层、缺环（L5 交互态 keyboard open 强差异）。
     rest 状态显式清空 outline（官方默认 width 0 / style none）。 */
  .astryx-item.astryx-dropdown-menu-item {
    outline-width: 0;
    outline-style: none;
  }
  .astryx-item.astryx-dropdown-menu-item:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
  }
  /* 官方行 xstyle 的 focusVisible / outlineOffset 在 StyleX 合并中整条替换 Item 的
     focusWithinOwner（含其 `:has(... :focus-visible)` 条件），菜单行没有「子控件聚焦」
     环；Vue 侧由 Item.vue 的 owner 环规则 `:not(.astryx-dropdown-menu-item)` 类否定
     静态复刻同一定案（菜单行是 hasParentRole 模式，内容纯 span、没有 owner 标记
     控件，运行时也本来不可能命中该环），这里不再需要反向覆盖规则。 */
  @media (hover: hover) {
    .astryx-dropdown-menu-item:active:where(:not(:disabled, [aria-disabled='true'])) {
      background-color: var(--_menu-row-active-paint, var(--color-overlay-pressed));
    }
  }
  .astryx-dropdown-menu-item:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  /* 官方 itemSizeStyles[menuSize] 只组合进 **DropdownMenuItem** 与
     **DropdownMenuSubMenu trigger** 的 xstyle（`menuItemStyles.root` +
     `itemSizeStyles[menuSize]` / `triggerSizeStyles[menuSize]`）；CheckboxItem 与
     RadioItem 的 xstyle 里**没有** size 样式，它们的行高只由 Item 基座
     （density=balanced → paddingBlock 8px）与 marker 指示器高度决定。
     因此 size padding 不能挂在四类行共享的主题类 `.astryx-dropdown-menu-item`
     上（那会把 6px 泄漏给 Checkbox/Radio 行，L5 实测 800×40 vs 800×36）；
     用内部修饰类 `--sized` 标出「官方带 itemSizeStyles 的行」，复合选择器保持
     覆盖方向（docs/02 §15）。修饰类会被 L2 归一化忽略。 */
  .astryx-item.astryx-dropdown-menu-item.astryx-dropdown-menu-item--sized[data-size='sm'] {
    padding-block: var(--spacing-1);
    padding-inline: var(--spacing-2);
  }
  .astryx-item.astryx-dropdown-menu-item.astryx-dropdown-menu-item--sized[data-size='md'] {
    padding-block: var(--spacing-1-5);
  }
  .astryx-item.astryx-dropdown-menu-item.astryx-dropdown-menu-item--sized[data-size='lg'] {
    padding-block: var(--spacing-2);
  }
  .astryx-dropdown-menu-item[data-disabled='disabled'],
  .astryx-dropdown-menu-item--disabled {
    opacity: 0.5;
    cursor: default;
  }
  /* 官方 menuItemStyles.destructive：只改文本/图标颜色，hover/focus 背景保持中性。 */
  .astryx-dropdown-menu-item[data-variant='destructive'] {
    color: var(--color-text-error);
    --_item-label-color: var(--color-text-error);
    --_item-description-color: var(--color-text-error);
  }
}
</style>

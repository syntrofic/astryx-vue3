<template>
  <DropdownMenu
    ref="menu"
    :class="menuClassName"
    :class-name="menuClassName"
    :xstyle="xstyle"
    :style="style"
    :is-menu-open="isMenuOpen"
    :on-open-change="onOpenChange"
    :placement="placement"
    :alignment="alignment"
    :presentation="presentation"
    :button="buttonProps"
    :items="items"
    :has-chevron="false"
    :data-testid="dataTestid" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/MoreMenu/MoreMenu.tsx（195 行）

/**
 * @file MoreMenu.vue
 * @input items / label / variant / size / icon / isDisabled / placement /
 *   alignment / presentation / isMenuOpen / onOpenChange / xstyle / className
 * @output 三点图标 trigger 的溢出菜单：DropdownMenu 的薄包装（图标按钮默认值）
 * @position 菜单族组件；行为/键盘/ARIA 全部来自 DropdownMenu。
 *
 * 与官方的差异（docs/parity/MoreMenu.md）：
 * - 官方 Button 的 tooltip（= label）由 Button 的 Tooltip/Layer 子系统负责，
 *   这里只透传 `tooltip`；打开态置空由 DropdownMenu 处理；
 * - `pickDataAttributes(rest)`：本组件把调用方 data-* 放进 trigger 的 Button props。
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {useSize} from '../SizeContext';
import {
  computed,
  defineComponent,
  useAttrs,
  useTemplateRef,
  type CSSProperties,
  type VNode,
  type VNodeChild,
} from 'vue';
import {DropdownMenu} from '../DropdownMenu';
import {useIcon} from '../Icon';
import type {DropdownMenuButtonProps} from '../DropdownMenu';
import {
  registerEnglishFallback,
  useComponentTranslator,
} from '../../i18n';
import english from '../../i18n/generated-english/MoreMenu/MoreMenu.generated';
import type {MoreMenuProps} from './MoreMenu.types';

registerEnglishFallback(english);

defineOptions({name: 'AstryxMoreMenu', inheritAttrs: false});

const props = withDefaults(defineProps<MoreMenuProps>(), {
  variant: 'ghost',
  isDisabled: false,
  // Boolean prop 缺省会被 Vue 转成 false；DropdownMenu 用 `isMenuOpen !== undefined`
  // 判定受控，false 会被当成「受控关闭」→ 点击只上报、菜单永远打不开。
  // 与 DropdownMenu 同款：显式默认 undefined，保留「未传 = 非受控」语义。
  isMenuOpen: undefined,
});

const size = useSize(() => props.size, 'md');

const attrs = useAttrs();
const menu = useTemplateRef<{triggerEl: HTMLButtonElement | null}>('menu');
defineExpose({el: computed(() => menu.value?.triggerEl ?? null)});
const t = useComponentTranslator();

/** 官方 `labelFromProps ?? t('@astryx.moreMenu.label')` = "More options"。 */
const label = computed(() => props.label ?? t('@astryx.moreMenu.label'));

const dataTestid = computed(() => getDataTestId(props));

/**
 * 官方 `stableClassName('more-menu')` 恒定作用于菜单元素，调用方 className 追加在后。
 * （SSR 不可见，打开态生效；主题可按 `.astryx-more-menu` 覆写。）
 */
const menuClassName = computed(() =>
  props.className != null && props.className !== ''
    ? `astryx-more-menu ${props.className}`
    : 'astryx-more-menu',
);
/** 调用方 data-* 走 Button props（官方 `pickDataAttributes(rest)`）。 */
const dataAttributes = computed(() => {
  const out: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(attrs as Record<string, unknown>)) {
    if (key.startsWith('data-') && key !== 'data-testid') {
      out[key] = value as string | undefined;
    }
  }
  return out;
});

/**
 * Pass the resolved artwork to Button as its default icon.
 */
const moreIconNode = useIcon('moreHorizontal');
const DefaultMoreIcon = defineComponent({
  name: 'AstryxMoreMenuDefaultIcon',
  setup() {
    return () => moreIconNode.value;
  },
});

const buttonProps = computed<DropdownMenuButtonProps>(() => ({
  ...dataAttributes.value,
  label: label.value,
  icon: (props.icon as DropdownMenuButtonProps['icon']) ?? DefaultMoreIcon,
  variant: props.variant,
  size: size.value,
  isDisabled: props.isDisabled,
  tooltip: label.value,
  isIconOnly: true,
}));

/** 官方透传 style / xstyle / className 到 DropdownMenu（作用于菜单元素）。 */
const style = computed<CSSProperties | undefined>(
  () => (attrs.style as CSSProperties | undefined) ?? undefined,
);
</script>

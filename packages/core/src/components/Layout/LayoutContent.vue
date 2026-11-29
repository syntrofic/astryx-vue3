<template>
  <div
    ref="rootEl"
    v-bind="theme"
    :class="[rootClasses, props.className]"
    :style="toStyle(props.xstyle)"
    :role="regionRole"
    :aria-label="regionAriaLabel">
    <slot><ContentFallback /></slot>
  </div>
</template>

<script setup lang="ts">
import {computed, defineComponent, type VNodeChild} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {useScrollRegionProps} from '../../composables/useScrollRegionProps';
import type {LayoutContentProps} from './LayoutContent.types';
import {useLayoutContainer, useLayoutSlots} from './contexts';
import {classes, layoutStyleKey, spacingKey} from './layoutStyles';

/**
 * LayoutContent — Layout 的可滚动主内容区。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/Layout/LayoutContent.tsx`（254 行）。
 * DOM：单根 div（`astryx-layout-content`），role/aria-label 来自
 * `useScrollRegionProps`（`composables/useScrollRegionProps.ts`，镜像官方
 * `hooks/useScrollRegionProps.ts`）：无 caller role 且可滚动且内容溢出时，
 * region 变成命名 group（caller `label` 优先，否则译文
 * `@astryx.scrollRegion.label`，英文 "Content"）。SSR 下不测量（`overflows`
 * 初始 false），因此不输出 role/aria-label，与官方初始渲染逐字符一致。
 */
defineOptions({name: 'LayoutContent', inheritAttrs: true});

const props = withDefaults(defineProps<LayoutContentProps>(), {
  isScrollable: true,
});

/** 默认插槽缺省时的 `children` prop 回退：渲染位直出（与 ButtonGroup 同一模式）。 */
const ContentFallback = defineComponent({
  setup: () => () => props.children as VNodeChild,
});

const slots = useLayoutSlots();
const container = useLayoutContainer();

/**
 * 官方 `useScrollRegionProps({isScrollable, role, label})` + `useMergedRefs(ref, region.ref)`：
 * Vue 版 composable 返回的 `elementRef` 直接作根模板 ref（同时 expose 为 `el`）。
 */
const {elementRef: rootEl, role: regionRole, ariaLabel: regionAriaLabel} =
  useScrollRegionProps({
    isScrollable: () => props.isScrollable,
    role: () => props.role,
    label: () => props.label,
  });

const isZeroPadding = computed(() => props.padding === 0);
const theme = computed(() =>
  themeProps('layout-content', {container: container.value ?? undefined}),
);

const rootClasses = computed(() => {
  const s = slots.value;
  return classes(
    layoutStyleKey('content'),
    !s.hasStart && !isZeroPadding.value && props.padding == null && layoutStyleKey('noStart'),
    !s.hasEnd && !isZeroPadding.value && props.padding == null && layoutStyleKey('noEnd'),
    !s.hasHeader &&
      !isZeroPadding.value &&
      props.padding == null &&
      layoutStyleKey('LayoutContent.styles.noHeader'),
    !s.hasFooter &&
      !isZeroPadding.value &&
      props.padding == null &&
      layoutStyleKey('LayoutContent.styles.noFooter'),
    props.isScrollable && layoutStyleKey('LayoutContent.styles.scrollable'),
    isZeroPadding.value && layoutStyleKey('LayoutContent.styles.fullBleed'),
    props.padding != null && layoutStyleKey(`paddingStyles.${spacingKey(props.padding)}`),
    props.padding != null &&
      layoutStyleKey(`containerPaddingInlineVarStyles.${spacingKey(props.padding)}`),
    props.padding != null &&
      layoutStyleKey(`containerPaddingBlockStartVarStyles.${spacingKey(props.padding)}`),
    props.padding != null &&
      layoutStyleKey(`containerPaddingBlockEndVarStyles.${spacingKey(props.padding)}`),
    !s.hasStart &&
      !s.hasEnd &&
      !isZeroPadding.value &&
      layoutStyleKey('constrainedNoPanelsStart'),
    !s.hasStart &&
      !s.hasEnd &&
      !isZeroPadding.value &&
      layoutStyleKey('constrainedNoPanelsEnd'),
    s.hasStart &&
      !s.hasEnd &&
      !isZeroPadding.value &&
      layoutStyleKey('constrainedSingleStartPanel'),
    !s.hasStart &&
      s.hasEnd &&
      !isZeroPadding.value &&
      layoutStyleKey('constrainedSingleEndPanel'),
    layoutStyleKey('containerBlockBleedStyles.publish'),
  );
});

defineExpose({el: rootEl});
</script>

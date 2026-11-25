<template>
  <div
    ref="rootEl"
    v-bind="theme"
    :class="[rootClasses, props.className]"
    :style="toStyle(props.xstyle)"
    :role="region.role"
    :aria-label="region.ariaLabel">
    <slot />
  </div>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, useTemplateRef} from 'vue';
import {themeProps, toStyle} from '../../utils';
import type {LayoutContentProps} from './LayoutContent.types';
import {useLayoutContainer, useLayoutSlots} from './contexts';
import {classes, layoutStyleKey, spacingKey} from './layoutStyles';

/**
 * LayoutContent — Layout 的可滚动主内容区。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/Layout/LayoutContent.tsx`（254 行）。
 * DOM：单根 div（`astryx-layout-content`），role/aria-label 来自
 * `useScrollRegionProps` 语义：无 caller role 且可滚动且内容溢出时，region 变成
 * 命名 group（默认 "Content"）。SSR 下不测量，因此不输出 role/aria-label。
 *
 * TEMP-PENDING 溢出测量：官方用共享 `observeMainOverflow`（ResizeObserver 单例 +
 * i18n）；Vue 版在 `onMounted` 用最小 ResizeObserver 实现同样的 `overflows` 语义，
 * 文案暂用英文 "Content"（i18n 模块尚未移植）。
 */
defineOptions({name: 'LayoutContent', inheritAttrs: true});

const props = withDefaults(defineProps<LayoutContentProps>(), {
  isScrollable: true,
});

const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
const slots = useLayoutSlots();
const container = useLayoutContainer();
const overflows = ref(false);

let observer: ResizeObserver | null = null;
onMounted(() => {
  const el = rootEl.value;
  if (el == null || !props.isScrollable || props.role != null) return;
  if (typeof ResizeObserver === 'undefined') return;
  const update = () => {
    overflows.value = el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth;
  };
  observer = new ResizeObserver(update);
  observer.observe(el);
  update();
});
onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
});

const hasRole = computed(() => props.role != null);
const isGroup = computed(() => !hasRole.value && props.isScrollable && overflows.value);
const region = computed(() => ({
  role: props.role ?? (isGroup.value ? ('group' as const) : undefined),
  ariaLabel: props.label ?? (isGroup.value ? 'Content' : undefined),
}));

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

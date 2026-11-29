<template>
  <div
    ref="rootEl"
    v-bind="theme"
    :class="[rootClasses, props.className]"
    :style="[sizingStyle, toStyle(props.xstyle)]"
    :data-divider="resolvedHasDivider ? 'true' : undefined"
    :role="props.role"
    :aria-label="props.label">
    <div :class="innerClasses">
      <slot><HeaderContentFallback /></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import {computed, useTemplateRef, defineComponent, type VNodeChild} from 'vue';
import {themeProps, toStyle} from '../../utils';
import type {LayoutHeaderProps} from './LayoutHeader.types';
import {useLayoutContainer, useLayoutDivider} from './contexts';
import {classes, layoutStyleKey, spacingKey} from './layoutStyles';

/**
 * LayoutHeader — Layout 的顶部区域（标题、工具栏、app bar）。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/Layout/LayoutHeader.tsx`（213 行）。
 * DOM：两个 div（外层承载分隔线/尺寸，内层承载 padding 与 contentWidth 约束），
 * 与官方一致；`data-divider="true"` 仅在分隔线可见时输出。
 * 样式声明集中在 `Layout.vue` 的 `<style>`（同一目录，parity:css 按目录聚合比较）。
 */
defineOptions({name: 'LayoutHeader', inheritAttrs: true});

// hasDivider 官方默认是「未提供」（回退到父 Layout 的 defaultHasDividers）；
// Vue 的 Boolean prop 缺失时会 cast 成 false，故显式 default: undefined 保留官方语义。
const props = withDefaults(defineProps<LayoutHeaderProps>(), {hasDivider: undefined});

/** 默认插槽缺省时的 `children` prop 回退：渲染位直出（与 ButtonGroup 同一模式）。 */
const HeaderContentFallback = defineComponent({
  setup: () => () => props.children as VNodeChild,
});

const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
const dividerCtx = useLayoutDivider();
const container = useLayoutContainer();

const resolvedHasDivider = computed(
  () => props.hasDivider ?? dividerCtx.value?.defaultHasDividers ?? false,
);
const isZeroPadding = computed(() => props.padding === 0);

const theme = computed(() =>
  themeProps('layout-header', {container: container.value ?? undefined}),
);

/** 官方 `dynamicStyles.sizing(height ?? null)`：内联 CSS 变量 + 类规则。 */
const sizingStyle = computed(() =>
  props.height != null
    ? {'--astryx-layout-header-height': typeof props.height === 'number' ? `${props.height}px` : props.height}
    : undefined,
);

const rootClasses = computed(() =>
  classes(
    'astryx-layout__header-marker',
    layoutStyleKey('header'),
    props.height != null && layoutStyleKey('LayoutHeader.dynamicStyles.sizing'),
    resolvedHasDivider.value && layoutStyleKey('LayoutHeader.styles.divider'),
  ),
);

const innerClasses = computed(() =>
  classes(
    layoutStyleKey('LayoutHeader.styles.inner'),
    isZeroPadding.value && layoutStyleKey('LayoutHeader.styles.fullBleed'),
    props.padding != null && props.paddingBlockEnd == null &&
      layoutStyleKey(`paddingStyles.${spacingKey(props.padding)}`),
    props.padding != null && props.paddingBlockEnd != null &&
      layoutStyleKey(`paddingInlineStyles.${spacingKey(props.padding)}`),
    props.padding != null && props.paddingBlockEnd != null &&
      layoutStyleKey(`paddingBlockStartStyles.${spacingKey(props.padding)}`),
    props.padding != null &&
      layoutStyleKey(`containerPaddingInlineVarStyles.${spacingKey(props.padding)}`),
    props.padding != null &&
      layoutStyleKey(`containerPaddingBlockStartVarStyles.${spacingKey(props.padding)}`),
    props.padding != null && props.paddingBlockEnd == null &&
      layoutStyleKey(`containerPaddingBlockEndVarStyles.${spacingKey(props.padding)}`),
    props.paddingBlockEnd != null &&
      layoutStyleKey(`paddingBlockEndStyles.${spacingKey(props.paddingBlockEnd)}`),
    props.paddingBlockEnd != null &&
      layoutStyleKey(`containerPaddingBlockEndVarStyles.${spacingKey(props.paddingBlockEnd)}`),
    layoutStyleKey('containerBlockBleedStyles.publish'),
  ),
);

defineExpose({el: rootEl});
</script>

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
      <slot><FooterContentFallback /></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import {computed, useTemplateRef, defineComponent, type VNodeChild} from 'vue';
import {themeProps, toStyle} from '../../utils';
import type {LayoutFooterProps} from './LayoutFooter.types';
import {useLayoutContainer, useLayoutDivider} from './contexts';
import {classes, layoutStyleKey, spacingKey} from './layoutStyles';

/**
 * LayoutFooter — Layout 的底部区域（操作栏、分页、状态栏）。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/Layout/LayoutFooter.tsx`（195 行）。
 * DOM 与 `LayoutHeader` 对称：外层 div 承载分隔线/尺寸，内层 div 承载 padding；
 * `data-divider="true"` 仅在分隔线可见时输出。样式见同目录 `Layout.vue`。
 */
defineOptions({name: 'LayoutFooter', inheritAttrs: true});

// hasDivider 官方默认是「未提供」（回退到父 Layout 的 defaultHasDividers）；
// Vue 的 Boolean prop 缺失时会 cast 成 false，故显式 default: undefined 保留官方语义。
const props = withDefaults(defineProps<LayoutFooterProps>(), {hasDivider: undefined});

/** 默认插槽缺省时的 `children` prop 回退：渲染位直出（与 ButtonGroup 同一模式）。 */
const FooterContentFallback = defineComponent({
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
  themeProps('layout-footer', {container: container.value ?? undefined}),
);

const sizingStyle = computed(() =>
  props.height != null
    ? {'--astryx-layout-footer-height': typeof props.height === 'number' ? `${props.height}px` : props.height}
    : undefined,
);

const rootClasses = computed(() =>
  classes(
    'astryx-layout__footer-marker',
    layoutStyleKey('footer'),
    props.height != null && layoutStyleKey('LayoutFooter.dynamicStyles.sizing'),
    resolvedHasDivider.value && layoutStyleKey('LayoutFooter.styles.divider'),
  ),
);

const innerClasses = computed(() =>
  classes(
    layoutStyleKey('LayoutFooter.styles.inner'),
    isZeroPadding.value && layoutStyleKey('LayoutFooter.styles.fullBleed'),
    props.padding != null && layoutStyleKey(`paddingStyles.${spacingKey(props.padding)}`),
    props.padding != null &&
      layoutStyleKey(`containerPaddingInlineVarStyles.${spacingKey(props.padding)}`),
    props.padding != null &&
      layoutStyleKey(`containerPaddingBlockStartVarStyles.${spacingKey(props.padding)}`),
    props.padding != null &&
      layoutStyleKey(`containerPaddingBlockEndVarStyles.${spacingKey(props.padding)}`),
    layoutStyleKey('containerBlockBleedStyles.publish'),
  ),
);

defineExpose({el: rootEl});
</script>

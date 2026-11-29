<template>
  <div ref="rootEl" v-bind="theme" :class="[rootClasses, props.className]" :style="toStyle(props.xstyle)" role="group" :aria-labelledby="titleId">
    <VisuallyHidden v-if="shouldHideHeader" as="div">
      <span :class="k_titleContainer">
        <span :id="titleId" :class="k_title">{{ title }}</span>
        <span v-if="subtitle" :class="k_subtitle">{{ subtitle }}</span>
      </span>
      <span v-if="hasEndContent" :class="k_SideNavSection_styles_endContent">
        <slot name="endContent"><EndContentNode /></slot>
      </span>
    </VisuallyHidden>
    <div v-else :class="k_header">
      <span :class="k_titleContainer">
        <span :id="titleId" :class="k_title">{{ title }}</span>
        <span v-if="subtitle" :class="k_subtitle">{{ subtitle }}</span>
      </span>
      <span v-if="hasEndContent" :class="k_SideNavSection_styles_endContent">
        <slot name="endContent"><EndContentNode /></slot>
      </span>
    </div>
    <div :class="k_items"><slot><ItemsContent /></slot></div>
  </div>
</template>

<script setup lang="ts">
import {computed, defineComponent, useId, useSlots, useTemplateRef, type VNodeChild} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {VisuallyHidden} from '../VisuallyHidden';
import type {SideNavSectionProps} from './SideNavSection.types';
import {useSideNavCollapse} from './sideNavContexts';
import {sideNavStyleKey} from './sideNavStyles';

/**
 * SideNavSection — 带标题的分组（`role="group"` + `aria-labelledby`）。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/SideNav/SideNavSection.tsx`。
 * 折叠态或用 `isHeaderHidden` 时，标题渲染进 `VisuallyHidden`（仍可被读屏读到）。
 * 样式声明放在 `SideNav.vue` 的 `<style>`（同目录聚合参与 parity:css）。
 */
defineOptions({name: 'SideNavSection', inheritAttrs: true});

const props = withDefaults(defineProps<SideNavSectionProps>(), {
  isHeaderHidden: false,
  // 同上：避免 VNodeChild prop 缺省被布尔转型为 false。
  children: undefined,
  endContent: undefined,
});

const baseId = useId();
const titleId = `${baseId}-title`;
const collapse = useSideNavCollapse();
const shouldHideHeader = computed(() => props.isHeaderHidden || collapse.value.isCollapsed);
const theme = computed(() => themeProps('side-nav-section'));

/** 官方 `{endContent}` 的 Vue 投影：渲染位直出，字符串/数字/VNode/数组都按 ReactNode 语义渲染。 */
const EndContentNode = defineComponent({
  setup: () => () => props.endContent as VNodeChild,
});
/** 默认插槽缺省时的 `children` prop 回退（与 ButtonGroup 同一模式）。 */
const ItemsContent = defineComponent({
  setup: () => () => props.children as VNodeChild,
});
const slots = useSlots();
const hasEndContent = computed(() => props.endContent != null || !!slots.endContent);
const k_titleContainer = sideNavStyleKey('titleContainer');
const k_title = sideNavStyleKey('title');
const k_subtitle = sideNavStyleKey('subtitle');
const k_SideNavSection_styles_endContent = sideNavStyleKey('SideNavSection.styles.endContent');
const k_header = sideNavStyleKey('header');
const k_items = sideNavStyleKey('items');
const rootClasses = sideNavStyleKey('SideNavSection.styles.root');
const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
defineExpose({el: rootEl});
</script>

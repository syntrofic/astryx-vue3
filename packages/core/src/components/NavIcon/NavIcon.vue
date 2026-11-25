<template>
  <span ref="rootEl" v-bind="theme" :class="['astryx-nav-icon__base', props.className]" :style="toStyle(props.xstyle)">
    <slot><IconContent /></slot>
  </span>
</template>

<script setup lang="ts">
import {computed, defineComponent, useTemplateRef} from 'vue';
import {themeProps, toStyle} from '../../utils';
import type {NavIconProps} from './NavIcon.types';

/**
 * NavIcon — 圆形强调色图标容器（导航标题/logo 用）。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/NavIcon/NavIcon.tsx`（~60 行）。
 * DOM：单根 `<span class="astryx-nav-icon">`；支持 `icon` prop 和默认插槽。
 */
defineOptions({name: 'NavIcon', inheritAttrs: true});

const props = defineProps<NavIconProps>();
const rootEl = useTemplateRef<HTMLSpanElement>('rootEl');
const theme = computed(() => themeProps('nav-icon'));
const IconContent = defineComponent({setup: () => () => props.icon});

defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* 官方 NavIcon.tsx styles.base（声明逐条照抄） */
  .astryx-nav-icon__base {
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background-color: var(--color-accent);
    color: var(--color-on-accent);
    flex-shrink: 0;
    width: var(--size-element-md);
    height: var(--size-element-md);
  }
}
</style>

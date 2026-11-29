<template>
  <component :is="as" ref="rootEl" v-bind="rootProps" class="astryx-visually-hidden__clip">
    <slot />
  </component>
</template>

<script setup lang="ts">
import {computed, useAttrs, useTemplateRef} from 'vue';
import type {VisuallyHiddenProps} from './VisuallyHidden.types';

/**
 * VisuallyHidden — 内容进入无障碍树、但视觉上隐藏。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/VisuallyHidden/VisuallyHidden.tsx`。
 * 官方**刻意没有稳定类名 / 主题面**（`themeProps` 未被调用，只输出 StyleX 哈希类），
 * Vue 版因此也不输出 `astryx-visually-hidden` 稳定类，只挂内部 clip 类。
 *
 * 关键行为（逐条照抄官方）：
 * - clip 方案：`position:absolute; width/height:1px; margin:-1px; padding:0;
 *   overflow:hidden; clip:rect(0, 0, 0, 0); white-space:nowrap;
 *   border-style:none; top:0（官方 insetBlockStart，StyleX 编译为 top）; inset-inline-start:0;
 *   pointer-events:none; user-select:none`（用 `clip` 而非 `clip-path`，兼容最广）。
 * - 调用方的 `class` / `style` **被丢弃**（官方接口直接从 BaseProps 移除两者，
 *   运行期也把它们摘掉），`xstyle` 声明但忽略——保证节点不能被「取消隐藏」。
 * - 其余 props（`aria-*`、`role`、`id`、`data-*`、事件）原样透传。
 *
 * 无障碍用法：`<VisuallyHidden>删除</VisuallyHidden>` 作为图标按钮的可访问名，
 * 或 `<VisuallyHidden as="div" aria-live="polite">…</VisuallyHidden>` 作为播报区。
 */
defineOptions({name: 'VisuallyHidden', inheritAttrs: false});

const props = withDefaults(defineProps<VisuallyHiddenProps>(), {as: 'span'});

const attrs = useAttrs();
const rootEl = useTemplateRef<Element>('rootEl');

/**
 * 官方运行期从 rest 中摘掉 `xstyle` / `className` / `style`（即使被强转传入）；
 * Vue 的 `class` / `style` 走 attrs，这里同样丢弃，其余 attrs 透传。
 */
const rootProps = computed(() => {
  const {class: _class, style: _style, ...rest} = attrs;
  return rest;
});

/** 官方 `ref` 转发到渲染元素；Vue 版暴露为 `el`。 */
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* 官方 VisuallyHidden.tsx styles.visuallyHidden —— 逐条照抄，不使用 scoped，
     不在组件端留任何覆写口（官方设计：styling a visually-hidden node is always a mistake）。 */
  .astryx-visually-hidden__clip {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border-style: none;
    top: 0;
    inset-inline-start: 0;
    pointer-events: none;
    user-select: none;
  }
}
</style>

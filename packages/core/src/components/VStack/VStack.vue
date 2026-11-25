<template>
  <Stack ref="stackRef" v-bind="stackProps">
    <slot />
  </Stack>
</template>

<script setup lang="ts">
import {computed, useTemplateRef} from 'vue';
import type {ComponentPublicInstance} from 'vue';
import {Stack} from '../Stack';
import type {VStackProps} from './VStack.types';

/**
 * VStack — 从上到下排列项目的 Stack 便利包装。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/VStack/VStack.tsx`（37 行）。
 * DOM 契约：官方 VStack 直接 `return <Stack direction="vertical" ... />`，
 * 因此根元素就是 **Stack 的根元素** —— `class="astryx-stack"`、
 * `data-direction="vertical"`，**没有** `astryx-vstack` 类。Vue 版保持一致。
 *
 * 别名解析（官方 VStack 内联）：
 * - `hAlign = hAlign ?? align`（交叉轴）
 * - `vAlign = vAlign ?? justify`（主轴）
 */
defineOptions({name: 'VStack'});

const props = defineProps<VStackProps>();
const stackRef = useTemplateRef<ComponentPublicInstance>('stackRef');

/**
 * 传给 Stack 的 props。`...props` 先展开（保持 gap/padding/width/... 原样），
 * 再覆盖官方 VStack 固定的 `direction` 与解析后的 hAlign/vAlign。
 */
const stackProps = computed(() => ({
  ...props,
  direction: 'vertical' as const,
  hAlign: props.hAlign ?? props.align,
  vAlign: props.vAlign ?? props.justify,
}));

/** 官方 `ref` 转发到根元素；Vue 版暴露为 `el`。 */
defineExpose({
  el: computed(() => stackRef.value?.$el as Element | undefined),
});
</script>

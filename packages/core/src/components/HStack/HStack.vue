<template>
  <Stack ref="stackRef" v-bind="stackProps">
    <slot />
  </Stack>
</template>

<script setup lang="ts">
import {computed, useTemplateRef} from 'vue';
import type {ComponentPublicInstance} from 'vue';
import {Stack} from '../Stack';
import type {HStackProps} from './HStack.types';

/**
 * HStack — 沿行内轴排列项目（LTR 左 → 右，RTL 右 → 左）的 Stack 便利包装。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/HStack/HStack.tsx`（37 行）。
 * DOM 契约：官方 HStack 直接 `return <Stack direction="horizontal" ... />`，
 * 因此根元素就是 **Stack 的根元素** —— `class="astryx-stack"`、
 * `data-direction="horizontal"`，**没有** `astryx-hstack` 类。Vue 版保持一致。
 *
 * 别名解析（官方 HStack 内联）：
 * - `hAlign = hAlign ?? justify`（主轴）
 * - `vAlign = vAlign ?? align`（交叉轴）
 */
defineOptions({name: 'HStack'});

const props = defineProps<HStackProps>();
const stackRef = useTemplateRef<ComponentPublicInstance>('stackRef');

/**
 * 传给 Stack 的 props。`...props` 先展开（保持 gap/padding/width/... 原样），
 * 再覆盖官方 HStack 固定的 `direction` 与解析后的 hAlign/vAlign。
 */
const stackProps = computed(() => ({
  ...props,
  direction: 'horizontal' as const,
  hAlign: props.hAlign ?? props.justify,
  vAlign: props.vAlign ?? props.align,
}));

/** 官方 `ref` 转发到根元素；Vue 版暴露为 `el`。 */
defineExpose({
  el: computed(() => stackRef.value?.$el as Element | undefined),
});
</script>

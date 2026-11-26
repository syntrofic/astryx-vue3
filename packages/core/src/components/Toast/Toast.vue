<template>
  <ToastSurface
    v-bind="props"
    :gesture-direction="1"
    @dismiss="forwardDismiss">
    <template v-if="$slots.default" #default>
      <slot />
    </template>
    <template v-if="$slots['end-content']" #end-content>
      <slot name="end-content" />
    </template>
  </ToastSurface>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Toast/Toast.tsx（Toast 包装层，228 行）

/**
 * @file Toast.vue
 * @input ToastProps（type / body / endContent / isAutoHide / autoHideDuration /
 *   isExiting / renderContent；dismiss 事件）
 * @output 透传到内部 ToastSurface，gestureDirection 恒为 1
 * @position 公开的内联 toast 卡片（官方 `export function Toast`）。与官方一致：
 *   视口内部接线 props（announce / timerKey / …）不暴露在本组件上，
 *   由 ToastRow 直接传给 ToastSurface。
 */

import ToastSurface from './ToastSurface.vue';
import type {ToastDismissReason, ToastProps} from './Toast.types';

defineOptions({name: 'AstryxToast'});

const props = withDefaults(defineProps<ToastProps>(), {
  endContent: undefined,
  isExiting: false,
  renderContent: undefined,
});

const emit = defineEmits<{
  (event: 'dismiss', reason: ToastDismissReason): void;
}>();

function forwardDismiss(reason: ToastDismissReason): void {
  emit('dismiss', reason);
}
</script>

<template>
  <ToastViewportHost
    :store="store"
    :position="position"
    :is-top-layer="isTopLayer"
    :inset="inset"
    :layer-inset="layerInset">
    <slot />
  </ToastViewportHost>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Toast/ToastViewport.tsx（公开 provider 组件）

/**
 * @file ToastViewport.vue
 * @input position / maxVisible / inset / layerInset / isTopLayer + 默认插槽
 * @output 渲染应用子树，并向其提供 `useToast()` 需要的 toast 上下文
 * @position Toast 的公开视口组件（官方 index.ts 导出，文档里 hiddenComponents）。
 *
 * 官方用法：`<ToastViewport position="bottomEnd" maxVisible={3}><App /></ToastViewport>`
 * ——toast 堆栈进入 CSS 顶层（popover），在不移动子树的情况下盖在 dialog 之上。
 *
 * LayerProvider 可由注册表挂载视口。本组件读取它的 toast 和 inset 配置作为缺省值。
 */

import {computed} from 'vue';
import {useLayerContext} from '../Layer';
import ToastViewportHost from './ToastViewportHost.vue';
import type {ToastPosition, ToastViewportProps} from './Toast.types';
import {createToastStore, TOAST_VIEWPORT_DEFAULTS} from './toastStore';

defineOptions({name: 'AstryxToastViewport'});

const props = withDefaults(defineProps<ToastViewportProps>(), {
  position: undefined,
  maxVisible: undefined,
  inset: undefined,
  layerInset: undefined,
  isTopLayer: true,
});

const layerContext = useLayerContext();

const position = computed<ToastPosition>(
  () =>
    props.position ??
    layerContext?.toastConfig.position ??
    TOAST_VIEWPORT_DEFAULTS.position,
);

const maxVisible = computed<number>(
  () =>
    props.maxVisible ??
    layerContext?.toastConfig.maxVisible ??
    TOAST_VIEWPORT_DEFAULTS.maxVisible,
);

const layerInset = computed(
  () => props.layerInset ?? layerContext?.inset,
);

const store = createToastStore({
  getMaxVisible: () => maxVisible.value,
});
defineExpose({context: store.context});
</script>

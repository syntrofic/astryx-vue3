<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layer/LayerProvider.tsx

/**
 * @file LayerProvider.vue
 * @input toast / inset
 * @output 向子树提供 Layer 上下文（视口 inset + toast 配置）；自身不产生 DOM
 * @position Layer 模块的 app 级配置入口。
 *
 * 根 provider 在 Toast 宿主已登记时渲染视口。内层可提供自己的 inset，
 * Toast 视口及配置由根 provider 管理。
 */

import {onMounted, provide, ref, watch, type ComponentPublicInstance} from 'vue';
import {createToastQueue, provideToastContext} from '../Toast/toastContext';
import type {ToastContextValue} from '../Toast/Toast.types';
import {registeredToastHost} from './toastHost';
import type {LayerContextValue, LayerProviderProps} from './Layer.types';
import {LAYER_CONTEXT_KEY, useLayerContext} from './layerContext';

defineOptions({name: 'AstryxLayerProvider', inheritAttrs: false});

const props = defineProps<LayerProviderProps>();

const parent = useLayerContext();
const defaultToast = {};

// 用 getter 保持响应式：内联读取 props / 外层上下文，消费处自动追踪。
const context: LayerContextValue = {
  get toastConfig() {
    return parent?.toastConfig ?? props.toast ?? defaultToast;
  },
  get inset() {
    return props.inset ?? parent?.inset;
  },
  isProvider: true,
};

provide(LAYER_CONTEXT_KEY, context);

const toastQueue = parent == null ? createToastQueue() : null;
if (toastQueue) provideToastContext(toastQueue.context);

const mounted = ref(false);
const toastHost = ref<(ComponentPublicInstance & {context?: ToastContextValue}) | null>(null);
onMounted(() => {
  mounted.value = true;
});
watch(toastHost, host => toastQueue?.connect(host?.context ?? null), {flush: 'post'});
</script>

<template>
  <slot />
  <component
    :is="registeredToastHost"
    v-if="mounted && toastQueue && registeredToastHost"
    ref="toastHost"
    v-bind="context.toastConfig"
    :layer-inset="context.inset" />
</template>

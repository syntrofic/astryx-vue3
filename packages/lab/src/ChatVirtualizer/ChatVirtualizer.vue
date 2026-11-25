<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts" generic="T">
// Adapted from Astryx Lab v0.7.17 (MIT). The public surface is a typed,
// generic SFC; the virtualization runtime lives in ChatVirtualizerImpl.
import {useTemplateRef} from 'vue';
import ChatVirtualizerImpl from './ChatVirtualizerImpl';
import type {ChatVirtualizerHandle, ChatVirtualizerProps} from './ChatVirtualizer.types';

defineOptions({inheritAttrs: false});
const props = defineProps<ChatVirtualizerProps<T>>();
const impl = useTemplateRef<ChatVirtualizerHandle>('impl');
defineExpose({
  scrollToDistanceFromBottomPx: (px?: number) => impl.value?.scrollToDistanceFromBottomPx?.(px),
  anchorToKey: (key: string, viewportOffset?: number) => impl.value?.anchorToKey?.(key, viewportOffset),
});
</script>

<template>
  <ChatVirtualizerImpl ref="impl" v-bind="{...$attrs, ...props}">
    <template #item="info"><slot name="item" v-bind="info" /></template>
    <template #default="info"><slot v-bind="info" /></template>
  </ChatVirtualizerImpl>
</template>

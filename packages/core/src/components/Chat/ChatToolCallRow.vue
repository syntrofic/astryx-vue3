<template>
  <template v-if="hasDetail">
    <div>
      <div
        role="button"
        :tabindex="0"
        :aria-expanded="isDetailOpen"
        :aria-controls="isDetailOpen ? detailId : undefined"
        :class="[
          'astryx-chat-tool-calls__call-row',
          'astryx-chat-tool-calls__call-row--clickable',
          {'astryx-chat-tool-calls__call-row--focus-inset': hasClippedFocusRing},
        ]"
        @click="toggleDetail"
        @keydown="handleKeyDown">
        <slot name="row" />
      </div>
      <div v-if="isDetailOpen" :id="detailId" class="astryx-chat-tool-calls__detail-content">
        <slot name="detail" />
      </div>
    </div>
  </template>
  <div v-else class="astryx-chat-tool-calls__call-row">
    <slot name="row" />
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChatToolCallRow.vue
 * @input props: call；slots: row / detail
 * @output 单条 tool call 行（内部组件）：有 resultDetail 时成为可展开的
 *   role="button" 行（Enter/Space 切换，aria-expanded/aria-controls 连线）。
 * @position ChatToolCalls 内部行渲染；官方 CallRow 的 Vue 等价物。
 */

import {computed, ref, useId} from 'vue';
import type {ChatToolCallItem} from './ChatToolCalls.types';

defineOptions({name: 'ChatToolCallRow'});

const props = withDefaults(
  defineProps<{call: ChatToolCallItem; hasClippedFocusRing?: boolean}>(),
  {hasClippedFocusRing: false},
);

const hasDetail = computed(() => props.call.resultDetail != null);
const isDetailOpen = ref(false);
const detailId = useId();

function toggleDetail(): void {
  if (!hasDetail.value) {
    return;
  }
  isDetailOpen.value = !isDetailOpen.value;
}

function handleKeyDown(event: KeyboardEvent): void {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    toggleDetail();
  }
}
</script>

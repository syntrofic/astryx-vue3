<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, useTemplateRef} from 'vue';
import {BottomSheet} from '../BottomSheet';
import TokenizerBottomSheetContent from './TokenizerBottomSheetContent.vue';
import type {TokenizerBottomSheetProps} from './TokenizerBottomSheetProps';
import type {SearchableItem, TokenizerChange} from './Tokenizer.types';

const props = defineProps<TokenizerBottomSheetProps>();
const contentProps = computed(() => {
  const {finalFocusRef: _finalFocusRef, ...rest} = props;
  return rest;
});
const emit = defineEmits<{
  openChange: [open: boolean];
  commit: [items: SearchableItem[], change: TokenizerChange];
}>();
const content = useTemplateRef<InstanceType<typeof TokenizerBottomSheetContent>>('content');

function handleOpenChange(open: boolean): void {
  if (content.value) content.value.handleOpenChange(open);
  else emit('openChange', open);
}
</script>

<template>
  <BottomSheet
    :is-open="isOpen"
    :label="label"
    height="tall"
    :padding="0"
    :final-focus-ref="finalFocusRef ?? null"
    @open-change="handleOpenChange">
    <TokenizerBottomSheetContent
      ref="content"
      v-bind="contentProps"
      @open-change="emit('openChange', $event)"
      @commit="(items, change) => emit('commit', items, change)" />
  </BottomSheet>
</template>

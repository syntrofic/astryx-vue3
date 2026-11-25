<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed, ref} from 'vue';
import EmojiPickerPanel from './EmojiPickerPanel.vue';
import type {EmojiPickerProps} from './EmojiPicker.types';

const props = defineProps<EmojiPickerProps>();
const panel = ref<InstanceType<typeof EmojiPickerPanel> | null>(null);
defineExpose({el: computed(() => panel.value?.el ?? null)});
</script>

<template>
  <EmojiPickerPanel ref="panel" v-bind="props" />
</template>

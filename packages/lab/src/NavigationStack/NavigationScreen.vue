<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {VNodeChild} from 'vue';
import type {NavigationScreenProps} from './types';

defineProps<NavigationScreenProps>();
defineSlots<{
  default?(): VNodeChild;
  end?(): VNodeChild;
  endContent?(): VNodeChild;
  'end-content'?(): VNodeChild;
}>();
</script>

<template>
  <!-- The stack reads this screen descriptor and places its slots. -->
  <slot v-if="false" />
</template>

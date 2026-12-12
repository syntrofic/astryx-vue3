<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import InputClearButton from '../Field/InputClearButton.vue';
const props = defineProps<{
  label: string;
  onClick?: (e: MouseEvent) => void;
  iconClassName?: string;
}>();
</script>

<template>
  <InputClearButton :label="label" :icon-class-name="iconClassName" @click="props.onClick?.($event)" />
</template>

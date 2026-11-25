<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Lab v0.7.17 (MIT). The public thread exposes only the
// documented props; the panel wires its internal concerns (dividers, pending
// reporting, delete-focus preparation) through CommentThreadBase, mirroring
// the upstream split where Comments renders rows with controller state
// instead of extra public props.
import {computed, useTemplateRef} from 'vue';
import CommentThreadBase from './CommentThreadBase.vue';
import type {CommentThreadProps} from './types';

defineOptions({inheritAttrs: false});
const props = defineProps<CommentThreadProps>();
const base = useTemplateRef<{el: HTMLElement | null} | null>('base');
const el = computed(() => base.value?.el ?? null);
defineExpose({el});
</script>

<template>
  <CommentThreadBase ref="base" v-bind="{...$attrs, ...props}" />
</template>

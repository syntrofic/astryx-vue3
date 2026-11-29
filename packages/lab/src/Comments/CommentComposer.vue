<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Lab v0.7.17 (MIT). The public composer forwards the
// public props to the internal CommentComposerBase the family's threads use,
// mirroring the upstream split between CommentComposer and CommentComposerBase.
import {computed, useTemplateRef} from 'vue';
import CommentComposerBase from './CommentComposerBase.vue';
import type {CommentComposerProps} from './types';

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<CommentComposerProps>(), {
  highlightColor: 'yellow',
  hasEmojiPicker: true,
});
const base = useTemplateRef<{
  el: HTMLElement | null;
  focus?: () => void;
  getEditableElement?: () => HTMLElement | null | undefined;
} | null>('base');
const el = computed(() => base.value?.el ?? null);
defineExpose({el, focus: () => base.value?.focus?.(), getEditableElement: () => base.value?.getEditableElement?.()});

const context = computed(() => props.anchor != null ? {kind: 'comment' as const, anchor: props.anchor} : {kind: 'comment' as const});
</script>

<template>
  <CommentComposerBase ref="base" v-bind="{...$attrs, ...props}" :context="context" />
</template>

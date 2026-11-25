<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {useTemplateRef, watch} from 'vue';
import {HStack} from '@syntrofic/core/Layout';
import {Link} from '@syntrofic/core/Link';
import {Text} from '@syntrofic/core/Text';
import {useAnnounce} from '@syntrofic/core/composables';
import type {CommentProgress} from './types';

const props = defineProps<{progress: CommentProgress}>();
const label = useTemplateRef<InstanceType<typeof Text>>('label');
const announce = useAnnounce();
const liveAncestor = '[role="log"], [role="status"], [role="alert"], [aria-live="polite"], [aria-live="assertive"]';
let announced = '';
watch([() => label.value?.el, () => props.progress.label], ([element, message]) => {
  if (!element || message === announced) return;
  announced = message;
  if (message && !element.parentElement?.closest(liveAncestor)) announce(message, 'polite');
}, {flush: 'post'});
</script>

<template>
  <HStack :gap="1" align="center" wrap="wrap" width="100%" data-comment-progress="shimmer">
    <Text ref="label" type="body" color="secondary" class-name="astryx-comment-row__progress-label">{{ progress.label }}</Text>
    <Link v-if="progress.link" :href="progress.link.href" target="_blank" type="body">{{ progress.link.label }}</Link>
  </HStack>
</template>

<style>
@layer astryx-base {
  @supports (background-clip: text) {
    .astryx-comment-row__progress-label.astryx-text {
      color: transparent;
      background-image: linear-gradient(90deg, var(--color-text-secondary) 40%, var(--color-text-primary) 50%, var(--color-text-secondary) 60%);
      background-size: 250% 100%;
      background-clip: text;
      animation: astryx-comments-progress-shimmer calc(var(--duration-slow-max) * 2) linear infinite;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-comment-row__progress-label.astryx-text {
      color: var(--color-text-secondary);
      background-image: none;
      animation: none;
    }
  }
  @media (forced-colors: active) {
    .astryx-comment-row__progress-label.astryx-text {
      color: CanvasText;
      background-image: none;
      animation: none;
    }
  }
  @keyframes astryx-comments-progress-shimmer {
    from { background-position: 100% 0; }
    to { background-position: 0 0; }
  }
}
</style>

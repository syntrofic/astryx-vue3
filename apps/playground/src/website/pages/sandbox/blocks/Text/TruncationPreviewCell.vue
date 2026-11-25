<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {useTruncation} from '@syntrofic/core/Text';
import {Tooltip} from '@syntrofic/core/Tooltip';
import type {ComponentPublicInstance} from 'vue';

const props = defineProps<{text: string; maxLines: 1 | 2}>();
const {ref: measure, isTruncated, fullText} = useTruncation({maxLines: props.maxLines});

function setSpan(node: Element | ComponentPublicInstance | null) {
  measure(node instanceof HTMLElement ? node : null);
}
</script>

<template>
  <Tooltip :content="fullText" placement="above" :is-enabled="isTruncated">
    <span :ref="setSpan" :tabindex="isTruncated ? 0 : undefined" class="truncation-preview"
      :style="maxLines === 2
        ? {display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', wordBreak: 'break-all'}
        : {display: 'block', textOverflow: 'ellipsis', whiteSpace: 'nowrap'}">{{ text }}</span>
  </Tooltip>
</template>

<style scoped>
.truncation-preview { max-width: 120px; overflow: hidden; }
</style>

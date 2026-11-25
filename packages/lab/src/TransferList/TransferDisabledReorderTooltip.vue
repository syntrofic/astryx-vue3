<script setup lang="ts">
import {computed} from 'vue';
import {Tooltip} from '@syntrofic/core';
const props = defineProps<{root: HTMLElement | null; value: string; content: string}>();
const anchorRef = computed(() => ({
  get current(): HTMLElement | null {
    const row = Array.from(props.root?.querySelectorAll<HTMLElement>('[data-transfer-list-row]') ?? [])
      .find(item => item.dataset.transferListRow === props.value);
    return row?.querySelector<HTMLElement>('button[data-astryx-list-reorder]') ?? null;
  },
}));
</script>

<template>
  <Tooltip :anchor-ref="anchorRef" :content="content" />
</template>

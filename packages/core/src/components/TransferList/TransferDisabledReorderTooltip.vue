<script setup lang="ts">
import {computed} from 'vue';
import {Tooltip} from '../Tooltip';
const props = defineProps<{root: HTMLElement | null; value: string; content: string}>();
const anchorRef = computed(() => ({
  get current(): HTMLElement | null {
    const row = Array.from(props.root?.querySelectorAll<HTMLElement>('[data-astryx-transfer-row]') ?? [])
      .find(item => item.dataset.astryxTransferRow === props.value);
    return row?.querySelector<HTMLElement>('button[data-astryx-list-reorder]') ?? null;
  },
}));
</script>

<template>
  <Tooltip :anchor-ref="anchorRef" :content="content" />
</template>

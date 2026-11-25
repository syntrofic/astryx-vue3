<script setup lang="ts">
import {computed, ref} from 'vue';
import {BottomSheet} from '@syntrofic/core/BottomSheet';
import {Button} from '@syntrofic/core/Button';
import type {OverflowItem} from '@syntrofic/core/OverflowList';
import {Popover} from '@syntrofic/core/Popover';

const props = defineProps<{items: OverflowItem[]; compact: boolean}>();
const open = ref(false);
const label = computed(
  () =>
    `${props.items.length} more ${props.items.length === 1 ? 'filter' : 'filters'}`,
);
</script>

<template>
  <template v-if="compact">
    <Button
      :label="`+${items.length}`"
      :aria-label="label"
      :tooltip="label"
      size="sm"
      variant="ghost"
      class="job-overflow-trigger"
      @click="open = true"
    />
    <BottomSheet
      :is-open="open"
      :label="label"
      height="hug"
      :padding="0"
      @open-change="open = $event"
    >
      <div class="job-overflow-controls job-overflow-controls--sheet">
        <div v-for="item in items" :key="item.index">
          <component :is="() => item.child" />
        </div>
      </div>
    </BottomSheet>
  </template>
  <Popover v-else :label="label" placement="below" alignment="end" :width="280">
    <Button
      :label="`+${items.length}`"
      :aria-label="label"
      :tooltip="label"
      size="sm"
      variant="ghost"
      class="job-overflow-trigger"
    />
    <template #content>
      <div class="job-overflow-controls">
        <div v-for="item in items" :key="item.index">
          <component :is="() => item.child" />
        </div>
      </div>
    </template>
  </Popover>
</template>

<style scoped>
.job-overflow-trigger {
  min-inline-size: 44px;
  border: var(--border-width) solid var(--color-border-emphasized);
  background: var(--color-background-surface);
}
.job-overflow-controls,
.job-overflow-controls > div {
  display: flex;
  flex-direction: column;
}
.job-overflow-controls {
  gap: var(--spacing-2);
}
.job-overflow-controls--sheet {
  padding: 0 var(--spacing-4) var(--spacing-4);
}
</style>

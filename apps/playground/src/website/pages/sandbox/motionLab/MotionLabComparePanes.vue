<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {Grid} from '@syntrofic/core/Grid';
import {VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {useMotionLab} from './motionLabStore';

const props = defineProps<{panes: readonly {tone: 'before' | 'after' | 'neutral'; label: string}[]}>();
const {compare} = useMotionLab();
const shown = computed(() => {
  const visible = props.panes.filter(({tone}) => tone === 'neutral' || compare.value === 'both' || compare.value === tone);
  return visible.length > 0 ? visible : props.panes;
});
</script>

<template>
  <Grid :columns="shown.length" :gap="0">
    <VStack v-for="(pane, index) in shown" :key="pane.label" :gap="0" class="lab-compare-pane" :class="{'lab-compare-pane--split': index > 0}">
      <span class="lab-compare-pane__label">
        <span class="lab-compare-pane__dot" :data-tone="pane.tone" />
        <Text type="supporting" color="secondary" weight="semibold">{{ pane.label }}</Text>
      </span>
      <slot :name="pane.tone" :pane="pane" />
    </VStack>
  </Grid>
</template>

<style scoped>
.lab-compare-pane { min-width: 0; padding: 14px; }
.lab-compare-pane--split { border-inline-start: 1px solid var(--color-border); }
.lab-compare-pane__label { display: flex; align-items: center; gap: 6px; margin-bottom: 10px; }
.lab-compare-pane__dot { width: 7px; height: 7px; flex-shrink: 0; border-radius: 50%; background: var(--color-text-tertiary, #8a8a8a); }
.lab-compare-pane__dot[data-tone='before'] { background: var(--color-background-error, #d3543f); }
.lab-compare-pane__dot[data-tone='after'] { background: var(--color-background-success, #3f9a6b); }
</style>

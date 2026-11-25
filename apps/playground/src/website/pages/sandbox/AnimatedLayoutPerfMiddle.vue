<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {ref} from 'vue';
import {Collapsible} from '@syntrofic/core/Collapsible';
import type {AnimatedLayout} from '@syntrofic/core/composables';
import {VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';

defineProps<{index: number; layout?: AnimatedLayout}>();
const expanded = ref(false);
function toggle(value?: boolean): void {
  expanded.value = value ?? !expanded.value;
}
defineExpose({toggle});
</script>

<template>
  <div class="animated-perf-middle">
    <Collapsible :trigger="`Row ${index + 1}: the middle item`" :is-open="expanded" :on-open-change="toggle"
      :animated-layout="layout">
      <VStack :gap="1">
        <Text type="supporting">Expanding this item moves the rows after it that are in view.</Text>
        <Text type="supporting">The page counts the rectangles read to find them, and times the work until they start to move.</Text>
        <Text type="supporting">Closing it plays its exit while the rows below glide up.</Text>
      </VStack>
    </Collapsible>
  </div>
</template>

<style scoped>
.animated-perf-middle { padding: 4px 12px; border-bottom: 1px solid var(--color-border); }
</style>

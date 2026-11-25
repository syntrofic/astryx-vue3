<script setup lang="ts">
// Adapted from Astryx v0.7.17 Sandbox, © Meta Platforms, Inc. and affiliates (MIT).
import {computed, ref} from 'vue';
import {DropdownMenu, type DropdownMenuOption} from '@syntrofic/core/DropdownMenu';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';

const ran = ref<string[]>([]);
const last = computed(() => ran.value.at(-1));
const count = computed(() => ran.value.filter(action => action === last.value).length);
function items(prefix: string): DropdownMenuOption[] {
  return ['Edit', 'Duplicate', 'Share'].map(label => ({
    label, onClick: () => { ran.value.push(`${prefix}: ${label}`); },
  }));
}
const actions = items('Actions');
const more = items('More');
</script>

<template>
  <VStack :gap="6" :padding="4" :xstyle="{paddingBlockStart: 'var(--spacing-12)'}">
    <HStack h-align="between" v-align="center" class="sandbox-menu__bar">
      <DropdownMenu :button="{label: 'Actions'}" :items="actions" />
      <Text color="secondary" aria-live="polite">{{ last ? `Ran ${last} (${count}×)` : 'Nothing ran yet' }}</Text>
    </HStack>
    <VStack :gap="1">
      <Heading :level="1">Menu press cases</Heading>
      <Text color="secondary">Under a finger, Actions in the fixed bar opens as the finger touches it. Press it, slide to Duplicate and lift: Duplicate runs once.</Text>
      <Text color="secondary">More, below, sits in the page, which scrolls. It opens after a short beat, so a flick that starts on it scrolls the page instead.</Text>
    </VStack>
    <DropdownMenu :button="{label: 'More'}" :items="more" />
    <Text v-for="row in 40" :key="row">Row {{ row }}: text that makes the page taller than the screen.</Text>
  </VStack>
</template>

<style scoped>
.sandbox-menu__bar {
  position: fixed;
  inset-block-start: 0;
  inset-inline: 0;
  z-index: 1;
  padding: var(--spacing-2) var(--spacing-4);
  background: var(--color-background-body);
}
</style>

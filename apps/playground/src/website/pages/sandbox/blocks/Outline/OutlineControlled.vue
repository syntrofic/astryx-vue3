<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {computed, ref} from 'vue';
import {Button, HStack, Outline, Text, VStack, type OutlineItem} from '@syntrofic/core';

const items: OutlineItem[] = [
  {id: 'ctrl-summary', label: 'Summary', level: 2},
  {id: 'ctrl-details', label: 'Details', level: 2},
  {id: 'ctrl-results', label: 'Results', level: 2},
  {id: 'ctrl-next-steps', label: 'Next steps', level: 2},
];

const activeId = ref('ctrl-details');

const index = computed(() => items.findIndex(item => item.id === activeId.value));
function goTo(next: number) {
  const clamped = Math.max(0, Math.min(items.length - 1, next));
  activeId.value = items[clamped]!.id;
}
</script>

<template>
  <VStack :gap="4" style="width: 240px">
    <Outline
      :items="items"
      v-model:active-id="activeId"
    />
    <HStack :gap="2">
      <Button
        variant="secondary"
        size="sm"
        label="Previous"
        @click="goTo(index - 1)"
      />
      <Button
        variant="secondary"
        size="sm"
        label="Next"
        @click="goTo(index + 1)"
      />
    </HStack>
    <Text type="supporting" color="secondary">
      Active section: {{ items[index]?.label }}
    </Text>
  </VStack>
</template>

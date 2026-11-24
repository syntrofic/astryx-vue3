<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SStack, SText, SToggleButton, SToggleButtonGroup } from '../../../src'

const view = ref("grid")
const filters = ref(["active"])

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="label" color="secondary">Single select</SText>
      <SToggleButtonGroup orientation="vertical" label="View mode" v-model="view">
        <SToggleButton value="list" label="List" />
        <SToggleButton value="grid" label="Grid" />
        <SToggleButton value="board" label="Board" />
      </SToggleButtonGroup>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="label" color="secondary">Multi select</SText>
      <SToggleButtonGroup orientation="vertical" :multiple="true" label="Status filters" v-model="filters">
        <SToggleButton value="active" label="Active" />
        <SToggleButton value="pending" label="Pending" />
        <SToggleButton value="closed" label="Closed" />
      </SToggleButtonGroup>
    </SStack>
  </SStack>
</template>

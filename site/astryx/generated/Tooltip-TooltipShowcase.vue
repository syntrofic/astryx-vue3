<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, STooltip } from '../../../src'

</script>

<template>
  <STooltip side="top">
    <template #trigger>
      <SButton label="Hover me" />
    </template>
    <template #default>
      This is a helpful tooltip
    </template>
  </STooltip>
</template>

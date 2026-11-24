<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SItem, SStack, SText } from '../../../src'

</script>

<template>
  <SStack gap="var(--sy-astryx-spacing-0)">
    <SItem label="Quarterly planning" description="Agenda, notes, and action items">
      <template #end>
        <SText color="secondary">Today</SText>
      </template>
    </SItem>
    <SItem label="Customer research" description="Interview notes from the latest study">
      <template #end>
        <SText color="secondary">Yesterday</SText>
      </template>
    </SItem>
    <SItem label="Launch checklist" description="Remaining tasks before release">
      <template #end>
        <SText color="secondary">Fri</SText>
      </template>
    </SItem>
  </SStack>
</template>

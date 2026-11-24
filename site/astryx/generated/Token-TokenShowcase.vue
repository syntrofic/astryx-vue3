<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SChip, SStack } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
    <SChip label="Default" />
    <SChip label="Removable" tone="blue" :removable="true" @remove="() =&gt; {}" />
    <SChip label="Design" tone="purple" icon="template:tag" />
  </SStack>
</template>

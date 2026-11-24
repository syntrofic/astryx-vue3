<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SChip, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
    <SText type="supporting" color="secondary">Icons identify the token category</SText>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" wrap="wrap">
      <SChip label="Sarah Chen" tone="blue" icon="template:user" />
      <SChip label="Featured" tone="yellow" icon="template:star" />
      <SChip label="Design" tone="purple" icon="template:tag" />
      <SChip label="Verified" tone="green" icon="template:shield" />
    </SStack>
  </SStack>
</template>

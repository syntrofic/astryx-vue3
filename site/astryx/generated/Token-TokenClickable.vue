<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SChip, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
    <SText type="supporting" color="secondary">Click a token to view details</SText>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" wrap="wrap">
      <SChip label="Bug" tone="red" :clickable="true" @activate="() =&gt; {}" />
      <SChip label="Feature" tone="blue" :clickable="true" @activate="() =&gt; {}" />
      <SChip label="Enhancement" tone="green" :clickable="true" @activate="() =&gt; {}" />
      <SChip label="Documentation" tone="gray" :clickable="true" @activate="() =&gt; {}" />
    </SStack>
  </SStack>
</template>

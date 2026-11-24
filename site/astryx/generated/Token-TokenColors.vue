<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SChip, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-10)" width="100%" style="max-width: 400px">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SText type="supporting" color="secondary">Default</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-1)" wrap="wrap">
        <SChip label="Default" tone="default" />
        <SChip label="Red" tone="red" />
        <SChip label="Orange" tone="orange" />
        <SChip label="Yellow" tone="yellow" />
        <SChip label="Green" tone="green" />
        <SChip label="Teal" tone="teal" />
        <SChip label="Cyan" tone="cyan" />
        <SChip label="Blue" tone="blue" />
        <SChip label="Purple" tone="purple" />
        <SChip label="Pink" tone="pink" />
        <SChip label="Gray" tone="gray" />
      </SStack>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SText type="supporting" color="secondary">Disabled</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-1)" wrap="wrap">
        <SChip label="Default" tone="default" :disabled="true" />
        <SChip label="Red" tone="red" :disabled="true" />
        <SChip label="Orange" tone="orange" :disabled="true" />
        <SChip label="Yellow" tone="yellow" :disabled="true" />
        <SChip label="Green" tone="green" :disabled="true" />
        <SChip label="Teal" tone="teal" :disabled="true" />
        <SChip label="Cyan" tone="cyan" :disabled="true" />
        <SChip label="Blue" tone="blue" :disabled="true" />
        <SChip label="Purple" tone="purple" :disabled="true" />
        <SChip label="Pink" tone="pink" :disabled="true" />
        <SChip label="Gray" tone="gray" :disabled="true" />
      </SStack>
    </SStack>
  </SStack>
</template>

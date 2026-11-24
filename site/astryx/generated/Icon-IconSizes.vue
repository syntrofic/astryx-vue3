<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SIcon, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="search" size="xsm" />
      <SText type="supporting">xsm</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="search" size="sm" />
      <SText type="supporting">sm</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="search" size="md" />
      <SText type="supporting">md</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="search" size="lg" />
      <SText type="supporting">lg</SText>
    </SStack>
  </SStack>
</template>

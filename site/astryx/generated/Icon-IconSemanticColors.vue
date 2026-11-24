<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SIcon, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" wrap="wrap">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="search" color="primary" />
      <SText type="supporting">primary</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="menu" color="secondary" />
      <SText type="supporting">secondary</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="info" color="tertiary" />
      <SText type="supporting">tertiary</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="clock" color="disabled" />
      <SText type="supporting">disabled</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="calendar" color="accent" />
      <SText type="supporting">accent</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="success" color="success" />
      <SText type="supporting">success</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="error" color="error" />
      <SText type="supporting">error</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="warning" color="warning" />
      <SText type="supporting">warning</SText>
    </SStack>
  </SStack>
</template>

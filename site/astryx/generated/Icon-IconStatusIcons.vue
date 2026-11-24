<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SIcon, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
      <SIcon name="success" color="success" size="sm" />
      <SText type="body">Deployed successfully</SText>
    </SStack>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
      <SIcon name="warning" color="warning" size="sm" />
      <SText type="body">Build has warnings</SText>
    </SStack>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
      <SIcon name="error" color="error" size="sm" />
      <SText type="body">Pipeline failed</SText>
    </SStack>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
      <SIcon name="info" color="accent" size="sm" />
      <SText type="body">New version available</SText>
    </SStack>
  </SStack>
</template>

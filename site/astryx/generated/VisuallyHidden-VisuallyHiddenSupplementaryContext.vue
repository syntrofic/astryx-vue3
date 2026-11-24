<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SIcon, SStack, SText, SVisuallyHidden } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" wrap="wrap">
    <SCard variant="muted">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SText type="supporting" color="secondary">Revenue</SText>
        <SText type="display-3">$48.2k</SText>
        <SStack direction="horizontal" gap="var(--sy-astryx-spacing-1)" v-align="center">
          <SIcon name="template:24-solid:arrow-up" size="sm" color="accent" />
          <SText type="body">+12%<SVisuallyHidden> increase from last month</SVisuallyHidden></SText>
        </SStack>
      </SStack>
    </SCard>
    <SCard variant="muted">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SText type="supporting" color="secondary">Churn</SText>
        <SText type="display-3">2.1%</SText>
        <SStack direction="horizontal" gap="var(--sy-astryx-spacing-1)" v-align="center">
          <SIcon name="template:24-solid:arrow-down" size="sm" color="secondary" />
          <SText type="body">-4%<SVisuallyHidden> decrease from last month</SVisuallyHidden></SText>
        </SStack>
      </SStack>
    </SCard>
  </SStack>
</template>

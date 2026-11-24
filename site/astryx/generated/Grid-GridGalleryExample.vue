<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SGrid, SStack, SText } from '../../../src'

</script>

<template>
  <SGrid columns="repeat(auto-fit, minmax(min(100%, 180px), 1fr))" gap="var(--sy-astryx-spacing-5)" width="100%" style="max-width: 400px">
    <SCard>
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SText type="label" display="block">Getting Started</SText>
        <SText type="supporting" display="block">Learn the basics of the platform.</SText>
      </SStack>
    </SCard>
    <SCard>
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SText type="label" display="block">Components</SText>
        <SText type="supporting" display="block">Browse the full component library.</SText>
      </SStack>
    </SCard>
    <SCard>
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SText type="label" display="block">Design Tokens</SText>
        <SText type="supporting" display="block">Colors, spacing, and typography.</SText>
      </SStack>
    </SCard>
    <SCard>
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SText type="label" display="block">Theming</SText>
        <SText type="supporting" display="block">Customize the look and feel.</SText>
      </SStack>
    </SCard>
    <SCard>
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SText type="label" display="block">Accessibility</SText>
        <SText type="supporting" display="block">Build inclusive experiences.</SText>
      </SStack>
    </SCard>
    <SCard>
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SText type="label" display="block">Patterns</SText>
        <SText type="supporting" display="block">Common UI composition patterns.</SText>
      </SStack>
    </SCard>
  </SGrid>
</template>

<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SGrid, SGridSpan, SStack, SText } from '../../../src'

</script>

<template>
  <SGrid :columns="3" gap="var(--sy-astryx-spacing-4)" width="100%" style="max-width: 500px">
    <SGridSpan :rows="2">
      <SCard variant="cyan">
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
          <SText type="label" display="block">Featured Release</SText>
          <SText type="supporting" display="block">Astryx 4.0 is now available with new layout primitives, refreshed tokens, and improved theming support across the system.</SText>
        </SStack>
      </SCard>
    </SGridSpan>
    <SCard>
      <SText type="label" display="block">Components</SText>
      <SText type="supporting" display="block">54 available</SText>
    </SCard>
    <SCard>
      <SText type="label" display="block">Templates</SText>
      <SText type="supporting" display="block">28 available</SText>
    </SCard>
    <SCard>
      <SText type="label" display="block">Tokens</SText>
      <SText type="supporting" display="block">120 defined</SText>
    </SCard>
    <SCard>
      <SText type="label" display="block">Themes</SText>
      <SText type="supporting" display="block">6 published</SText>
    </SCard>
    <SCard>
      <SText type="label" display="block">Icons</SText>
      <SText type="supporting" display="block">312 available</SText>
    </SCard>
    <SCard>
      <SText type="label" display="block">Patterns</SText>
      <SText type="supporting" display="block">18 documented</SText>
    </SCard>
    <SCard>
      <SText type="label" display="block">Contributors</SText>
      <SText type="supporting" display="block">42 active</SText>
    </SCard>
    <SGridSpan columns="full">
      <SCard variant="cyan">
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
          <SText type="label" display="block">Community Showcase</SText>
          <SText type="supporting" display="block">See how teams are building with Astryx across the organization</SText>
        </SStack>
      </SCard>
    </SGridSpan>
  </SGrid>
</template>

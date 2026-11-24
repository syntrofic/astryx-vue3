<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SCenter, SHeading, SLayout, SLayoutContent, SLayoutFooter, SLayoutHeader, SLayoutPanel, SStack, SText } from '../../../src'

</script>

<template>
  <SCenter :width="500" max-width="100%">
    <SLayout style="width: 100%" height="fill">
      <template #header>
        <SLayoutHeader :has-divider="true">
          <SCard variant="muted" />
        </SLayoutHeader>
      </template>
      <template #start>
        <SLayoutPanel :has-divider="true" :width="140">
          <SCard variant="muted" />
        </SLayoutPanel>
      </template>
      <template #content>
        <SLayoutContent role="main">
          <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
            <SHeading :level="5">Main Content Area</SHeading>
            <SText type="body" color="secondary">LayoutContent provides automatic padding and scroll containment. It fills the remaining space between the header and footer.</SText>
            <SText type="body" color="secondary">Content that overflows will scroll within this area while the header and footer remain fixed.</SText>
          </SStack>
        </SLayoutContent>
      </template>
      <template #footer>
        <SLayoutFooter :has-divider="true">
          <SCard variant="muted" />
        </SLayoutFooter>
      </template>
    </SLayout>
  </SCenter>
</template>

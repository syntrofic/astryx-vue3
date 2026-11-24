<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SCenter, SHeading, SLayout, SLayoutContent, SLayoutHeader, SStack, SText } from '../../../src'

</script>

<template>
  <SCenter :width="400" max-width="100%">
    <SLayout style="width: 100%" height="fill">
      <template #header>
        <SLayoutHeader :has-divider="true">
          <SCard variant="muted" />
        </SLayoutHeader>
      </template>
      <template #content>
        <SLayoutContent role="main">
          <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
            <SHeading :level="5">Main Content</SHeading>
            <SText type="body" color="secondary">LayoutContent fills the remaining space and scrolls when its content overflows, while the header stays fixed.</SText>
          </SStack>
        </SLayoutContent>
      </template>
    </SLayout>
  </SCenter>
</template>

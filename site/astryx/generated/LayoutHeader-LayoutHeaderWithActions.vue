<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SCard, SCenter, SHeading, SLayout, SLayoutContent, SLayoutHeader, SStack, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SCenter :width="400" max-width="100%">
    <SLayout style="width: 100%" height="fill">
      <template #header>
        <SLayoutHeader :has-divider="true">
          <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center" h-align="between">
            <SHeading :level="4">Dashboard</SHeading>
            <SButton label="New Item" variant="primary" @click="showToast({&quot;body&quot;:&quot;Demo: a new item form would open here&quot;})">New Item</SButton>
          </SStack>
        </SLayoutHeader>
      </template>
      <template #content>
        <SLayoutContent>
          <SCard variant="muted" />
        </SLayoutContent>
      </template>
    </SLayout>
  </SCenter>
</template>

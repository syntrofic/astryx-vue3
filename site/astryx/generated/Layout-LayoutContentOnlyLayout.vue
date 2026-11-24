<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SHeading, SLayout, SLayoutContent, SStack, SText } from '../../../src'

</script>

<template>
  <SCard width="100%" style="max-width: 400px">
    <SLayout>
      <template #content>
        <SLayoutContent>
          <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
            <SHeading :level="4">Simple Content</SHeading>
            <SText type="body">A layout can have just content without header or footer. This is useful for simple cards or content blocks that don&apos;t need structured sections.</SText>
          </SStack>
        </SLayoutContent>
      </template>
    </SLayout>
  </SCard>
</template>

<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SHeading, SStack, SText } from '../../../src'

</script>

<template>
  <SCard :width="300">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
      <SHeading :level="3">Card Title</SHeading>
      <SText type="body" :max-lines="2" display="block">This is a card description that might be quite long and needs to be truncated after two lines to keep the card compact and uniform.</SText>
      <SText type="supporting" display="block">Updated 1 hour ago</SText>
    </SStack>
  </SCard>
</template>

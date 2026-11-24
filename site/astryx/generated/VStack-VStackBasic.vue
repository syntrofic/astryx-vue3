<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SHeading, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SHeading :level="5">Weekly Report</SHeading>
    <SText type="body" color="secondary">VStack arranges its children in a vertical column.</SText>
    <SText type="body" color="secondary">The gap prop controls the spacing between each item.</SText>
  </SStack>
</template>

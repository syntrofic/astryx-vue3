<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SHeading, SStack } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" h-align="start">
    <SHeading :level="1">Heading Level 1</SHeading>
    <SHeading :level="2">Heading Level 2</SHeading>
    <SHeading :level="3">Heading Level 3</SHeading>
    <SHeading :level="4">Heading Level 4</SHeading>
    <SHeading :level="5">Heading Level 5</SHeading>
    <SHeading :level="6">Heading Level 6</SHeading>
  </SStack>
</template>

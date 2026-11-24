<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SHeading, SStack } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SHeading :level="1">Heading 1</SHeading>
    <SHeading :level="2">Heading 2</SHeading>
    <SHeading :level="3">Heading 3</SHeading>
    <SHeading :level="4">Heading 4</SHeading>
    <SHeading :level="5">Heading 5</SHeading>
    <SHeading :level="6">Heading 6</SHeading>
  </SStack>
</template>

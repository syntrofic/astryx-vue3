<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SGrid } from '../../../src'

</script>

<template>
  <SGrid :columns="3" gap="var(--sy-astryx-spacing-2)" :width="400" max-width="100%">
    <SCard>Item 1</SCard>
    <SCard>Item 2</SCard>
    <SCard>Item 3</SCard>
    <SCard>Item 4</SCard>
    <SCard>Item 5</SCard>
    <SCard>Item 6</SCard>
    <SCard>Item 7</SCard>
    <SCard>Item 8</SCard>
    <SCard>Item 9</SCard>
    <SCard>Item 10</SCard>
    <SCard>Item 11</SCard>
    <SCard>Item 12</SCard>
  </SGrid>
</template>

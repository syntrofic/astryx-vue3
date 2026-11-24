<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAvatar, SStack } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" v-align="center">
    <SAvatar src="/astryx-assets/DATA-Ami-Pena.png" name="Ami Pena" size="xsm" />
    <SAvatar src="/astryx-assets/DATA-Ana-Thomas.png" name="Ana Thomas" size="md" />
    <SAvatar src="/astryx-assets/DATA-Daniela-Gimenez.png" name="Daniela Gimenez" size="lg" />
    <SAvatar src="/astryx-assets/DATA-Gabriela-Fernandez.png" name="Gabriela Fernandez" size="xl" />
  </SStack>
</template>

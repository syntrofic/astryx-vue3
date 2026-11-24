<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAvatar, SStack, SText, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-6)" v-align="start">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" h-align="center">
      <SAvatar src="/astryx-assets/DATA-Itai-Jordaan.png" name="Itai Jordaan" size="xl" href="https://example.com/people/itai-jordaan" />
      <SText type="supporting" color="secondary">Link (href)</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" h-align="center">
      <SAvatar src="/astryx-assets/DATA-Margot-Schroder.png" name="Margot Schroder" size="xl" @click="showToast({&quot;body&quot;:&quot;Demo: Margot Schroder’s profile would open here&quot;})" />
      <SText type="supporting" color="secondary">Button (onClick)</SText>
    </SStack>
  </SStack>
</template>

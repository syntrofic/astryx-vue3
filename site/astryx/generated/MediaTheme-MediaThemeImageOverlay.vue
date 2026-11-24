<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAspectRatio, SButton, SMediaTheme, SSection, SStack, SText, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SAspectRatio :ratio="1.7777777777777777" style="width: 360px; max-width: 100%; border-radius: var(--sy-astryx-radius-container)">
    <img src="/astryx-assets/light-scene-horizontal-1.png" alt="Landscape" style="width: 100%; height: 100%; object-fit: cover">
    <SSection variant="transparent" padding="var(--sy-astryx-spacing-4)" style="position: absolute; inset-inline: 0px; inset-block-end: 0px; background: linear-gradient(180deg, transparent, rgba(10,19,23,0.78))">
      <SMediaTheme mode="dark">
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
          <SText type="body" weight="bold">Product launch livestream</SText>
          <SText type="supporting" color="secondary">MediaTheme keeps overlay text and controls readable without hard-coded color overrides.</SText>
          <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" wrap="wrap">
            <SButton label="Watch" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: the video would play here&quot;})" />
            <SButton label="Details" variant="secondary" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: the details would open here&quot;})" />
          </SStack>
        </SStack>
      </SMediaTheme>
    </SSection>
  </SAspectRatio>
</template>

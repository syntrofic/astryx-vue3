<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAspectRatio, SButton, SMediaTheme, SSection, SStack, SText, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SAspectRatio :ratio="1.7777777777777777" style="width: 360px; max-width: 100%; border-radius: var(--sy-astryx-radius-container)">
    <img src="/astryx-assets/light-home-square-1.png" alt="Bright room" style="width: 100%; height: 100%; object-fit: cover">
    <SSection variant="transparent" padding="var(--sy-astryx-spacing-4)" style="position: absolute; inset-block-start: 16px; inset-inline-start: 16px; max-width: 250px; background: rgba(255,255,255,0.82); border-radius: var(--sy-astryx-radius-container); box-shadow: var(--sy-astryx-shadow-med)">
      <SMediaTheme mode="light">
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
          <SText type="body" weight="bold">Bright media surface</SText>
          <SText type="supporting" color="secondary">Use mode=&quot;light&quot; when content sits on a light card or scrim.</SText>
          <SButton label="Open" variant="ghost" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: the item would open here&quot;})" />
        </SStack>
      </SMediaTheme>
    </SSection>
  </SAspectRatio>
</template>

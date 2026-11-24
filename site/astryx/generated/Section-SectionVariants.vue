<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SSection, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-6)">
    <SSection variant="section" padding="var(--sy-astryx-spacing-5)">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SText type="body" weight="bold">Section</SText>
        <SText type="supporting" color="secondary">White background.</SText>
      </SStack>
    </SSection>
    <SSection variant="muted" padding="var(--sy-astryx-spacing-5)">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SText type="body" weight="bold">Wash</SText>
        <SText type="supporting" color="secondary">Gray background.</SText>
      </SStack>
    </SSection>
    <SStack direction="vertical">
      <SSection variant="transparent" padding="var(--sy-astryx-spacing-5)">
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
          <SText type="body" weight="bold">Transparent</SText>
          <SText type="supporting" color="secondary">No background, shows the color behind it.</SText>
        </SStack>
      </SSection>
    </SStack>
  </SStack>
</template>

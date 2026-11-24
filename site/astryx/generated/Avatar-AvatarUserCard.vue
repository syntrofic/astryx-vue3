<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAvatar, SAvatarStatusDot, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
      <SAvatar src="/astryx-assets/DATA-Itai-Jordaan.png" name="Itai Jordaan" size="lg">
        <template #status>
          <SAvatarStatusDot variant="success" label="success" />
        </template>
      </SAvatar>
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-0)">
        <SText type="body" weight="bold">Itai Jordaan</SText>
        <SText type="supporting" color="secondary">Engineering Lead</SText>
      </SStack>
    </SStack>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
      <SAvatar src="/astryx-assets/DATA-Margot-Schroder.png" name="Margot Schroder" size="lg">
        <template #status>
          <SAvatarStatusDot variant="neutral" label="neutral" />
        </template>
      </SAvatar>
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-0)">
        <SText type="body" weight="bold">Margot Schroder</SText>
        <SText type="supporting" color="secondary">Product Designer</SText>
      </SStack>
    </SStack>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
      <SAvatar src="/astryx-assets/DATA-Daniela-Gimenez.png" name="Daniela Gimenez" size="lg">
        <template #status>
          <SAvatarStatusDot variant="error" label="error" />
        </template>
      </SAvatar>
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-0)">
        <SText type="body" weight="bold">Daniela Gimenez</SText>
        <SText type="supporting" color="secondary">Engineering Manager</SText>
      </SStack>
    </SStack>
  </SStack>
</template>

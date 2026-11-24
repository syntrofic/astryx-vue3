<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SSpinner, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-8)" v-align="start">
    <SSpinner size="lg" label="Loading..." :show-label="true" />
    <SSpinner size="lg" aria-label="Fetching data">
      <template #default>
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-0)" h-align="center">
          <SText type="body" weight="bold">Fetching data</SText>
          <SText type="supporting" color="secondary">This may take a moment</SText>
        </SStack>
      </template>
    </SSpinner>
  </SStack>
</template>

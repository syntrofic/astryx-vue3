<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SStack, SText, SToggleButton } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">Default</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
        <SToggleButton label="Favorite" icon="template:star" pressed-icon="template:24-solid:star" :model-value="false" @update:modelValue="() => {}" />
        <SToggleButton label="Favorite" icon="template:star" pressed-icon="template:24-solid:star" :icon-only="true" :model-value="false" @update:modelValue="() => {}" />
      </SStack>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">Pressed</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
        <SToggleButton label="Favorite" icon="template:star" pressed-icon="template:24-solid:star" :model-value="true" @update:modelValue="() => {}" />
        <SToggleButton label="Favorite" icon="template:star" pressed-icon="template:24-solid:star" :icon-only="true" :model-value="true" @update:modelValue="() => {}" />
      </SStack>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">Disabled</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
        <SToggleButton label="Favorite" icon="template:star" :disabled="true" :model-value="false" @update:modelValue="() => {}" />
        <SToggleButton label="Favorite" icon="template:star" :icon-only="true" :disabled="true" :model-value="false" @update:modelValue="() => {}" />
      </SStack>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">Loading</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
        <SToggleButton label="Favorite" icon="template:star" :loading="true" :model-value="false" @update:modelValue="() => {}" />
        <SToggleButton label="Favorite" icon="template:star" :icon-only="true" :loading="true" :model-value="false" @update:modelValue="() => {}" />
      </SStack>
    </SStack>
  </SStack>
</template>

<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SButtonGroup, SStack, SText, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)" h-align="start">
    <SText type="supporting" color="secondary">The whole group shares one raised surface — a floating action bar</SText>
    <SButtonGroup label="Zoom controls" elevation="med">
      <SButton label="Zoom out" @click="showToast({&quot;body&quot;:&quot;Demo: the view would zoom out here&quot;})" />
      <SButton label="Reset" @click="showToast({&quot;body&quot;:&quot;Demo: the zoom would reset here&quot;})" />
      <SButton label="Zoom in" @click="showToast({&quot;body&quot;:&quot;Demo: the view would zoom in here&quot;})" />
    </SButtonGroup>
  </SStack>
</template>

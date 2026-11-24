<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SCard, SCenter, SStack, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SCard :width="520" max-width="100%" padding="var(--sy-astryx-spacing-2)">
    <SCenter mode="horizontal" width="100%">
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-0)" v-align="center">
        <SButton :icon-only="true" label="Bold" icon="template:bold" variant="ghost" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: the text would turn bold here&quot;})" />
        <SButton :icon-only="true" label="Italic" icon="template:italic" variant="ghost" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: the text would turn italic here&quot;})" />
        <SButton :icon-only="true" label="Underline" icon="template:underline" variant="ghost" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: the text would be underlined here&quot;})" />
        <SButton :icon-only="true" label="List" icon="template:list" variant="ghost" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: a list would start here&quot;})" />
        <SButton :icon-only="true" label="Link" icon="template:link" variant="ghost" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: a link would be added here&quot;})" />
        <SButton :icon-only="true" label="Image" icon="template:image" variant="ghost" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: an image would be added here&quot;})" />
      </SStack>
    </SCenter>
  </SCard>
</template>

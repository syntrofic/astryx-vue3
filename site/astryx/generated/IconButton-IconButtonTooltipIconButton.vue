<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SStack, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)">
    <SButton :icon-only="true" label="Search" icon="search" variant="ghost" tooltip="Search items" @click="showToast({&quot;body&quot;:&quot;Demo: search would open here&quot;})" />
    <SButton :icon-only="true" label="Copy link" icon="copy" variant="ghost" tooltip="Copy to clipboard" @click="showToast({&quot;body&quot;:&quot;Demo: the link would be copied here&quot;})" />
    <SButton :icon-only="true" label="More options" icon="moreHorizontal" variant="ghost" tooltip="More options" @click="showToast({&quot;body&quot;:&quot;Demo: more options would open here&quot;})" />
  </SStack>
</template>

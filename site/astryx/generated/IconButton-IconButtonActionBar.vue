<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SStack, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-1)">
    <SButton :icon-only="true" label="Search" icon="search" variant="ghost" @click="showToast({&quot;body&quot;:&quot;Demo: search would open here&quot;})" />
    <SButton :icon-only="true" label="Copy" icon="copy" variant="ghost" @click="showToast({&quot;body&quot;:&quot;Demo: the content would be copied here&quot;})" />
    <SButton :icon-only="true" label="Info" icon="info" variant="ghost" @click="showToast({&quot;body&quot;:&quot;Demo: more information would open here&quot;})" />
    <SButton :icon-only="true" label="Menu" icon="menu" variant="ghost" @click="showToast({&quot;body&quot;:&quot;Demo: the menu would open here&quot;})" />
    <SButton :icon-only="true" label="Close" icon="close" variant="ghost" @click="showToast({&quot;body&quot;:&quot;Demo: this panel would close here&quot;})" />
  </SStack>
</template>

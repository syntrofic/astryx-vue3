<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SButtonGroup, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SButtonGroup label="Text editing actions">
    <SButton label="Copy" @click="showToast({&quot;body&quot;:&quot;Demo: the selection would be copied here&quot;})" />
    <SButton label="Cut" @click="showToast({&quot;body&quot;:&quot;Demo: the selection would be cut here&quot;})" />
    <SButton label="Paste" @click="showToast({&quot;body&quot;:&quot;Demo: the clipboard would be pasted here&quot;})" />
  </SButtonGroup>
</template>

<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SButton :icon-only="true" label="Settings" icon="wrench" @click="showToast({&quot;body&quot;:&quot;Demo: settings would open here&quot;})" />
</template>

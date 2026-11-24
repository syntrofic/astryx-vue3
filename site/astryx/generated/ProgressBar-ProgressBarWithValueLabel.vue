<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SProgressBar } from '../../../src'

</script>

<template>
  <SProgressBar :show-value="true" :value="75" label="Storage used" style="width: 300px" />
</template>

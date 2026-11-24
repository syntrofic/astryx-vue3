<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SProgressBar } from '../../../src'

</script>

<template>
  <SProgressBar :show-value="false" :indeterminate="true" label="Loading..." style="width: 300px" />
</template>

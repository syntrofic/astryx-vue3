<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SText, STooltip } from '../../../src'

</script>

<template>
  <SText type="body">Learn more about our <STooltip side="top">  <template #trigger>    privacy policy  </template>  <template #default>    Your data is encrypted and never shared  </template></STooltip> and <STooltip side="top">  <template #trigger>    terms of service  </template>  <template #default>    Standard 30-day agreement  </template></STooltip>.</SText>
</template>

<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SCheckbox, SCheckboxGroup } from '../../../src'

const value = ref(["updates"])

</script>

<template>
  <SCheckboxGroup label="Email preferences" v-model="value">
    <SCheckbox label="Product updates" value="updates" description="New features and improvements" />
    <SCheckbox label="Security alerts" value="security" description="Important account security notifications" />
    <SCheckbox label="Marketing" value="marketing" description="Tips, offers, and promotions" />
  </SCheckboxGroup>
</template>

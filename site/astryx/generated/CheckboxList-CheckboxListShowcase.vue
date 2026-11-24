<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SCheckbox, SCheckboxGroup } from '../../../src'

const value = ref(["email"])

</script>

<template>
  <SCheckboxGroup label="Notification preferences" description="Choose how you would like to be notified" :dividers="true" v-model="value">
    <SCheckbox label="Email" value="email" description="Weekly digest every Monday" />
    <SCheckbox label="Push notification" value="push" description="Instant alerts on your device" />
    <SCheckbox label="SMS" value="sms" description="Standard messaging rates apply" />
  </SCheckboxGroup>
</template>

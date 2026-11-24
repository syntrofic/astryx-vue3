<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SRadio, SRadioGroup } from '../../../src'

const value = ref("")

</script>

<template>
  <SRadioGroup label="Notification preference" description="Choose how you would like to be notified" v-model="value">
    <SRadio label="Email" value="email" description="Receive notifications via email" />
    <SRadio label="SMS" value="sms" description="Standard messaging rates apply" />
    <SRadio label="Push notification" value="push" description="Instant alerts on your device" />
  </SRadioGroup>
</template>

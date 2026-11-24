<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SRadio, SRadioGroup } from '../../../src'

const value = ref("")

</script>

<template>
  <SRadioGroup label="Notification preference" :required="true" :status="value === &quot;&quot; ? {&quot;type&quot;:&quot;error&quot;,&quot;message&quot;:&quot;Please select a notification method&quot;} : undefined" v-model="value">
    <SRadio label="Email" value="email" />
    <SRadio label="SMS" value="sms" />
    <SRadio label="Push notification" value="push" />
  </SRadioGroup>
</template>

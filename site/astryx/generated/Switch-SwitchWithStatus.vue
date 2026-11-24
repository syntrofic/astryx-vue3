<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SCenter, SStack, SSwitch } from '../../../src'

const terms = ref(false)
const sharing = ref(true)
const twoFactor = ref(true)

</script>

<template>
  <SCenter :width="400" max-width="100%">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-6)" width="100%" style="max-width: 400px">
      <SSwitch label="Accept terms and conditions" :required="true" :status="{&quot;type&quot;:&quot;error&quot;,&quot;message&quot;:&quot;You must accept the terms to continue&quot;}" v-model="terms" />
      <SSwitch label="Share usage data" description="Help us improve by sharing anonymous usage statistics" :status="{&quot;type&quot;:&quot;warning&quot;,&quot;message&quot;:&quot;This data may be shared with partners&quot;}" v-model="sharing" />
      <SSwitch label="Two-factor authentication" :status="{&quot;type&quot;:&quot;success&quot;,&quot;message&quot;:&quot;Your account is now more secure&quot;}" v-model="twoFactor" />
    </SStack>
  </SCenter>
</template>

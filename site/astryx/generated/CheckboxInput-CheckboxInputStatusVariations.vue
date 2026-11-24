<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SCheckbox, SStack } from '../../../src'

const error = ref(false)
const warning = ref(true)
const success = ref(true)

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
    <SCheckbox label="Error" description="Required field that has not been accepted." :status="{&quot;type&quot;:&quot;error&quot;,&quot;message&quot;:&quot;You must accept the terms to continue&quot;}" v-model="error" />
    <SCheckbox label="Warning" description="Enabled setting with a side effect to be aware of." :status="{&quot;type&quot;:&quot;warning&quot;,&quot;message&quot;:&quot;This data may be shared with partners&quot;}" v-model="warning" />
    <SCheckbox label="Success" description="Confirmed setting that has been verified." :status="{&quot;type&quot;:&quot;success&quot;,&quot;message&quot;:&quot;Your email has been verified&quot;}" v-model="success" />
  </SStack>
</template>

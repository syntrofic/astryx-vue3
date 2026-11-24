<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SStack, STextArea } from '../../../src'

const errorValue = ref("Fix the")
const warningValue = ref("Summarize the Q2 results")
const successValue = ref("Redesign the onboarding flow to reduce drop-off by 15% in Q3. Focus on simplifying the account creation step and adding a progress indicator.")
const errorNoMsgValue = ref("Invalid content")

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)" style="width: 400px; max-width: 100%">
    <STextArea label="Error message" :status="{&quot;type&quot;:&quot;error&quot;,&quot;message&quot;:&quot;Description must be at least 20 characters.&quot;}" v-model="errorValue" />
    <STextArea label="Warning message" :status="{&quot;type&quot;:&quot;warning&quot;,&quot;message&quot;:&quot;Consider adding more detail for clarity.&quot;}" v-model="warningValue" />
    <STextArea label="Success message" :status="{&quot;type&quot;:&quot;success&quot;,&quot;message&quot;:&quot;Looks good — clear and actionable.&quot;}" v-model="successValue" />
    <STextArea label="Error without message" :status="{&quot;type&quot;:&quot;error&quot;}" v-model="errorNoMsgValue" />
  </SStack>
</template>

<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SStack, STextArea } from '../../../src'

const requiredValue = ref("")

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)" style="width: 400px; max-width: 100%">
    <STextArea label="Required field" placeholder="Describe the issue..." :required="true" v-model="requiredValue" />
    <STextArea label="Disabled field" :disabled="true" model-value="This field is disabled and cannot be edited." @update:modelValue="() => {}" />
    <STextArea label="Loading field" placeholder="Generating summary..." :loading="true" model-value="" @update:modelValue="() => {}" />
  </SStack>
</template>

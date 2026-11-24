<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SCheckbox, SStack } from '../../../src'

const checked = ref(true)
const unchecked = ref(false)
const disabled = ref(false)
const indeterminate = ref("indeterminate")

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
    <SCheckbox label="Checked" description="This checkbox is currently on." v-model="checked" />
    <SCheckbox label="Unchecked" description="This checkbox is currently off." v-model="unchecked" />
    <SCheckbox label="Disabled" description="This checkbox cannot be changed." :disabled="true" v-model="disabled" />
    <SCheckbox label="Indeterminate" description="This checkbox represents a partial selection." v-model="indeterminate" />
  </SStack>
</template>

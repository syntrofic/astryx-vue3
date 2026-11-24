<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SIcon, STextArea } from '../../../src'

const value = ref("")

</script>

<template>
  <div style="width: 400px; max-width: 100%">
    <STextArea label="Meeting notes" description="Capture key decisions and action items." placeholder="What was discussed?" v-model="value">
      <template #start>
        <SIcon name="template:compose" size="sm" />
      </template>
    </STextArea>
  </div>
</template>

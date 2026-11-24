<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { STextArea } from '../../../src'

const value = ref("Excited to announce that our team just shipped the new dashboard! Check it out and let us know what you think.")

</script>

<template>
  <div style="width: 400px; max-width: 100%">
    <STextArea label="Status update" placeholder="What's on your mind?" :max-length="280" :rows="3" v-model="value" />
  </div>
</template>

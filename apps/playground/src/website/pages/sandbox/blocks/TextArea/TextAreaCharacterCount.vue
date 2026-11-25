<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {TextArea} from '@syntrofic/core';

const value = ref('Excited to announce that our team just shipped the new dashboard! Check it out and let us know what you think.');
</script>

<template>
  <div style="width: 400px; max-width: 100%">
    <TextArea
      label="Status update"
      v-model:value="value"
      placeholder="What's on your mind?"
      :max-length="280"
      :rows="3"
    />
  </div>
</template>

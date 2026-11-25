<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {TextArea} from '@syntrofic/core';

const value = ref('');
</script>

<template>
  <div style="width: 400px; max-width: 100%">
    <TextArea
      label="Description"
      v-model:value="value"
      placeholder="Enter a description..."
    />
  </div>
</template>

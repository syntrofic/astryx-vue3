<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {TextInput} from '@syntrofic/core';

const value = ref('');
</script>

<template>
  <div style="width: 300px">
    <TextInput
      label="Name"
      v-model:value="value"
      placeholder="Enter your name"
    />
  </div>
</template>

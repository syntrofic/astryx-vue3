<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Stack, TextInput} from '@syntrofic/core';

const sm = ref('');
const md = ref('');
const lg = ref('');
</script>

<template>
  <div style="width: 300px">
    <Stack direction="vertical" :gap="3">
      <TextInput
        label="Small"
        v-model:value="sm"
        placeholder="Enter a value"
        size="sm"
      />
      <TextInput
        label="Medium"
        v-model:value="md"
        placeholder="Enter a value"
        size="md"
      />
      <TextInput
        label="Large"
        v-model:value="lg"
        placeholder="Enter a value"
        size="lg"
      />
    </Stack>
  </div>
</template>

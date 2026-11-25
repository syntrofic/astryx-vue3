<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Stack, TextArea} from '@syntrofic/core';

const requiredValue = ref('');
</script>

<template>
  <Stack direction="vertical" :gap="4" style="width: 400px; max-width: 100%">
    <TextArea
      label="Required field"
      v-model:value="requiredValue"
      placeholder="Describe the issue..."
      is-required
    />
    <TextArea
      label="Disabled field"
      value="This field is disabled and cannot be edited."
      is-disabled
    />
    <TextArea
      label="Loading field"
      value=""
      placeholder="Generating summary..."
      is-loading
    />
  </Stack>
</template>

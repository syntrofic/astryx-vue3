<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {CheckboxInput, Stack, type CheckboxInputValue} from '@syntrofic/core';
import {ref} from 'vue';

const notifications = ref<CheckboxInputValue>(true);
const marketing = ref<CheckboxInputValue>(false);
</script>

<template>
  <Stack direction="vertical" :gap="2">
    <CheckboxInput
      label="Checked"
      v-model:value="notifications"
    />
    <CheckboxInput
      label="Unchecked"
      v-model:value="marketing"
    />
  </Stack>
</template>

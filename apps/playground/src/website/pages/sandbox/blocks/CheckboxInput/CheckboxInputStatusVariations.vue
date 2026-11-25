<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {CheckboxInput, Stack, type CheckboxInputValue} from '@syntrofic/core';
import {ref} from 'vue';

const error = ref<CheckboxInputValue>(false);
const warning = ref<CheckboxInputValue>(true);
const success = ref<CheckboxInputValue>(true);
</script>

<template>
  <Stack direction="vertical" :gap="4">
    <CheckboxInput
      label="Error"
      description="Required field that has not been accepted."
      v-model:value="error"
      :status="{type: 'error', message: 'You must accept the terms to continue'}"
    />
    <CheckboxInput
      label="Warning"
      description="Enabled setting with a side effect to be aware of."
      v-model:value="warning"
      :status="{type: 'warning', message: 'This data may be shared with partners'}"
    />
    <CheckboxInput
      label="Success"
      description="Confirmed setting that has been verified."
      v-model:value="success"
      :status="{type: 'success', message: 'Your email has been verified'}"
    />
  </Stack>
</template>

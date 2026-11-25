<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Stack, TextArea} from '@syntrofic/core';

const errorValue = ref('Fix the');
const warningValue = ref('Summarize the Q2 results');
const successValue = ref('Redesign the onboarding flow to reduce drop-off by 15% in Q3. Focus on simplifying the account creation step and adding a progress indicator.');
const errorNoMsgValue = ref('Invalid content');
</script>

<template>
  <Stack direction="vertical" :gap="4" style="width: 400px; max-width: 100%">
    <TextArea
      label="Error message"
      v-model:value="errorValue"
      :status="{type: 'error', message: 'Description must be at least 20 characters.'}"
    />
    <TextArea
      label="Warning message"
      v-model:value="warningValue"
      :status="{type: 'warning', message: 'Consider adding more detail for clarity.'}"
    />
    <TextArea
      label="Success message"
      v-model:value="successValue"
      :status="{type: 'success', message: 'Looks good — clear and actionable.'}"
    />
    <TextArea
      label="Error without message"
      v-model:value="errorNoMsgValue"
      :status="{type: 'error'}"
    />
  </Stack>
</template>

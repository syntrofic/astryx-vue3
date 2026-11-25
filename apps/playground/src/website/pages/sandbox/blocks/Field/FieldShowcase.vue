<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {computed, ref} from 'vue';
import {Field, Stack, TextInput} from '@syntrofic/core';

const email = ref('');
const status = computed(() => email.value.length > 0 && !email.value.includes('@')
  ? {type: 'error' as const, message: 'Enter a valid email address.', messageID: 'field-email-status'}
  : undefined);
</script>

<template>
  <Stack direction="vertical" :gap="3" style="width: 320px">
    <Field
      label="Email"
      input-i-d="field-email"
      description-i-d="field-email-help"
      description="We will never share your email."
      is-required
      :status="status">
      <TextInput
        id="field-email"
        :aria-describedby="status ? 'field-email-help field-email-status' : 'field-email-help'"
        label="Email"
        is-label-hidden
        v-model:value="email"
        placeholder="you@example.com"
      />
    </Field>
  </Stack>
</template>

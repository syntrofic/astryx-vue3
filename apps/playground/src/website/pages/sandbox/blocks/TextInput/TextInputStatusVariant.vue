<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Stack, Text, TextInput} from '@syntrofic/core';

const attached = ref('sarah@');
const detached = ref('sarah@');
</script>

<template>
  <div style="width: 640px; max-width: 100%">
    <Stack direction="horizontal" :gap="5" wrap="wrap">
      <Stack direction="vertical" :gap="2">
        <Text type="label">attached (default)</Text>
        <TextInput
          label="Email"
          v-model:value="attached"
          placeholder="you@example.com"
          statusVariant="attached"
          :status="{type: 'error', message: 'Please enter a valid email address.'}"
        />
        <Text type="supporting">
          Message overlaps directly below the input.
        </Text>
      </Stack>
      <Stack direction="vertical" :gap="2">
        <Text type="label">detached</Text>
        <TextInput
          label="Email"
          v-model:value="detached"
          placeholder="you@example.com"
          statusVariant="detached"
          :status="{type: 'error', message: 'Please enter a valid email address.'}"
        />
        <Text type="supporting">
          Message floats below as a separate element with spacing.
        </Text>
      </Stack>
    </Stack>
  </div>
</template>

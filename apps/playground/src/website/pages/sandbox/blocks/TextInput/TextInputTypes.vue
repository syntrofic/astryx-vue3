<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Stack, TextInput} from '@syntrofic/core';

const password = ref('hunter42');
const email = ref('sarah@example.com');
const tooltip = ref('');
const required = ref('');
const optional = ref('');
const described = ref('');
</script>

<template>
  <div style="width: 300px">
    <Stack direction="vertical" :gap="3">
      <TextInput
        label="Default field"
        v-model:value="described"
        placeholder="Enter your email"
        description="Descriptions can be used to provide additional information about a field."
      />
      <TextInput
        type="password"
        label="Password field"
        v-model:value="password"
        placeholder="Enter a value"
      />
      <TextInput
        type="email"
        label="Email field"
        v-model:value="email"
        placeholder="Enter a value"
      />
      <TextInput
        label="Field tooltip"
        v-model:value="tooltip"
        placeholder="Enter your API key"
        labelTooltip="Your unique API key for authentication. Keep this secret!"
      />
      <TextInput
        label="Required field"
        v-model:value="required"
        placeholder="Enter your username"
        is-required
      />
      <TextInput
        label="Optional field"
        v-model:value="optional"
        placeholder="Enter your nickname"
        is-optional
      />
    </Stack>
  </div>
</template>

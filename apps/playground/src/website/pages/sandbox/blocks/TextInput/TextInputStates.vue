<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Stack, TextInput} from '@syntrofic/core';

const error = ref('sarah@');
const warning = ref('sarah_chen');
const success = ref('https://sarahchen.dev');
const errorOnly = ref('test');
</script>

<template>
  <div style="width: 300px">
    <Stack direction="vertical" :gap="3">
      <TextInput
        label="Error message"
        v-model:value="error"
        placeholder="Enter a value"
        :status="{type: 'error', message: 'Please enter a valid email address.'}"
      />
      <TextInput
        label="Warning message"
        v-model:value="warning"
        placeholder="Enter a value"
        :status="{type: 'warning', message: 'This username is already taken — try adding a number.'}"
      />
      <TextInput
        label="Success message"
        v-model:value="success"
        placeholder="Enter a value"
        :status="{type: 'success', message: 'URL is valid and reachable.'}"
      />
      <TextInput
        label="Status without message"
        v-model:value="errorOnly"
        placeholder="Enter a value"
        :status="{type: 'error'}"
      />
      <TextInput
        label="Disabled field"
        value=""
        placeholder="Enter a value"
        is-disabled
      />
      <TextInput
        label="Loading field"
        value="sarahc"
        is-loading
      />
    </Stack>
  </div>
</template>

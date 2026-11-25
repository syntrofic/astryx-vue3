<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {FormLayout, Selector, TextArea, TextInput} from '@syntrofic/core';

const displayName = ref('Jane Doe');
const email = ref('jane@example.com');
const timezone = ref<string | null>('America/Los_Angeles');
const bio = ref('');
</script>

<template>
  <FormLayout direction="horizontal-labels">
    <TextInput
      label="Display Name"
      v-model:value="displayName"
    />
    <TextInput label="Email" v-model:value="email" />
    <Selector
      label="Timezone"
      v-model:value="timezone"
      :options="[
        {label: 'Pacific Time', value: 'America/Los_Angeles'},
        {label: 'Eastern Time', value: 'America/New_York'},
        {label: 'UTC', value: 'UTC'},
      ]"
    />
    <TextArea label="Bio" v-model:value="bio" :rows="3" />
  </FormLayout>
</template>

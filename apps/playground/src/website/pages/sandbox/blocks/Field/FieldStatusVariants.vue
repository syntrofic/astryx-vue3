<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Center, TextInput, VStack} from '@syntrofic/core';

const email = ref('bad-email');
const username = ref('admin');
const apiKey = ref('sk-live-abc123');
</script>

<template>
  <Center>
    <VStack :gap="4">
      <TextInput
        label="Email"
        description="Enter your work email"
        v-model:value="email"
        :status="{type: 'error', message: 'Please enter a valid email address'}"
      />
      <TextInput
        label="Username"
        description="Choose a unique username"
        v-model:value="username"
        :status="{type: 'warning', message: 'This username is reserved for administrators'}"
      />
      <TextInput
        label="API Key"
        description="Paste your API key"
        v-model:value="apiKey"
        :status="{type: 'success', message: 'API key is valid and active'}"
      />
    </VStack>
  </Center>
</template>

<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Center, TextInput, VStack} from '@syntrofic/core';

const email = ref('');
const password = ref('');
</script>

<template>
  <Center>
    <VStack :gap="4">
      <TextInput
        label="Email"
        description="We'll send a confirmation link to this address"
        v-model:value="email"
        placeholder="you@example.com"
      />
      <TextInput
        label="Password"
        description="At least 8 characters with one uppercase letter"
        v-model:value="password"
        placeholder="Create a password"
      />
    </VStack>
  </Center>
</template>

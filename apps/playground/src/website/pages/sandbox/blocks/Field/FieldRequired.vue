<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Center, TextInput, VStack} from '@syntrofic/core';

const username = ref('');
const email = ref('');
</script>

<template>
  <Center>
    <VStack :gap="4">
      <TextInput
        label="Username"
        is-required
        v-model:value="username"
        placeholder="Enter your username"
      />
      <TextInput
        label="Backup email"
        is-optional
        v-model:value="email"
        placeholder="you@example.com"
      />
    </VStack>
  </Center>
</template>

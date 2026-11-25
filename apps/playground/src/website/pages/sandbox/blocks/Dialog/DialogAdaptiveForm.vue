<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {Text, TextArea, TextInput, VStack} from '@syntrofic/core';

const name = defineModel<string>('name', {required: true});
const email = defineModel<string>('email', {required: true});
const notes = defineModel<string>('notes', {required: true});
</script>

<template>
  <VStack :gap="4">
    <Text type="supporting" color="secondary">Dialog remains the default presentation. This example explicitly opts into a Bottom Sheet only at lg and below when the device has a coarse pointer and no hover. Pass the presentation prop to make tests or unusual environments deterministic.</Text>
    <Text type="supporting" color="secondary">In Bottom Sheet presentation, purpose="form" blocks scrim clicks and swipe dismissal while preserving Escape. Use this opt-in only when that contract is acceptable; keep AlertDialog/destructive confirmations on Dialog unless a product deliberately chooses otherwise.</Text>
    <TextInput v-model:value="name" label="Name" />
    <TextInput v-model:value="email" label="Email" type="email" />
    <TextArea v-model:value="notes" label="Notes" :rows="6" />
  </VStack>
</template>

<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Stack, TextInput} from '@syntrofic/core';
import {MailIcon, LockIcon, UserIcon} from '../../../../../templates/shared/templateIcons';

const name = ref('');
const email = ref('');
const password = ref('');
</script>

<template>
  <div style="width: 300px">
    <Stack direction="vertical" :gap="3">
      <TextInput
        label="Full name"
        v-model:value="name"
        placeholder="Sarah Chen"
        :start-icon="UserIcon"
      />
      <TextInput
        type="email"
        label="Email"
        v-model:value="email"
        placeholder="sarah@company.com"
        :start-icon="MailIcon"
      />
      <TextInput
        type="password"
        label="Password"
        v-model:value="password"
        placeholder="Enter your password"
        :start-icon="LockIcon"
      />
    </Stack>
  </div>
</template>

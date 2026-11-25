<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Port of the CLI's login/page.tsx.
import {onUnmounted, ref} from 'vue';
import {VStack} from '@syntrofic/core/Stack';
import {Center} from '@syntrofic/core/Center';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Icon} from '@syntrofic/core/Icon';
import {PackageIcon} from '../shared/templateIcons';
import {Banner} from '@syntrofic/core/Banner';

const email = ref('');
const password = ref('');
const isLoading = ref(false);
const error = ref('');
let timer: ReturnType<typeof setTimeout> | undefined;

function signIn(): void {
  if (isLoading.value) return;
  error.value = '';
  if (!email.value || !password.value) {
    error.value = 'Please enter both email and password.';
    return;
  }
  isLoading.value = true;
  timer = setTimeout(() => { isLoading.value = false; }, 2000);
}

onUnmounted(() => clearTimeout(timer));
</script>

<template>
  <Center role="region" aria-label="Basic Login" axis="both" :padding="6" class="tpl-login">
    <VStack :gap="4" h-align="center" width="100%" class="tpl-login__column">
      <VStack :gap="2" h-align="center">
        <Icon :icon="PackageIcon" size="lg" />
        <Text type="body" weight="bold" size="lg">Product Inc.</Text>
      </VStack>
      <Card :padding="8" width="100%">
        <VStack :gap="4" h-align="stretch">
          <VStack :gap="1" h-align="center">
            <Heading :level="2" :accessibility-level="1">Sign in</Heading>
            <Text type="body" color="secondary" size="sm">Enter your credentials to continue</Text>
          </VStack>
          <Banner v-if="error" status="error" :title="error" container="card" />
          <TextInput
            v-model:value="email" label="Email" placeholder="you@example.com"
            type="email" size="lg" />
          <TextInput
            v-model:value="password" label="Password" placeholder="Enter your password"
            type="password" size="lg" />
          <Button label="Sign in" variant="primary" size="lg" :is-loading="isLoading" @click="signIn" />
        </VStack>
      </Card>
    </VStack>
  </Center>
</template>

<style scoped>
.tpl-login {
  min-block-size: 100%;
  background: var(--color-background-body);
}
.tpl-login__column {
  max-inline-size: 400px;
}
</style>

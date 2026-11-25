<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Port of the CLI's login-sso/page.tsx.
import {computed, onUnmounted, ref} from 'vue';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Center} from '@syntrofic/core/Center';
import {Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Section} from '@syntrofic/core/Section';
import {Link} from '@syntrofic/core/Link';
import {Divider} from '@syntrofic/core/Divider';
import {Icon} from '@syntrofic/core/Icon';
import {ShieldIcon} from '../shared/templateIcons';
import {Avatar} from '@syntrofic/core/Avatar';

const providers = new Map([
  ['google.com', 'Google Workspace'],
  ['microsoft.com', 'Microsoft Entra ID'],
  ['okta.com', 'Okta'],
  ['meta.com', 'Meta SSO'],
  ['apple.com', 'Apple Business'],
]);
const step = ref<'email' | 'sso-confirm' | 'password-fallback'>('email');
const email = ref('');
const password = ref('');
const loginFailed = ref(false);
const isLoading = ref(false);
const domain = computed(() => email.value.split('@')[1]?.toLowerCase() ?? '');
const provider = computed(() => providers.get(domain.value));
const isEmailValid = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value));
let timer: ReturnType<typeof setTimeout> | undefined;

function advance(): void {
  if (!isEmailValid.value) return;
  step.value = provider.value ? 'sso-confirm' : 'password-fallback';
}

function back(): void {
  clearTimeout(timer);
  step.value = 'email';
  loginFailed.value = false;
  isLoading.value = false;
}

function updatePassword(value: string): void {
  password.value = value;
  loginFailed.value = false;
}

function signIn(): void {
  if (isLoading.value) return;
  if (!password.value) {
    loginFailed.value = true;
    return;
  }
  isLoading.value = true;
  loginFailed.value = false;
  timer = setTimeout(() => {
    isLoading.value = false;
    loginFailed.value = true;
  }, 2000);
}

onUnmounted(() => clearTimeout(timer));
</script>

<template>
  <Center role="region" aria-label="Login SSO" axis="both" :padding="6" class="tpl-login-sso">
    <Card :padding="8" width="100%" :max-width="400">
      <VStack :gap="4" h-align="stretch">
        <template v-if="step === 'email'">
          <VStack :gap="1" h-align="center">
            <Text type="display-1" as="h1">Welcome back</Text>
            <Text type="body" color="secondary" size="sm">Enter your details to sign in to your account</Text>
          </VStack>
          <VStack :gap="2">
            <TextInput
              v-model:value="email" label="Work email" is-label-hidden type="email"
              placeholder="you@company.com" size="lg" @keydown.enter="advance" />
            <TextInput
              v-model:value="password" label="Password" is-label-hidden type="password"
              placeholder="Password" size="lg" />
          </VStack>
          <Link href="#" size="sm" color="secondary" type="supporting" @click.prevent>Having trouble signing in?</Link>
          <Button label="Sign in" variant="primary" size="lg" :is-disabled="!isEmailValid" @click="advance" />
          <Divider label="Or sign in with" />
          <Button label="Continue with SSO" variant="secondary" size="lg" :is-disabled="!isEmailValid" @click="advance" />
          <VStack h-align="center">
            <Text type="supporting" color="secondary">
              Don't have an account?
              <Link href="#" type="supporting" @click.prevent>Request access</Link>
            </Text>
          </VStack>
        </template>

        <template v-else-if="step === 'sso-confirm' && provider">
          <VStack :gap="2" h-align="center">
            <Avatar :name="provider" :size="48" />
            <Text type="display-3" as="h1">Sign in with {{ provider }}</Text>
            <Text type="body" color="secondary" size="sm">You will be redirected back after signing in.</Text>
          </VStack>
          <Card :padding="0">
            <Section variant="muted" :padding="4">
              <HStack :gap="2" v-align="center">
                <Icon :icon="ShieldIcon" color="secondary" />
                <VStack :gap="0">
                  <Text type="label">{{ provider }}</Text>
                  <Text type="supporting" color="secondary">{{ email }}</Text>
                </VStack>
              </HStack>
            </Section>
          </Card>
          <VStack :gap="3">
            <Button
              :label="`Continue with ${provider}`" variant="primary" size="lg"
              :is-loading="isLoading" @click="isLoading = true" />
            <Button label="Use a different email" variant="ghost" size="lg" @click="back" />
          </VStack>
        </template>

        <template v-else>
          <VStack :gap="1" h-align="center">
            <Text type="display-1" as="h1">Welcome back</Text>
            <Text type="body" color="secondary" size="sm">{{ email }}</Text>
          </VStack>
          <VStack :gap="4">
            <VStack :gap="1">
              <TextInput
                :value="password" label="Password" type="password" size="lg"
                :status="loginFailed ? {type: 'error', message: 'Incorrect password. Try again.'} : undefined"
                @update:value="updatePassword" />
              <VStack v-if="loginFailed" h-align="end">
                <Link href="#" size="sm" color="secondary" type="supporting" @click.prevent>Forgot password?</Link>
              </VStack>
            </VStack>
            <Button label="Sign in" variant="primary" size="lg" :is-loading="isLoading" @click="signIn" />
            <Button label="Use a different email" variant="ghost" size="lg" @click="back" />
          </VStack>
        </template>
      </VStack>
    </Card>
  </Center>
</template>

<style scoped>
.tpl-login-sso {
  min-block-size: 100%;
  background: var(--color-background-body) url('/template-assets/building.jpg') center / cover;
}
</style>

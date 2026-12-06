<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Port of the CLI's login-split/page.tsx.
import {onUnmounted, ref} from 'vue';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Grid} from '@syntrofic/core/Grid';
import {Center} from '@syntrofic/core/Center';
import {Card} from '@syntrofic/core/Card';
import {Section} from '@syntrofic/core/Section';
import {Text} from '@syntrofic/core/Text';
import {Icon} from '@syntrofic/core/Icon';
import {AppsIcon, SuccessIcon} from '../shared/templateIcons';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {TextInput} from '@syntrofic/core/TextInput';
import {Button} from '@syntrofic/core/Button';
import {useToast} from '@syntrofic/core/Toast';
import {Link} from '@syntrofic/core/Link';
import {Divider} from '@syntrofic/core/Divider';

const columns = {minWidth: 240, repeat: 'fit'} as const;
const services = [
  {name: 'Apple', image: '/template-assets/AppleLogo.png', id: 'sign-in-apple'},
  {name: 'Google', image: '/template-assets/GoogleLogo.png', id: 'sign-in-google'},
];
const email = ref('');
const password = ref('');
const loginFailed = ref(false);
const isLoading = ref(false);
const isSuccess = ref(false);
const toast = useToast();
let timer: ReturnType<typeof setTimeout> | undefined;

function updatePassword(value: string): void {
  password.value = value;
  loginFailed.value = false;
}

function login(): void {
  if (isLoading.value) return;
  if (!email.value || !password.value) {
    loginFailed.value = true;
    return;
  }
  isLoading.value = true;
  loginFailed.value = false;
  timer = setTimeout(() => {
    isLoading.value = false;
    isSuccess.value = true;
  }, 2000);
}

onUnmounted(() => clearTimeout(timer));
</script>

<template>
  <Center role="region" aria-label="Login Split" axis="both" :padding="6" class="tpl-login-split">
    <VStack :gap="4" width="100%">
      <div class="tpl-login-split__card">
        <Card :padding="0" width="100%">
          <Grid :columns="columns" :gap="8" align="stretch" class="tpl-login-split__grid">
            <Section variant="transparent" :padding="0" height="100%">
              <VStack :gap="4" height="100%">
                <HStack :gap="2" vAlign="center">
                  <Icon :icon="AppsIcon" />
                  <Text type="body" weight="bold">Product Inc.</Text>
                </HStack>
                <StackItem size="fill">
                  <Center axis="vertical" height="100%">
                    <EmptyState v-if="isSuccess" :heading-level="1"
                      title="You're signed in" description="Redirecting to your dashboard…">
                      <template #icon><Icon :icon="SuccessIcon" size="lg" /></template>
                    </EmptyState>
                    <VStack v-else :gap="4" h-align="stretch" width="100%">
                      <VStack :gap="1">
                        <Text type="display-1" as="h1">Welcome back</Text>
                        <Text type="body" color="secondary" size="sm">Login to your Product Inc. account</Text>
                      </VStack>
                      <VStack :gap="2">
                        <TextInput
                          v-model:value="email" label="Email" is-label-hidden
                          type="email" placeholder="name@company.com" size="lg" />
                        <VStack :gap="1">
                          <TextInput
                            :value="password" label="Password" is-label-hidden
                            type="password" placeholder="Enter your password" size="lg"
                            :status="loginFailed ? {type: 'error', message: 'Incorrect password. Try again.'} : undefined"
                            @update:value="updatePassword" />
                          <VStack v-if="loginFailed" h-align="end">
                            <Link href="#" size="sm" color="secondary" type="supporting" @click.prevent>
                              Forgot your password?
                            </Link>
                          </VStack>
                        </VStack>
                      </VStack>
                      <Button label="Login" variant="primary" size="lg" :is-loading="isLoading" @click="login" />
                      <Divider label="Or continue with" />
                      <Grid :columns="2" :gap="3" justify="stretch">
                        <Button
                          v-for="service in services" :key="service.id"
                          :label="service.name" variant="secondary" size="lg"
                          @click="toast({body: `Demo: ${service.name} sign-in would start here`, uniqueID: service.id})">
                          <template #icon><img :src="service.image" alt="" width="16" height="16" /></template>
                        </Button>
                      </Grid>
                    </VStack>
                  </Center>
                </StackItem>
                <Text v-if="!isSuccess" type="supporting" color="secondary">
                  Don't have an account?
                  <Link href="#" type="supporting" @click.prevent>Sign up</Link>
                </Text>
              </VStack>
            </Section>
            <div class="tpl-login-split__image">
              <Card variant="transparent" :padding="0" width="100%" height="100%">
                <img src="/template-assets/light-working-vertical-1.png" alt="Two people working at a desk" />
              </Card>
            </div>
          </Grid>
        </Card>
      </div>
      <VStack h-align="center">
        <Text type="supporting" color="secondary">
          By clicking continue, you agree to our
          <Link href="#" type="supporting" @click.prevent>Terms of Service</Link>
          and
          <Link href="#" type="supporting" @click.prevent>Privacy Policy</Link>.
        </Text>
      </VStack>
    </VStack>
  </Center>
</template>

<style scoped>
.tpl-login-split {
  min-block-size: 100%;
  background: var(--color-background-body);
}
.tpl-login-split__card {
  inline-size: 100%;
  max-inline-size: 1000px;
  margin-inline: auto;
}
/* Like upstream, the grid is its own query container: the inset rule below
 * targets the container itself, which a container query cannot match, so the
 * grid keeps its spacing-8 inset when stacked; only the image reorders. */
.tpl-login-split__grid {
  container: tpl-login-split / inline-size;
  padding: var(--spacing-8);
}
.tpl-login-split__image {
  inline-size: 100%;
}
.tpl-login-split__image img {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
}
@container tpl-login-split (max-width: 511px) {
  .tpl-login-split__grid { padding: var(--spacing-4); }
  .tpl-login-split__image { order: -1; }
}
</style>

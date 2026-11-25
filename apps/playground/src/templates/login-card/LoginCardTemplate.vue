<script setup lang="ts">
/**
 * 官方模板：`login-card`（Login Card）
 * 来源：`@astryxdesign/cli@0.7.17` → `assets/templates/pages/login-card/page.tsx`（231 行）
 *
 * Vue 差异（详见 docs/templates.md）：
 *   Apple / Google 是官方内联的品牌 SVG（非设计系统组件），原样保留为内联 `<svg>`。
 * - useState → ref，`pageStyle` / `contentStyle` 作为普通 CSS 对象绑定。
 * - 官方 `handleLogin` 里 2s 后失败模拟 → 同逻辑；组件卸载时清理定时器。
 */
import {onUnmounted, ref} from 'vue';
import {VStack} from '@syntrofic/core/Stack';
import {Center} from '@syntrofic/core/Center';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {Button} from '@syntrofic/core/Button';
import {useToast} from '@syntrofic/core/Toast';
import {Card} from '@syntrofic/core/Card';
import {Link} from '@syntrofic/core/Link';
import {Divider} from '@syntrofic/core/Divider';
import {Icon} from '@syntrofic/core/Icon';
import {PackageIcon} from '../shared/templateIcons';

// Standalone auth page paints its own body background (no host shell).
const pageStyle = {
  minHeight: '100%',
  backgroundColor: 'var(--color-background-body)',
};
// Cap the column at 400px but let it shrink to fit narrow screens (Stack
// has no maxWidth prop, so it's set here).
const contentStyle = {
  width: '100%',
  maxWidth: '400px',
};

const email = ref('');
const password = ref('');
const loginFailed = ref(false);
const isLoading = ref(false);
const showToast = useToast();

let timer: ReturnType<typeof setTimeout> | undefined;

const handleLogin = () => {
  if (!email.value || !password.value) {
    loginFailed.value = true;
    return;
  }
  isLoading.value = true;
  loginFailed.value = false;
  timer = setTimeout(() => {
    isLoading.value = false;
    loginFailed.value = true;
  }, 2000);
};

onUnmounted(() => {
  if (timer != null) clearTimeout(timer);
});
</script>

<template>
  <Center role="main" axis="both" :padding="6" :style="pageStyle">
    <VStack :gap="4" h-align="center" :style="contentStyle">
      <!-- Logo -->
      <VStack :gap="2" h-align="center">
        <Icon :icon="PackageIcon" size="lg" />
        <Text type="body" weight="bold" size="lg">Product Inc.</Text>
      </VStack>

      <!-- Card -->
      <Card :padding="8" width="100%">
        <VStack :gap="4" h-align="stretch">
          <!-- Header -->
          <VStack :gap="1" h-align="center">
            <Heading :level="2" :accessibility-level="1">Welcome back</Heading>
            <Text type="body" color="secondary" size="sm">
              Sign in to your account
            </Text>
          </VStack>

          <!-- Form fields -->
          <VStack :gap="2">
            <TextInput
              v-model:value="email"
              label="Email"
              is-label-hidden
              type="email"
              placeholder="name@company.com"
              size="lg" />
            <VStack :gap="1">
              <TextInput
                v-model:value="password"
                label="Password"
                is-label-hidden
                placeholder="Enter your password"
                type="password"
                size="lg"
                :status="
                  loginFailed
                    ? {
                        type: 'error',
                        message: 'Incorrect password. Try again.',
                      }
                    : undefined
                "
                @update:value="loginFailed = false" />
              <VStack v-if="loginFailed" h-align="end">
                <Link href="#" size="sm" color="secondary" type="supporting">
                  Forgot password?
                </Link>
              </VStack>
            </VStack>
          </VStack>

          <!-- Login button -->
          <Button
            label="Login"
            variant="primary"
            size="lg"
            :is-loading="isLoading"
            @click="handleLogin" />

          <!-- Divider -->
          <Divider label="Or continue with" />

          <!-- Social buttons -->
          <VStack :gap="3" h-align="stretch">
            <Button
              label="Login with Apple"
              variant="secondary"
              size="lg"
              @click="
                showToast({
                  body: 'Demo: Apple sign-in would start here',
                  uniqueID: 'sign-in-apple',
                })
              ">
              <template #icon>
                <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16" aria-hidden="true">
                  <path
                    d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                </svg>
              </template>
            </Button>
            <Button
              label="Login with Google"
              variant="secondary"
              size="lg"
              @click="
                showToast({
                  body: 'Demo: Google sign-in would start here',
                  uniqueID: 'sign-in-google',
                })
              ">
              <template #icon>
                <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16" aria-hidden="true">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                    fill="#4285F4" />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853" />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#FBBC05" />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335" />
                </svg>
              </template>
            </Button>
          </VStack>

          <!-- Sign up link -->
          <VStack h-align="center">
            <Text type="supporting" color="secondary">
              Don't have an account?
              <Link href="#" type="supporting">Sign up</Link>
            </Text>
          </VStack>
        </VStack>
      </Card>

      <!-- Terms -->
      <VStack h-align="center" width="100%">
        <Text type="supporting" color="secondary" justify="center">
          By clicking continue, you agree to our
          <Link href="#" type="supporting">Terms of Service</Link>
          and
          <Link href="#" type="supporting">Privacy Policy</Link>.
        </Text>
      </VStack>
    </VStack>
  </Center>
</template>

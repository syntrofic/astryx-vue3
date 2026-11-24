<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { computed, nextTick, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue'
import { SAspectRatio, SAvatar, SBanner, SButton, SCard, SCenter, SEmptyState, SForm, SHeading, SIcon,
  SInput, SLink, SSeparator, SStack, SText, useToast } from '../src'

const props = defineProps<{ kind: string }>()
const simple = computed(() => props.kind === 'login')
const split = computed(() => props.kind === 'login-split')
const sso = computed(() => props.kind === 'login-sso')
const page = ref<'email' | 'provider' | 'password'>('email')
const email = ref('')
const password = ref('')
const failed = ref(false)
const pending = ref(false)
const success = ref(false)
const title = useTemplateRef<HTMLElement>('title')
const valid = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value))
const providers: Record<string, string> = {
  'google.com': 'Google Workspace', 'microsoft.com': 'Microsoft Entra ID', 'okta.com': 'Okta',
  'meta.com': 'Meta SSO', 'apple.com': 'Apple Business',
}
const provider = computed(() => providers[email.value.split('@')[1]?.toLowerCase()])
const social = [{ label: 'Apple', logo: '/astryx-assets/AppleLogo.png' }, { label: 'Google', logo: '/astryx-assets/GoogleLogo.png' }]
const toast = useToast()
let timeout: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(timeout))
watch(password, () => { failed.value = false })
watch(page, async () => { await nextTick(); title.value?.focus() })

function next() {
  if (!valid.value) return
  page.value = provider.value ? 'provider' : 'password'
}
function back() {
  clearTimeout(timeout)
  pending.value = false
  failed.value = false
  page.value = 'email'
}
function submit() {
  if (pending.value) return
  if (sso.value && page.value === 'email') { next(); return }
  if (!email.value || !password.value) { failed.value = true; return }
  failed.value = false
  pending.value = true
  timeout = setTimeout(() => {
    pending.value = false
    success.value = split.value
    failed.value = !split.value && !simple.value
  }, 2000)
}
function signInWithProvider() {
  if (!provider.value) return
  pending.value = true
  clearTimeout(timeout)
  timeout = setTimeout(() => {
    pending.value = false
    toast({ body: 'Demo: ' + provider.value + ' sign-in would start here' })
  }, 2000)
}
</script>

<template>
  <SCenter role="main" axis="both" class="auth-page" :class="{ 'auth-page--sso': sso }" :padding="24">
    <SStack direction="vertical" :gap="16" align="center" width="100%" :max-width="split ? 1000 : 400">
      <SStack v-if="!split && !sso" direction="vertical" :gap="8" align="center">
        <SIcon name="template:cube" size="lg" /><SText type="body" size="lg" weight="bold">Product Inc.</SText>
      </SStack>
      <SCard width="100%" :padding="split ? 0 : 32" :class="{ 'auth-split': split }">
        <div :class="{ 'auth-grid': split }">
          <SStack direction="vertical" :gap="16">
            <SStack v-if="split" direction="horizontal" :gap="8" align="center">
              <SIcon name="template:squares-2x2" /><SText type="body" weight="bold">Product Inc.</SText>
            </SStack>
            <SEmptyState v-if="success" title="You're signed in" description="Redirecting to your dashboard…" icon="success" />
            <SStack v-else-if="sso && page === 'provider'" direction="vertical" :gap="16">
              <SStack direction="vertical" :gap="8" align="center">
                <SAvatar :name="provider" :size="48" />
                <h1 ref="title" tabindex="-1"><SText type="display-3">Sign in with {{ provider }}</SText></h1>
                <SText type="body" color="secondary" size="sm">You will be redirected back after signing in.</SText>
              </SStack>
              <SCard variant="muted" :padding="16">
                <SStack direction="horizontal" :gap="8" align="center">
                  <SIcon name="template:shield-check" color="secondary" />
                  <SStack direction="vertical"><SText type="label">{{ provider }}</SText><SText type="supporting">{{ email }}</SText></SStack>
                </SStack>
              </SCard>
              <SButton :label="'Continue with ' + provider" size="lg" :loading="pending" @click="signInWithProvider" />
              <SButton label="Use a different email" variant="ghost" size="lg" @click="back" />
            </SStack>
            <SForm v-else class="auth-form" @submit="submit">
              <SStack direction="vertical" :gap="16">
                <SStack direction="vertical" :gap="4" :align="split ? 'start' : 'center'">
                  <h1 ref="title" tabindex="-1" class="auth-title">
                    <SText :type="sso || split ? 'display-1' : 'large'" weight="semibold">{{ simple ? 'Sign in' : 'Welcome back' }}</SText>
                  </h1>
                  <SText type="body" color="secondary" size="sm">{{ simple ? 'Enter your credentials to continue'
                    : split ? 'Login to your Product Inc. account' : sso && page === 'email' ? 'Enter your details to sign in to your account'
                    : sso ? email : 'Sign in to your account' }}</SText>
                </SStack>
                <SBanner v-if="simple && failed" tone="danger" variant="card" title="Please enter both email and password." />
                <SStack direction="vertical" :gap="simple ? 16 : 8">
                  <SInput v-if="page === 'email'" v-model="email" :label="sso ? 'Work email' : 'Email'" type="email"
                    autocomplete="username" :hide-label="!simple" size="lg"
                    :placeholder="simple ? 'you@example.com' : sso ? 'you@company.com' : 'name@company.com'" />
                  <SInput v-model="password" label="Password" type="password" autocomplete="current-password" size="lg"
                    :hide-label="!simple && page === 'email'" :placeholder="sso ? 'Password' : 'Enter your password'"
                    :status="!simple && failed ? { type: 'error', message: 'Incorrect password. Try again.' } : undefined" />
                  <SLink v-if="sso && page === 'email'" href="#" color="secondary">Having trouble signing in?</SLink>
                  <SLink v-else-if="!simple && failed" href="#" color="secondary" class="auth-recovery">Forgot password?</SLink>
                </SStack>
                <SButton type="submit" :label="sso || simple ? 'Sign in' : 'Login'" size="lg" :loading="pending"
                  :disabled="sso && page === 'email' && !valid" />
                <SButton v-if="sso && page === 'password'" label="Use a different email" variant="ghost" size="lg" @click="back" />
                <template v-else-if="sso">
                  <SSeparator label="Or sign in with" />
                  <SButton label="Continue with SSO" variant="secondary" size="lg" :disabled="!valid" @click="next" />
                </template>
                <template v-else-if="!simple">
                  <SSeparator label="Or continue with" />
                  <SStack :direction="split ? 'horizontal' : 'vertical'" :gap="12" class="auth-social">
                    <SButton v-for="option in social" :key="option.label" :label="split ? option.label : 'Login with ' + option.label"
                      variant="secondary" size="lg"
                      @click="toast({ body: 'Demo: ' + option.label + ' sign-in would start here', uniqueID: 'sign-in-' + option.label.toLowerCase() })">
                      <template #start><img :src="option.logo" alt="" width="16" height="16" /></template>
                    </SButton>
                  </SStack>
                </template>
                <SText v-if="!simple && page === 'email'" type="supporting" display="block" align="center">
                  Don’t have an account? <SLink href="#">{{ sso ? 'Request access' : 'Sign up' }}</SLink>
                </SText>
              </SStack>
            </SForm>
          </SStack>
          <SAspectRatio v-if="split" :ratio="4 / 5" class="auth-cover">
            <img src="/astryx-assets/light-working-vertical-1.png" alt="A sunlit workspace" />
          </SAspectRatio>
        </div>
      </SCard>
      <SText v-if="!sso && !simple" type="supporting" display="block" align="center">
        By clicking continue, you agree to our <SLink href="#">Terms of Service</SLink> and <SLink href="#">Privacy Policy</SLink>.
      </SText>
    </SStack>
  </SCenter>
</template>

<style scoped>
.auth-page { min-block-size: 100%; background: var(--sy-astryx-color-background-body); }
.auth-page--sso { background: url('/astryx-assets/building.png') center / cover; }
.auth-title, h1 { margin: 0; }
.auth-recovery { align-self: flex-end; font-size: var(--sy-astryx-font-size-sm); }
.auth-split { container: astryx-auth-split / inline-size; }
.auth-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: stretch; gap: 32px; padding: 32px; }
.auth-grid > :first-child { justify-content: center; }
.auth-cover { height: 100%; border-radius: var(--sy-astryx-radius-container); }
.auth-cover img { display: block; width: 100%; height: 100%; object-fit: cover; }
.auth-social > :deep(button) { flex: 1; }
@container astryx-auth-split (max-width: 575px) {
  .auth-grid { grid-template-columns: minmax(0, 1fr); padding: 16px; }
  .auth-cover { order: -1; max-height: 220px; }
}
</style>

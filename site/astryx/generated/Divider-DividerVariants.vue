<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SSection, SSeparator, SStack, SText } from '../../../src'

</script>

<template>
  <SSection variant="transparent" width="100%">
    <SCard :width="400" max-width="100%">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
          <SText type="label">Sign in with email</SText>
          <SText type="body">Enter your email and password to access your account.</SText>
        </SStack>
        <SSeparator label="or" />
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
          <SText type="label">Sign in with SSO</SText>
          <SText type="body">Use your company credentials to sign in automatically.</SText>
        </SStack>
        <SSeparator tone="strong" />
        <SText type="supporting" color="secondary">By signing in, you agree to our Terms of Service and Privacy Policy.</SText>
      </SStack>
    </SCard>
  </SSection>
</template>

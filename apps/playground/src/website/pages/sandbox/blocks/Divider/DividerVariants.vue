<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Divider} from '@syntrofic/core/Divider';
import {Card} from '@syntrofic/core/Card';
import {Section} from '@syntrofic/core/Section';
import {VStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
</script>

<template>
  <Section variant="transparent" width="100%">
    <Card :width="400" max-width="100%">
      <VStack :gap="3">
        <VStack :gap="1">
          <Text type="label">
            Sign in with email
          </Text>
          <Text type="body">
            Enter your email and password to access your account.
          </Text>
        </VStack>
        <Divider label="or" />
        <VStack :gap="1">
          <Text type="label">
            Sign in with SSO
          </Text>
          <Text type="body">
            Use your company credentials to sign in automatically.
          </Text>
        </VStack>
        <Divider variant="strong" />
        <Text type="supporting" color="secondary">
          By signing in, you agree to our Terms of Service and Privacy Policy.
        </Text>
      </VStack>
    </Card>
  </Section>
</template>

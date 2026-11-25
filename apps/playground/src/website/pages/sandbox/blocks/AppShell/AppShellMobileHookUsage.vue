<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {useAppShellMobile} from '@syntrofic/core/AppShell';
import {Button} from '@syntrofic/core/Button';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';

const mobileNav = useAppShellMobile();
</script>

<template>
  <VStack v-if="!mobileNav.isMobileNavEnabled" :gap="2">
    <Button label="Open navigation" variant="secondary" is-disabled />
    <Text type="body" color="secondary">
      No active AppShell mobile navigation context was detected. This hook returns safe defaults outside AppShell,
      or when the surrounding AppShell has mobile navigation disabled.
    </Text>
  </VStack>
  <VStack v-else-if="!mobileNav.isMobile" :gap="2">
    <Button label="Open navigation" variant="secondary" is-disabled />
    <Text type="body" color="secondary">
      AppShell mobile navigation context is available. Narrow the viewport below the AppShell mobile breakpoint
      to make the custom trigger active.
    </Text>
  </VStack>
  <VStack v-else :gap="2">
    <HStack :gap="2" v-align="center">
      <Button :label="mobileNav.isMobileNavOpen ? 'Close navigation' : 'Open navigation'" variant="secondary"
        :on-click="mobileNav.isMobileNavOpen ? mobileNav.closeMobileNav : mobileNav.openMobileNav" />
      <Text type="body" color="secondary">{{ mobileNav.isMobileNavOpen ? 'Mobile nav is open' : 'Mobile nav is closed' }}</Text>
    </HStack>
    <Text type="body" color="secondary">
      This button controls the nearest AppShell mobile nav from context; in the docsite it opens and closes the surrounding page navigation.
    </Text>
  </VStack>
</template>

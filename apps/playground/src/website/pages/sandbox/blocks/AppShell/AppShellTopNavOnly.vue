<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {AppShell} from '@syntrofic/core/AppShell';
import {NavIcon} from '@syntrofic/core/NavIcon';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {TopNav, TopNavHeading, TopNavItem} from '@syntrofic/core/TopNav';
import {PackageIcon} from '../../../../../templates/shared/templateIcons';
</script>

<template>
  <AppShell :content-padding="6" style="height: 100%; min-height: 0">
    <template #topNav>
      <TopNav label="Main navigation">
        <template #heading>
          <TopNavHeading heading="App Shell">
            <template #logo>
              <NavIcon><PackageIcon style="width: 16px; height: 16px" /></NavIcon>
            </template>
          </TopNavHeading>
        </template>
        <template #startContent>
          <TopNavItem label="Home" href="#" is-selected />
          <TopNavItem label="Products" href="#" />
          <TopNavItem label="Docs" href="#" />
        </template>
      </TopNav>
    </template>
    <VStack :gap="4">
      <Heading :level="3">Page Content</Heading>
      <Text type="body">
        Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do
        eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad
        minim veniam, quis nostrud exercitation ullamco laboris.
      </Text>
    </VStack>
  </AppShell>
</template>

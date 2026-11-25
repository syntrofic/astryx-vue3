<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {AppShell} from '@syntrofic/core/AppShell';
import {NavIcon} from '@syntrofic/core/NavIcon';
import {SideNav, SideNavHeading, SideNavItem, SideNavSection} from '@syntrofic/core/SideNav';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {ChartBarIcon as ChartIcon, HomeIconSolid} from '../../../storybook/navigationStoryIcons';
import {DocumentIcon, PackageIcon, UsersIcon} from '../../../../../templates/shared/templateIcons';
</script>

<template>
  <AppShell :content-padding="6" style="height: 100%; min-height: 0; width: 100%">
    <template #sideNav>
      <SideNav>
        <template #header>
          <SideNavHeading heading="App Shell" heading-href="#">
            <template #icon>
              <NavIcon><PackageIcon style="width: 16px; height: 16px" /></NavIcon>
            </template>
          </SideNavHeading>
        </template>
        <SideNavSection title="Main" is-header-hidden>
          <SideNavItem label="Home" :icon="HomeIconSolid" is-selected href="#" />
          <SideNavItem label="Reports" :icon="ChartIcon" href="#" />
          <SideNavItem label="Documents" :icon="DocumentIcon" href="#" />
          <SideNavItem label="Team" :icon="UsersIcon" href="#" />
        </SideNavSection>
      </SideNav>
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

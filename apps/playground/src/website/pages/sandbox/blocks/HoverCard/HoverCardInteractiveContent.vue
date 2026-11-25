<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {HoverCard, HStack, Icon, Link, Text, VStack} from '@syntrofic/core';
import {LinkIcon} from '../../../../../templates/shared/templateIcons';
</script>

<template>
  <Text type="body">
    Read more in the
    <HoverCard placement="below">
      <Link href="#" has-underline>Getting Started Guide</Link>
      <template #content>
        <VStack :gap="2" style="max-width: 280px">
          <HStack :gap="2" v-align="start">
            <Icon :icon="LinkIcon" size="sm" color="secondary" />
            <VStack :gap="1">
              <Text type="label">Getting Started Guide</Text>
              <Text type="body" color="secondary">Learn how to set up your first project, invite team members, and configure your workspace.</Text>
              <Text type="supporting" color="secondary">docs.example.com/getting-started</Text>
            </VStack>
          </HStack>
        </VStack>
      </template>
    </HoverCard>.
  </Text>
</template>

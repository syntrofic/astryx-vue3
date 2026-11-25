<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Card} from '@syntrofic/core/Card';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
</script>

<template>
  <Card :width="360">
    <VStack :gap="2">
      <Heading :level="3">Project Overview</Heading>
      <Text type="body" color="secondary">
        This project tracks the redesign of the onboarding flow. The goal is to reduce drop-off by 15% in Q2.
      </Text>
      <Text type="supporting" color="secondary">Last updated 2 hours ago</Text>
    </VStack>
  </Card>
</template>

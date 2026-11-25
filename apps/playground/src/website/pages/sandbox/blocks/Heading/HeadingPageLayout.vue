<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {VStack} from '@syntrofic/core/Layout';
import {Heading, Text} from '@syntrofic/core/Text';
</script>

<template>
  <VStack :gap="6" width="100%" style="max-width: 400px">
    <VStack>
      <Heading :level="1">Dashboard Overview</Heading>
      <Text type="supporting" display="block">Last updated 5 minutes ago</Text>
    </VStack>
    <VStack>
      <Heading :level="2">Recent Activity</Heading>
      <Text type="body" display="block">Here's what's been happening in your workspace.</Text>
    </VStack>
    <VStack>
      <Heading :level="3">Today</Heading>
      <Text type="body" display="block">• Project Alpha updated<br />• 3 new comments<br />• Task completed</Text>
    </VStack>
  </VStack>
</template>

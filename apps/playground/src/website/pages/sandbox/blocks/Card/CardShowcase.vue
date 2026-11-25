<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Card} from '@syntrofic/core/Card';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
</script>

<template>
  <Card :width="320">
    <VStack :gap="2">
      <Heading :level="4">Card title</Heading>
      <Text type="body" color="secondary">
        Cards group related content with a border and background. Use them for profiles, settings panels, or data summaries.
      </Text>
    </VStack>
  </Card>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Card} from '@syntrofic/core/Card';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';

const callouts = [
  ['Tip', 'Use the muted variant for callouts or supplementary information.'],
  ['Note', 'Muted cards work well in sidebars or help panels.'],
] as const;
</script>

<template>
  <HStack :gap="4">
    <Card v-for="[title, copy] in callouts" :key="title" :width="270" variant="muted">
      <VStack :gap="2">
        <Heading :level="3">{{ title }}</Heading>
        <Text type="body" color="secondary">{{ copy }}</Text>
      </VStack>
    </Card>
  </HStack>
</template>

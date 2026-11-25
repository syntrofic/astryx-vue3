<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {ClickableCard} from '@syntrofic/core/ClickableCard';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
</script>

<template>
  <ClickableCard label="Settings" href="#" :width="320">
    <VStack :gap="2">
      <Heading :level="4">Settings</Heading>
      <Text type="body" color="secondary">
        Click anywhere on this card to navigate. Nested buttons and links work independently.
      </Text>
    </VStack>
  </ClickableCard>
</template>

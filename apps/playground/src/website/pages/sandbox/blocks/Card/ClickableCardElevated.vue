<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {ClickableCard} from '@syntrofic/core/ClickableCard';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
</script>

<template>
  <ClickableCard label="Open report" href="#" elevation="med" :width="320">
    <VStack :gap="2">
      <Heading :level="4">Quarterly report</Heading>
      <Text type="body" color="secondary">
        A raised shadow signals the whole card is clickable, lifting it above the surrounding content.
      </Text>
    </VStack>
  </ClickableCard>
</template>

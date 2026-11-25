<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Spinner} from '@syntrofic/core/Spinner';
import {Text} from '@syntrofic/core/Text';
import {HStack, VStack} from '@syntrofic/core/Layout';
</script>

<template>
  <HStack :gap="8" v-align="start">
    <Spinner size="lg" label="Loading..." />
    <Spinner size="lg" aria-label="Fetching data">
      <template #label>
        <VStack :gap="0" h-align="center">
          <Text type="body" weight="bold">
            Fetching data
          </Text>
          <Text type="supporting" color="secondary">
            This may take a moment
          </Text>
        </VStack>
      </template>
    </Spinner>
  </HStack>
</template>

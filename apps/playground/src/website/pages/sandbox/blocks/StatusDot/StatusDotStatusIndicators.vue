<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {StatusDot} from '@syntrofic/core/StatusDot';
import {VStack, HStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';

const statuses = [
  {variant: 'success', label: 'Online'},
  {variant: 'warning', label: 'Away'},
  {variant: 'error', label: 'Offline'},
  {variant: 'neutral', label: 'Unknown'},
] as const;
</script>

<template>
  <VStack :gap="2">
    <HStack v-for="{variant, label} in statuses" :key="variant" :gap="2" v-align="center">
      <StatusDot :variant="variant" :label="label" />
      <Text type="body">
        {{ label }}
      </Text>
    </HStack>
  </VStack>
</template>

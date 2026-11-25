<script setup lang="ts">
// Adapted from Astryx v0.7.17 Sandbox, © Meta Platforms, Inc. and affiliates (MIT).
import {VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
const types = ['display-1', 'display-2', 'display-3', 'large', 'body', 'label', 'supporting', 'code', 'inherit'] as const;
</script>
<template>
  <VStack :gap="4" :padding="4">
    <Text v-for="type in types" :key="type" :type="type">
      {{ type }}: The quick brown fox jumps over the lazy dog
    </Text>
  </VStack>
</template>

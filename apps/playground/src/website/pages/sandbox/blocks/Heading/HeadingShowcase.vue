<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {VStack} from '@syntrofic/core/Layout';
import {Heading} from '@syntrofic/core/Text';

const levels = [1, 2, 3, 4, 5, 6] as const;
</script>

<template>
  <VStack :gap="2" h-align="start">
    <Heading v-for="level in levels" :key="level" :level="level">Heading Level {{ level }}</Heading>
  </VStack>
</template>

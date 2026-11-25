<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Heading} from '@syntrofic/core/Text';
import {Stack} from '@syntrofic/core/Stack';

const LEVELS = [1, 2, 3, 4, 5, 6] as const;
</script>

<template>
  <Stack direction="vertical" :gap="3">
    <Heading v-for="level in LEVELS" :key="level" :level="level">
      Heading
      {{ level }}
    </Heading>
  </Stack>
</template>

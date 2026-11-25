<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Text} from '@syntrofic/core/Text';
import {Stack} from '@syntrofic/core/Stack';

const WEIGHTS = [
  {weight: 'normal' as const, label: 'Normal'},
  {weight: 'medium' as const, label: 'Medium'},
  {weight: 'semibold' as const, label: 'Semibold'},
  {weight: 'bold' as const, label: 'Bold'},
];
</script>

<template>
  <Stack direction="vertical" :gap="3">
    <Text v-for="{weight, label} in WEIGHTS" :key="weight" type="body" :weight="weight" display="block">
      {{ label }}
    </Text>
  </Stack>
</template>

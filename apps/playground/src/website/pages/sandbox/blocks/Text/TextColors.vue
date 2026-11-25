<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Text} from '@syntrofic/core/Text';
import {Stack} from '@syntrofic/core/Stack';

const COLORS = [
  {
    color: 'primary' as const,
    description: 'Primary — Default for headings and body text',
  },
  {
    color: 'secondary' as const,
    description: 'Secondary — Supporting details and metadata',
  },
  {
    color: 'accent' as const,
    description: 'Accent — Links, emphasis, and accent-colored text',
  },
  {
    color: 'disabled' as const,
    description: 'Disabled — Unavailable or inactive content',
  },
  {
    color: 'placeholder' as const,
    description: 'Placeholder — Empty field hints',
  },
];
</script>

<template>
  <Stack direction="vertical" :gap="3">
    <Text v-for="{color, description} in COLORS" :key="color" type="body" :color="color">
      {{ description }}
    </Text>
  </Stack>
</template>

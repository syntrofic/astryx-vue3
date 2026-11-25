<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Badge} from '@syntrofic/core/Badge';
import {Stack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';

const COUNTS = [
  {variant: 'info' as const, label: '3', note: 'Messages'},
  {variant: 'error' as const, label: '99+', note: 'Alerts'},
  {variant: 'success' as const, label: '12', note: 'Completed'},
  {variant: 'warning' as const, label: '5', note: 'Pending'},
];
</script>

<template>
  <Stack direction="horizontal" :gap="8" h-align="center" v-align="center">
    <Stack v-for="{variant, label, note} in COUNTS" :key="note" direction="vertical" :gap="2" h-align="center">
      <Badge :variant="variant" :label="label" />
      <Text type="supporting" color="secondary">
        {{ note }}
      </Text>
    </Stack>
  </Stack>
</template>

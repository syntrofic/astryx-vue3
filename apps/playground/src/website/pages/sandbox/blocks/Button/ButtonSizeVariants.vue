<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Button} from '@syntrofic/core/Button';
import {Stack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';

const SIZES = [
  {size: 'sm' as const, label: 'Small'},
  {size: 'md' as const, label: 'Medium'},
  {size: 'lg' as const, label: 'Large'},
];
const showToast = useToast();
</script>

<template>
  <Stack direction="vertical" :gap="4">
    <Stack direction="vertical" :gap="1">
      <Text type="supporting" color="secondary">
        Primary
      </Text>
      <Stack direction="horizontal" :gap="3" v-align="center">
        <Button v-for="{size, label} in SIZES" :key="size" :label="label" variant="primary" :size="size"
          :on-click="() => showToast({ body: `Demo: the ${label.toLowerCase()} button’s action would run here`, })" />
      </Stack>
    </Stack>
    <Stack direction="vertical" :gap="1">
      <Text type="supporting" color="secondary">
        Secondary
      </Text>
      <Stack direction="horizontal" :gap="3" v-align="center">
        <Button v-for="{size, label} in SIZES" :key="size" :label="label" variant="secondary" :size="size"
          :on-click="() => showToast({ body: `Demo: the ${label.toLowerCase()} button’s action would run here`, })" />
      </Stack>
    </Stack>
  </Stack>
</template>

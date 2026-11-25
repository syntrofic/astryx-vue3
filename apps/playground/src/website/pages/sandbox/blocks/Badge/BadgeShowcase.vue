<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Badge} from '@syntrofic/core/Badge';
import {Stack} from '@syntrofic/core/Layout';
</script>

<template>
  <Stack direction="vertical" :gap="4" h-align="center">
    <Stack direction="horizontal" :gap="2" wrap="wrap">
      <Badge label="Neutral" variant="neutral" />
      <Badge label="Info" variant="info" />
      <Badge label="Success" variant="success" />
      <Badge label="Warning" variant="warning" />
      <Badge label="Error" variant="error" />
    </Stack>
    <Stack direction="horizontal" :gap="2" wrap="wrap">
      <Badge label="Blue" variant="blue" />
      <Badge label="Purple" variant="purple" />
      <Badge label="Pink" variant="pink" />
      <Badge label="Teal" variant="teal" />
      <Badge label="Orange" variant="orange" />
    </Stack>
  </Stack>
</template>

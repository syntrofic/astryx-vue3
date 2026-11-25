<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Divider} from '@syntrofic/core/Divider';
import {Stack} from '@syntrofic/core/Layout';
</script>

<template>
  <Stack direction="vertical" :gap="4" :style="{width: '500px', maxWidth: '100%'}">
    <Divider variant="subtle" />
    <Divider variant="strong" />
    <Divider label="or" />
  </Stack>
</template>

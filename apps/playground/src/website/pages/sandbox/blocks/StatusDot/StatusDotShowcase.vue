<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {StatusDot} from '@syntrofic/core/StatusDot';
import {HStack} from '@syntrofic/core/Layout';
</script>

<template>
  <HStack :gap="2" v-align="center">
    <StatusDot variant="success" label="Positive" />
    <StatusDot variant="warning" label="Warning" />
    <StatusDot variant="error" label="Negative" />
    <StatusDot variant="accent" label="Info" />
    <StatusDot variant="neutral" label="Neutral" />
  </HStack>
</template>

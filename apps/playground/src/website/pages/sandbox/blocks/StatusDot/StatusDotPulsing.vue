<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {StatusDot} from '@syntrofic/core/StatusDot';
import {HStack} from '@syntrofic/core/Layout';
</script>

<template>
  <HStack :gap="2" v-align="center">
    <StatusDot variant="success" label="Live" is-pulsing />
    <StatusDot variant="warning" label="Processing" is-pulsing />
    <StatusDot variant="error" label="Error" is-pulsing />
    <StatusDot variant="accent" label="Processing" is-pulsing />
    <StatusDot variant="neutral" label="Error" is-pulsing />
  </HStack>
</template>

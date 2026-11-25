<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Spinner} from '@syntrofic/core/Spinner';
import {HStack} from '@syntrofic/core/Layout';
</script>

<template>
  <HStack :gap="4" v-align="center">
    <Spinner size="sm" />
    <Spinner size="md" />
    <Spinner size="lg" />
    <Spinner size="xl" />
  </HStack>
</template>

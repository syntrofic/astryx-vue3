<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {HStack, Skeleton, VStack} from '@syntrofic/core';
</script>

<template>
  <VStack :gap="2">
    <HStack v-for="rowIndex in [0, 1, 2, 3]" :key="rowIndex" :gap="4" v-align="center">
      <Skeleton :width="50" :height="16" :index="rowIndex * 4" />
      <Skeleton :width="180" :height="16" :index="rowIndex * 4 + 1" />
      <Skeleton :width="100" :height="16" :index="rowIndex * 4 + 2" />
      <Skeleton :width="80" :height="16" :index="rowIndex * 4 + 3" />
    </HStack>
  </VStack>
</template>

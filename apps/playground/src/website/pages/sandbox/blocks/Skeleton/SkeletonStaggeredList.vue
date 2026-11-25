<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {Skeleton, VStack} from '@syntrofic/core';
</script>

<template>
  <VStack :gap="2">
    <Skeleton :width="300" :height="16" :index="0" />
    <Skeleton :width="280" :height="16" :index="1" />
    <Skeleton :width="320" :height="16" :index="2" />
    <Skeleton :width="260" :height="16" :index="3" />
    <Skeleton :width="290" :height="16" :index="4" />
  </VStack>
</template>

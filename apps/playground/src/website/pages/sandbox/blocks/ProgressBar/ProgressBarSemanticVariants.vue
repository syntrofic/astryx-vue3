<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {VStack} from '@syntrofic/core/Stack';

const examples = [
  {value: 60, label: 'Accent', variant: 'accent'},
  {value: 80, label: 'Positive', variant: 'success'},
  {value: 50, label: 'Warning', variant: 'warning'},
  {value: 92, label: 'Negative', variant: 'error'},
  {value: 35, label: 'Neutral', variant: 'neutral'},
] as const;
</script>

<template>
  <VStack :gap="4" width="100%" style="max-width: 300px">
    <ProgressBar v-for="example in examples" :key="example.variant" v-bind="example" has-value-label />
  </VStack>
</template>

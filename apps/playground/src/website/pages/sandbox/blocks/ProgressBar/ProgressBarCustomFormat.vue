<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';

const formatValueLabel = (value: number, max: number) => `${value} GB / ${max} GB`;
</script>

<template>
  <div style="width: 300px">
    <VStack :gap="1">
      <ProgressBar :value="3.2" :max="5" label="Disk usage" has-value-label :format-value-label="formatValueLabel" />
      <Text type="supporting" color="secondary">1.8 GB remaining</Text>
    </VStack>
  </div>
</template>

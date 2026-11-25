<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Badge} from '@syntrofic/core/Badge';
import {Stack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
</script>

<template>
  <Stack direction="vertical" :gap="6">
    <Stack direction="vertical" :gap="2">
      <Text type="supporting" color="secondary">
        System status
      </Text>
      <Stack direction="horizontal" :gap="2" v-align="center">
        <Badge variant="success" label="Active" />
        <Badge variant="warning" label="Pending" />
        <Badge variant="error" label="Failed" />
      </Stack>
    </Stack>
    <Stack direction="vertical" :gap="2">
      <Text type="supporting" color="secondary">
        Workflow
      </Text>
      <Stack direction="horizontal" :gap="2" v-align="center">
        <Badge variant="neutral" label="Draft" />
        <Badge variant="info" label="In Review" />
      </Stack>
    </Stack>
  </Stack>
</template>

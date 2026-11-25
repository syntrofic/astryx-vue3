<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Text} from '@syntrofic/core/Text';
import {Stack} from '@syntrofic/core/Stack';
</script>

<template>
  <Stack direction="vertical" :gap="2">
    <Text type="body">
      Body: The bulk of content
    </Text>
    <Text type="large">
      Large: Emphasized content
    </Text>
    <Text type="label">
      Label: Form and chart labels
    </Text>
    <Text type="supporting">
      Supporting: Helper text
    </Text>
    <Text type="code">
      Code: const x = 42;
    </Text>
  </Stack>
</template>

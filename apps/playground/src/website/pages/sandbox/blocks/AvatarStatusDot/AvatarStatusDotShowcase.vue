<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Avatar, AvatarStatusDot} from '@syntrofic/core/Avatar';
import {HStack} from '@syntrofic/core/Layout';
</script>

<template>
  <HStack :gap="4" v-align="center" wrap="wrap">
    <Avatar name="Online User" size="xl">
      <template #status>
        <AvatarStatusDot variant="success" label="Online" />
      </template>
    </Avatar>
    <Avatar name="Away User" size="xl">
      <template #status>
        <AvatarStatusDot variant="neutral" label="Away" />
      </template>
    </Avatar>
    <Avatar name="Busy User" size="xl">
      <template #status>
        <AvatarStatusDot variant="error" label="Busy" />
      </template>
    </Avatar>
  </HStack>
</template>

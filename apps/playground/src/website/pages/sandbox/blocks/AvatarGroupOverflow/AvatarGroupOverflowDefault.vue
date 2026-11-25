<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Avatar} from '@syntrofic/core/Avatar';
import {AvatarGroup, AvatarGroupOverflow} from '@syntrofic/core/AvatarGroup';
import {Stack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';

const REVIEWERS = [
  {
    name: 'Alex Daniels',
  },
  {
    name: 'Ann Smith',
  },
  {
    name: 'Carol Davis',
  },
];
</script>

<template>
  <Stack direction="vertical" :gap="3">
    <Text type="supporting" color="secondary">
      Reviewers
    </Text>
    <AvatarGroup size="lg">
      <Avatar v-for="reviewer in REVIEWERS" :key="reviewer.name" :name="reviewer.name" />
      <AvatarGroupOverflow :count="2" />
    </AvatarGroup>
  </Stack>
</template>

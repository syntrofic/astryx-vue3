<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Avatar} from '@syntrofic/core/Avatar';
import {AvatarGroup, AvatarGroupOverflow} from '@syntrofic/core/AvatarGroup';
import {Stack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';

const USERS = [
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
  <Stack direction="vertical" :gap="8">
    <Stack direction="vertical" :gap="3">
      <Text type="supporting" color="secondary">
        Default overflow
      </Text>
      <AvatarGroup size="lg">
        <Avatar v-for="user in USERS" :key="user.name" :name="user.name" />
        <AvatarGroupOverflow :count="5" />
      </AvatarGroup>
    </Stack>
    <Stack direction="vertical" :gap="3">
      <Text type="supporting" color="secondary">
        Custom count text
      </Text>
      <AvatarGroup size="lg">
        <Avatar v-for="user in USERS.slice(0, 2)" :key="user.name" :name="user.name" />
        <AvatarGroupOverflow :count="12">
          12+
        </AvatarGroupOverflow>
      </AvatarGroup>
    </Stack>
  </Stack>
</template>

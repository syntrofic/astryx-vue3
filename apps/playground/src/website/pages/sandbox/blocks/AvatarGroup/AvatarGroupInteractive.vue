<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {AvatarGroup, AvatarGroupOverflow} from '@syntrofic/core/AvatarGroup';
import {Avatar} from '@syntrofic/core/Avatar';
import {Stack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';

const MEMBERS = [
  {name: 'Alex Daniels', key: 'alex', href: '/team/alex'},
  {name: 'Ann Smith', key: 'ann', href: '/team/ann'},
  {name: 'Carol Davis', key: 'carol', href: '/team/carol'},
];
const TOTAL_MEMBERS = 18;
</script>

<template>
  <Stack direction="vertical" :gap="8">
    <Stack direction="vertical" :gap="3">
      <Text type="supporting" color="secondary">
        Reviewers
      </Text>
      <AvatarGroup size="lg" aria-label="Reviewers">
        <Avatar v-for="m in MEMBERS" :key="m.key" :name="m.name" :href="m.href" />
        <AvatarGroupOverflow :count="TOTAL_MEMBERS - MEMBERS.length" :on-click="() => {}" />
      </AvatarGroup>
    </Stack>
    <Stack direction="vertical" :gap="3">
      <Text type="supporting" color="secondary">
        Compact, static
      </Text>
      <AvatarGroup size="sm" aria-label="Attendees">
        <Avatar v-for="m in MEMBERS" :key="m.key" :name="m.name" />
        <AvatarGroupOverflow :count="TOTAL_MEMBERS - MEMBERS.length" />
      </AvatarGroup>
    </Stack>
  </Stack>
</template>

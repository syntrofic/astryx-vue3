<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import amiPenaImage from './assets/DATA-Ami-Pena.png';
import drewYoungImage from './assets/DATA-Drew-Young.png';
import gabrielaFernandezImage from './assets/DATA-Gabriela-Fernandez.png';
import jihooSongImage from './assets/DATA-Jihoo-Song.png';
import namTranImage from './assets/DATA-Nam-Tran.png';
import {Avatar} from '@syntrofic/core/Avatar';
import {AvatarGroup, AvatarGroupOverflow} from '@syntrofic/core/AvatarGroup';
import {Stack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';

const USERS = [
  {
    name: 'Ami Pena',
    src: amiPenaImage,
  },
  {
    name: 'Drew Young',
    src: drewYoungImage,
  },
  {
    name: 'Gabriela Fernandez',
    src: gabrielaFernandezImage,
  },
  {
    name: 'Jihoo Song',
    src: jihooSongImage,
  },
  {
    name: 'Nam Tran',
    src: namTranImage,
  },
];
</script>

<template>
  <Stack direction="vertical" :gap="8">
    <Stack direction="vertical" :gap="3">
      <Text type="supporting" color="secondary">
        Team members
      </Text>
      <AvatarGroup size="lg">
        <Avatar v-for="user in USERS" :key="user.name" :src="user.src" :name="user.name" />
        <AvatarGroupOverflow :count="3" />
      </AvatarGroup>
    </Stack>
    <Stack direction="vertical" :gap="3">
      <Text type="supporting" color="secondary">
        Larger group
      </Text>
      <AvatarGroup size="lg">
        <Avatar v-for="user in USERS.slice(0, 3)" :key="user.name" :src="user.src" :name="user.name" />
        <AvatarGroupOverflow :count="8" />
      </AvatarGroup>
    </Stack>
  </Stack>
</template>

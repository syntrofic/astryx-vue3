<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import danielaGimenezImage from './assets/DATA-Daniela-Gimenez.png';
import itaiJordaanImage from './assets/DATA-Itai-Jordaan.png';
import margotSchroderImage from './assets/DATA-Margot-Schroder.png';
import {Avatar, AvatarStatusDot} from '@syntrofic/core/Avatar';
import {Stack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';

const USERS = [
  {
    name: 'Itai Jordaan',
    src: itaiJordaanImage,
    role: 'Engineering Lead',
    variant: 'success' as const,
  },
  {
    name: 'Margot Schroder',
    src: margotSchroderImage,
    role: 'Product Designer',
    variant: 'neutral' as const,
  },
  {
    name: 'Daniela Gimenez',
    src: danielaGimenezImage,
    role: 'Engineering Manager',
    variant: 'error' as const,
  },
];
</script>

<template>
  <Stack direction="vertical" :gap="4">
    <Stack v-for="user in USERS" :key="user.name" direction="horizontal" :gap="3" v-align="center">
      <Avatar :src="user.src" :name="user.name" size="lg">
        <template #status>
          <AvatarStatusDot :variant="user.variant" :label="user.variant" />
        </template>
      </Avatar>
      <Stack direction="vertical" :gap="0">
        <Text type="body" weight="bold">
          {{ user.name }}
        </Text>
        <Text type="supporting" color="secondary">
          {{ user.role }}
        </Text>
      </Stack>
    </Stack>
  </Stack>
</template>

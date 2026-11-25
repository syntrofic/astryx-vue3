<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import anaThomasImage from './assets/DATA-Ana-Thomas.png';
import drewYoungImage from './assets/DATA-Drew-Young.png';
import itaiJordaanImage from './assets/DATA-Itai-Jordaan.png';
import jihooSongImage from './assets/DATA-Jihoo-Song.png';
import {Avatar} from '@syntrofic/core/Avatar';
import {Stack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
</script>

<template>
  <Stack direction="vertical" :gap="5">
    <Stack direction="vertical" :gap="2">
      <Text type="supporting" color="secondary">
        Hover or focus to reveal each name
      </Text>
      <Stack direction="horizontal" :gap="4" v-align="center" wrap="wrap">
        <Avatar :src="anaThomasImage" name="Ana Thomas" size="xl" />
        <Avatar :src="drewYoungImage" name="Drew Young" size="xl" />
        <Avatar :src="jihooSongImage" name="Jihoo Song" size="xl" />
      </Stack>
    </Stack>
    <Stack direction="vertical" :gap="2">
      <Text type="supporting" color="secondary">
        Custom tooltip text
      </Text>
      <Avatar :src="itaiJordaanImage" name="Itai Jordaan" size="xl"
        tooltip="Itai Jordaan · Engineering Lead" />
    </Stack>
  </Stack>
</template>

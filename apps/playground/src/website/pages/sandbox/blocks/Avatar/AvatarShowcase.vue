<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import anaThomasImage from './assets/DATA-Ana-Thomas.png';
import drewYoungImage from './assets/DATA-Drew-Young.png';
import jihooSongImage from './assets/DATA-Jihoo-Song.png';
import namTranImage from './assets/DATA-Nam-Tran.png';
import {Avatar, AvatarStatusDot} from '@syntrofic/core/Avatar';
import {Stack} from '@syntrofic/core/Layout';
</script>

<template>
  <Stack direction="horizontal" :gap="4" v-align="center" wrap="wrap">
    <Avatar :src="anaThomasImage" name="Ana Thomas" size="xl">
      <template #status>
        <AvatarStatusDot variant="success" label="Online" />
      </template>
    </Avatar>
    <Avatar :src="drewYoungImage" name="Drew Young" size="xl" />
    <Avatar :src="jihooSongImage" name="Jihoo Song" size="xl" />
    <Avatar :src="namTranImage" name="Nam Tran" size="xl">
      <template #status>
        <AvatarStatusDot variant="error" label="Busy" />
      </template>
    </Avatar>
  </Stack>
</template>

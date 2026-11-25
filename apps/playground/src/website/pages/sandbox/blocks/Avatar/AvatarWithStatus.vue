<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import itaiJordaanImage from './assets/DATA-Itai-Jordaan.png';
import margotSchroderImage from './assets/DATA-Margot-Schroder.png';
import pabloMoralesImage from './assets/DATA-Pablo-Morales.png';
import {Avatar, AvatarStatusDot} from '@syntrofic/core/Avatar';
import {Stack} from '@syntrofic/core/Layout';
</script>

<template>
  <Stack direction="horizontal" :gap="4" v-align="center" wrap="wrap">
    <Avatar :src="itaiJordaanImage" name="Itai Jordaan" size="xl">
      <template #status>
        <AvatarStatusDot variant="success" label="Online" />
      </template>
    </Avatar>
    <Avatar :src="margotSchroderImage" name="Margot Schroder" size="xl">
      <template #status>
        <AvatarStatusDot variant="neutral" label="Offline" />
      </template>
    </Avatar>
    <Avatar :src="pabloMoralesImage" name="Pablo Morales" size="xl">
      <template #status>
        <AvatarStatusDot variant="error" label="Busy" />
      </template>
    </Avatar>
  </Stack>
</template>

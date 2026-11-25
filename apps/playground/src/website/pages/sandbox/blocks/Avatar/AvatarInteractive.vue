<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import itaiJordaanImage from './assets/DATA-Itai-Jordaan.png';
import margotSchroderImage from './assets/DATA-Margot-Schroder.png';
import {Avatar} from '@syntrofic/core/Avatar';
import {Stack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';

const showToast = useToast();
</script>

<template>
  <Stack direction="horizontal" :gap="6" v-align="start">
    <Stack direction="vertical" :gap="2" h-align="center">
      <Avatar :src="itaiJordaanImage" name="Itai Jordaan" size="xl"
        href="https://example.com/people/itai-jordaan" />
      <Text type="supporting" color="secondary">
        Link (href)
      </Text>
    </Stack>
    <Stack direction="vertical" :gap="2" h-align="center">
      <Avatar :src="margotSchroderImage" name="Margot Schroder" size="xl"
        :on-click="() => showToast({body: 'Demo: Margot Schroder’s profile would open here'})" />
      <Text type="supporting" color="secondary">
        Button (onClick)
      </Text>
    </Stack>
  </Stack>
</template>

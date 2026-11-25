<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import amiPenaImage from './assets/DATA-Ami-Pena.png';
import danielaGimenezImage from './assets/DATA-Daniela-Gimenez.png';
import {Avatar} from '@syntrofic/core/Avatar';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
</script>

<template>
  <VStack :gap="4">
    <HStack :gap="3" v-align="center">
      <Avatar :src="danielaGimenezImage" name="Daniela Gimenez" size="lg" />
      <Text type="supporting">
        Valid src
      </Text>
    </HStack>
    <HStack :gap="3" v-align="center">
      <Avatar src="/template-assets/does-not-exist-primary.jpg" :fallback-src="amiPenaImage"
        name="Invalid User" size="lg" />
      <Text type="supporting">
        Invalid src, valid fallbackSrc
      </Text>
    </HStack>
    <HStack :gap="3" v-align="center">
      <Avatar src="/template-assets/does-not-exist-primary.jpg"
        fallback-src="/template-assets/does-not-exist-fallback.jpg" name="Test User" size="lg" />
      <Text type="supporting">
        Both invalid, has name
      </Text>
    </HStack>
    <HStack :gap="3" v-align="center">
      <Avatar src="/template-assets/does-not-exist-primary.jpg" size="lg" />
      <Text type="supporting">
        All invalid, no name
      </Text>
    </HStack>
  </VStack>
</template>

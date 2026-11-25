<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {AspectRatio} from '@syntrofic/core/AspectRatio';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';

const items = [
  {ratio: 1, label: '1 : 1', src: '/template-assets/light-home-square-1.png', alt: '1:1 square'},
  {ratio: 4 / 3, label: '4 : 3', src: '/template-assets/illustrative-horizontal-1.png', alt: '4:3 standard'},
  {ratio: 16 / 9, label: '16 : 9', src: '/template-assets/light-scene-horizontal-1.png', alt: '16:9 widescreen'},
];
</script>

<template>
  <HStack :gap="4" v-align="start">
    <VStack v-for="{ratio, label, src, alt} in items" :key="label" :gap="2" h-align="center">
      <AspectRatio :ratio="ratio" fit="cover" style="height: 120px; width: auto; border-radius: var(--radius-container)">
        <img :src="src" :alt="alt" />
      </AspectRatio>
      <Text type="supporting" color="secondary">{{ label }}</Text>
    </VStack>
  </HStack>
</template>

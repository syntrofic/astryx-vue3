<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Button} from '@syntrofic/core/Button';
import {Divider} from '@syntrofic/core/Divider';
import {Grid} from '@syntrofic/core/Grid';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {sidePhotos} from '../shared/galleryData';
import GalleryPhoto from '../shared/GalleryPhoto.vue';

const columns = {minWidth: 360, max: 2, repeat: 'fit'} as const;
const stats = [
  {value: '12k+', label: 'Photos'},
  {value: '350+', label: 'Projects'},
  {value: '8yrs', label: 'Experience'},
];
</script>

<template>
  <Layout height="fill" :content-width="1400">
    <template #content>
      <LayoutContent role="region" aria-label="Side gallery" :padding="6">
        <Grid :columns="columns" :gap="8" align="center">
          <VStack :gap="6" v-align="center">
            <VStack :gap="3">
              <Text type="supporting" color="secondary" weight="semibold">COLORFUL</Text>
              <Heading :level="1">Make every day a little more delightful, one small detail at a time.</Heading>
              <Text type="body" color="secondary">
                The smallest details are the ones that matter most. A little color that catches your eye and makes you
                pause; that's what turns an ordinary day into something worth remembering.
              </Text>
            </VStack>
            <HStack :gap="3" v-align="center"><Button label="Explore" variant="primary" href="#" @click.prevent /></HStack>
            <VStack :gap="4">
              <Divider />
              <HStack :gap="6">
                <VStack v-for="stat in stats" :key="stat.label" :gap="0">
                  <Text type="large" weight="bold">{{ stat.value }}</Text>
                  <Text type="supporting" color="secondary">{{ stat.label }}</Text>
                </VStack>
              </HStack>
            </VStack>
          </VStack>
          <Grid :columns="3" :gap="3">
            <GalleryPhoto v-for="photo in sidePhotos" :key="photo.src" v-bind="photo" :ratio="1" radius="element" />
          </Grid>
        </Grid>
      </LayoutContent>
    </template>
  </Layout>
</template>

